import { Router } from 'express';
import { readFileSync } from 'node:fs';
import { Group, Post, User, SavedPost, Vote, Recommendation } from '../models/index.js';
import { requireAuth, optionalAuth, httpError } from '../middleware/auth.js';
import { tokenize, buildIdf, vectorize, cosine, sharedTerms } from '../ml/tfidf.js';

const router = Router();
const quiz = JSON.parse(readFileSync(new URL('../data/quiz.json', import.meta.url), 'utf8'));
const optionById = new Map(Object.values(quiz.questions).flatMap((q) => q.options.map((o) => [o.id, o])));

router.get('/quiz', (_req, res) => res.json(quiz));

// Text the user already engaged with: titles of saved and upvoted posts.
async function historyText(userId) {
  const [saved, votes] = await Promise.all([
    SavedPost.find({ user: userId }, { post: 1 }).lean(),
    Vote.find({ user: userId, kind: 'post', value: 1 }, { target: 1 }).lean(),
  ]);
  const ids = [...saved.map((s) => s.post), ...votes.map((v) => v.target)];
  const posts = await Post.find({ _id: { $in: ids } }, { title: 1 }).lean();
  return { text: posts.map((p) => p.title).join(' '), count: posts.length };
}

router.post('/groups', optionalAuth, async (req, res) => {
  const answers = Array.isArray(req.body.answers) ? req.body.answers.slice(0, 10).map(String) : [];
  const options = answers.map((id) => optionById.get(id));
  if (!options.length || options.some((o) => !o)) throw httpError(400, 'Answer the questions to get recommendations.');

  const [groups, titles, user] = await Promise.all([
    Group.find().lean(),
    Post.aggregate([{ $sort: { score: -1 } }, { $group: { _id: '$group', titles: { $push: '$title' } } }]),
    req.userId ? User.findById(req.userId, { joinedGroups: 1 }).lean() : null,
  ]);
  const titlesOf = new Map(titles.map((t) => [String(t._id), t.titles.slice(0, 15).join(' ')]));

  // Each community is a document: title, description, tags (weighted x2) and its top post titles.
  const tokenLists = groups.map((g) =>
    tokenize([g.title, g.description, g.tags.join(' '), g.tags.join(' '), titlesOf.get(String(g._id)) || ''].join(' ')),
  );
  const idf = buildIdf(tokenLists);
  const groupVectors = tokenLists.map((t) => vectorize(t, idf));

  // Quiz answers decide the ranking (80%); saved and upvoted posts only nudge it (20%).
  const quiz = vectorize(tokenize(options.flatMap((o) => o.keywords).join(' ')), idf);
  const history = req.userId ? await historyText(req.userId) : { text: '', count: 0 };
  const past = vectorize(tokenize(history.text), idf);

  const joined = new Set((user?.joinedGroups || []).map(String));
  const results = groups
    .map((g, i) => ({
      group: { ...g, joined: false },
      score: 0.8 * cosine(quiz, groupVectors[i]) + 0.2 * cosine(past, groupVectors[i]),
      terms: sharedTerms(quiz, groupVectors[i], 4),
    }))
    .filter((r) => !joined.has(String(r.group._id)) && r.terms.length > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 5);

  if (req.userId) {
    // One stored result per user; a retake replaces it.
    await Recommendation.findOneAndUpdate(
      { user: req.userId },
      { answers, results: results.map((r) => ({ group: r.group._id, score: r.score, terms: r.terms })) },
      { upsert: true },
    );
  }
  res.json({ results, basedOn: { answers: answers.length, posts: history.count } });
});

router.get('/latest', requireAuth, async (req, res) => {
  const rec = await Recommendation.findOne({ user: req.userId }).populate('results.group').lean();
  if (!rec) return res.json({ latest: null });
  const user = await User.findById(req.userId, { joinedGroups: 1 }).lean();
  const joined = new Set(user.joinedGroups.map(String));
  res.json({
    latest: {
      createdAt: rec.createdAt,
      results: rec.results.filter((r) => r.group).map((r) => ({ ...r, group: { ...r.group, joined: joined.has(String(r.group._id)) } })),
    },
  });
});

export default router;
