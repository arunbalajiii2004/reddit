import { Post, Vote, SavedPost } from '../models/index.js';

const lookup = (from, field, project) => [
  { $lookup: { from, localField: field, foreignField: '_id', as: field, pipeline: [{ $project: project }] } },
  { $unwind: `$${field}` },
];

// Hot rank: score decays with age, like Reddit's "Best".
const HOT = {
  $divide: [
    '$score',
    { $pow: [{ $add: [{ $dateDiff: { startDate: '$createdAt', endDate: '$$NOW', unit: 'hour' } }, 2] }, 1.5] },
  ],
};

export const SORTS = { best: { hot: -1, _id: -1 }, new: { createdAt: -1, _id: -1 }, top: { score: -1, _id: -1 } };

export function listPosts({ match = {}, sort = 'best', skip = 0, limit = 20 }) {
  return Post.aggregate([
    { $match: match },
    ...(sort === 'best' ? [{ $addFields: { hot: HOT } }] : []),
    { $sort: SORTS[sort] || SORTS.best },
    { $skip: skip },
    { $limit: limit },
    ...lookup('groups', 'group', { name: 1, title: 1, color: 1 }),
    ...lookup('users', 'author', { username: 1, displayName: 1, avatarColor: 1 }),
    { $project: { hot: 0 } },
  ]);
}

// Adds myVote (and saved, for posts) for the logged-in user.
export async function decorate(items, userId, { withSaved = true } = {}) {
  if (!userId || !items.length) return items.map((p) => ({ ...p, myVote: 0, ...(withSaved && { saved: false }) }));
  const ids = items.map((p) => p._id);
  const [votes, saved] = await Promise.all([
    Vote.find({ user: userId, target: { $in: ids } }).lean(),
    withSaved ? SavedPost.find({ user: userId, post: { $in: ids } }, { post: 1 }).lean() : [],
  ]);
  const voteOf = new Map(votes.map((v) => [String(v.target), v.value]));
  const savedSet = new Set(saved.map((s) => String(s.post)));
  return items.map((p) => ({
    ...p,
    myVote: voteOf.get(String(p._id)) || 0,
    ...(withSaved && { saved: savedSet.has(String(p._id)) }),
  }));
}

// Set the user's vote on a post or comment and keep the stored score in step.
export async function castVote(Model, kind, targetId, userId, value) {
  // Read the old vote in the same atomic step as the write, so parallel clicks can't double count.
  const filter = { user: userId, target: targetId };
  const old = value === 0
    ? await Vote.findOneAndDelete(filter)
    : await Vote.findOneAndUpdate(filter, { $set: { value, kind } }, { upsert: true, new: false });
  const delta = value - (old?.value || 0);
  const doc = await Model.findByIdAndUpdate(targetId, { $inc: { score: delta } }, { new: true, projection: { score: 1 } });
  return { score: doc.score, myVote: value };
}
