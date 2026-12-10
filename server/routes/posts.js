import { Router } from 'express';
import { Post, Comment, Group, Vote, SavedPost } from '../models/index.js';
import { requireAuth, optionalAuth, toId, text, httpError } from '../middleware/auth.js';
import { listPosts, decorate, castVote, SORTS } from '../lib/posts.js';

const router = Router();
const AUTHOR = 'username displayName avatarColor';

function readVote(value) {
  if (![-1, 0, 1].includes(value)) throw httpError(400, 'Vote must be -1, 0 or 1.');
  return value;
}

router.get('/', optionalAuth, async (req, res) => {
  const sort = Object.hasOwn(SORTS, req.query.sort ?? '') ? req.query.sort : 'best';
  const limit = Math.min(Math.max(parseInt(req.query.limit) || 10, 1), 50);
  const skip = Math.max(parseInt(req.query.skip) || 0, 0);
  const match = {};
  if (req.query.group) {
    const group = await Group.findOne({ name: String(req.query.group) }, { _id: 1 });
    if (!group) throw httpError(404, 'Community not found.');
    match.group = group._id;
  }
  if (req.query.author === 'me') {
    if (!req.userId) throw httpError(401, 'Please log in to continue.');
    match.author = req.userId;
  }
  const posts = await decorate(await listPosts({ match, sort, skip, limit }), req.userId);
  res.json({ posts, hasMore: posts.length === limit });
});

router.get('/:id', optionalAuth, async (req, res) => {
  const [post] = await listPosts({ match: { _id: toId(req.params.id) }, limit: 1 });
  if (!post) throw httpError(404, 'This post no longer exists.');
  const comments = await Comment.find({ post: post._id }).populate('author', AUTHOR).sort({ score: -1, createdAt: 1 }).lean();
  const [decorated] = await decorate([post], req.userId);
  res.json({ post: decorated, comments: await decorate(comments, req.userId, { withSaved: false }) });
});

router.post('/', requireAuth, async (req, res) => {
  const title = text(req.body.title, { field: 'Title', min: 1, max: 300 });
  const body = text(req.body.body, { field: 'Body', max: 10000 });
  const group = await Group.findById(toId(req.body.groupId), { _id: 1 });
  if (!group) throw httpError(400, 'Pick a community for your post.');
  const post = await Post.create({ title, body, group: group._id, author: req.userId });
  await Vote.create({ user: req.userId, target: post._id, kind: 'post', value: 1 });
  res.status(201).json({ id: post._id });
});

async function ownPost(req) {
  const post = await Post.findById(toId(req.params.id));
  if (!post) throw httpError(404, 'This post no longer exists.');
  if (!post.author.equals(req.userId)) throw httpError(403, 'You can only change your own posts.');
  return post;
}

router.put('/:id', requireAuth, async (req, res) => {
  const post = await ownPost(req);
  post.title = text(req.body.title, { field: 'Title', min: 1, max: 300 });
  post.body = text(req.body.body, { field: 'Body', max: 10000 });
  await post.save();
  res.json({ title: post.title, body: post.body, updatedAt: post.updatedAt });
});

router.delete('/:id', requireAuth, async (req, res) => {
  const post = await ownPost(req);
  const commentIds = (await Comment.find({ post: post._id }, { _id: 1 }).lean()).map((c) => c._id);
  await Promise.all([
    Comment.deleteMany({ post: post._id }),
    Vote.deleteMany({ target: { $in: [post._id, ...commentIds] } }),
    SavedPost.deleteMany({ post: post._id }),
    post.deleteOne(),
  ]);
  res.status(204).end();
});

router.post('/:id/vote', requireAuth, async (req, res) => {
  const id = toId(req.params.id);
  if (!(await Post.exists({ _id: id }))) throw httpError(404, 'This post no longer exists.');
  res.json(await castVote(Post, 'post', id, req.userId, readVote(req.body.value)));
});

router.post('/:id/comments', requireAuth, async (req, res) => {
  const postId = toId(req.params.id);
  if (!(await Post.exists({ _id: postId }))) throw httpError(404, 'This post no longer exists.');
  const body = text(req.body.body, { field: 'Comment', min: 1, max: 10000 });
  let depth = 0;
  let parent = null;
  if (req.body.parentId) {
    const p = await Comment.findById(toId(req.body.parentId), { post: 1, depth: 1 });
    if (!p || !p.post.equals(postId)) throw httpError(400, 'The comment you replied to is gone.');
    [parent, depth] = [p._id, p.depth + 1];
  }
  const comment = await Comment.create({ post: postId, parent, depth, body, author: req.userId });
  await Promise.all([
    Vote.create({ user: req.userId, target: comment._id, kind: 'comment', value: 1 }),
    Post.updateOne({ _id: postId }, { $inc: { commentCount: 1 } }),
  ]);
  await comment.populate('author', AUTHOR);
  res.status(201).json({ ...comment.toObject(), myVote: 1 });
});

router.post('/comments/:id/vote', requireAuth, async (req, res) => {
  const id = toId(req.params.id);
  if (!(await Comment.exists({ _id: id }))) throw httpError(404, 'This comment no longer exists.');
  res.json(await castVote(Comment, 'comment', id, req.userId, readVote(req.body.value)));
});

export default router;
