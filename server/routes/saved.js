import { Router } from 'express';
import { SavedPost, Folder, Post, Vote } from '../models/index.js';
import { requireAuth, toId, httpError } from '../middleware/auth.js';
import { clusterDocs } from '../ml/kmeans.js';

const router = Router();
router.use(requireAuth);

const POPULATE = {
  path: 'post',
  populate: [
    { path: 'group', select: 'name title color tags' },
    { path: 'author', select: 'username displayName avatarColor' },
  ],
};

const SORTERS = {
  date: (a, b) => b.savedAt - a.savedAt,
  score: (a, b) => b.post.score - a.post.score,
  group: (a, b) => a.post.group.name.localeCompare(b.post.group.name) || b.savedAt - a.savedAt,
};

router.get('/', async (req, res) => {
  const filter = { user: req.userId };
  if (req.query.folder === 'none') filter.folder = null;
  else if (req.query.folder) filter.folder = toId(req.query.folder);

  const rows = (await SavedPost.find(filter).populate(POPULATE).lean()).filter((r) => r.post);
  const votes = await Vote.find({ user: req.userId, target: { $in: rows.map((r) => r.post._id) } }).lean();
  const voteOf = new Map(votes.map((v) => [String(v.target), v.value]));

  const items = rows.map((r) => ({
    _id: r._id,
    folder: r.folder,
    clusterId: r.clusterId,
    clusterTerms: r.clusterTerms,
    savedAt: r.createdAt,
    post: { ...r.post, saved: true, myVote: voteOf.get(String(r.post._id)) || 0 },
  }));
  items.sort(Object.hasOwn(SORTERS, req.query.sort ?? '') ? SORTERS[req.query.sort] : SORTERS.date);
  res.json({ items });
});

router.post('/', async (req, res) => {
  const postId = toId(req.body.postId);
  if (!(await Post.exists({ _id: postId }))) throw httpError(404, 'This post no longer exists.');
  await SavedPost.updateOne({ user: req.userId, post: postId }, { $setOnInsert: { user: req.userId, post: postId } }, { upsert: true });
  res.status(201).json({ saved: true });
});

// Move a saved post to a folder (folderId null = unfiled).
router.put('/:postId', async (req, res) => {
  let folder = null;
  if (req.body.folderId) {
    folder = toId(req.body.folderId);
    if (!(await Folder.exists({ _id: folder, user: req.userId }))) throw httpError(404, 'Folder not found.');
  }
  const { matchedCount } = await SavedPost.updateOne({ user: req.userId, post: toId(req.params.postId) }, { $set: { folder } });
  if (!matchedCount) throw httpError(404, 'This post is not in your saved list.');
  res.json({ folder });
});

router.delete('/:postId', async (req, res) => {
  await SavedPost.deleteOne({ user: req.userId, post: toId(req.params.postId) });
  res.status(204).end();
});

// Group saved posts by topic: TF-IDF + K-means, labels from distinctive centroid terms.
router.post('/cluster', async (req, res) => {
  const rows = (await SavedPost.find({ user: req.userId }).populate(POPULATE).lean()).filter((r) => r.post);
  if (rows.length < 2) throw httpError(400, 'Save at least 2 posts to group them by topic.');

  const docs = rows.map(({ post }) => `${post.title} ${post.body} ${post.group.title} ${post.group.tags.join(' ')}`);
  const { labels, clusters } = clusterDocs(docs);
  const termsOf = new Map(clusters.map((c) => [c.id, c.terms]));

  await SavedPost.bulkWrite(
    rows.map((r, i) => ({
      updateOne: { filter: { _id: r._id }, update: { $set: { clusterId: labels[i], clusterTerms: termsOf.get(labels[i]) } } },
    })),
  );
  res.json({ clusters: clusters.map((c) => ({ ...c, postIds: rows.filter((_, i) => labels[i] === c.id).map((r) => r.post._id) })) });
});

export default router;
