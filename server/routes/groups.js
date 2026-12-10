import { Router } from 'express';
import { Group, User } from '../models/index.js';
import { requireAuth, optionalAuth, toId, httpError } from '../middleware/auth.js';

const router = Router();

async function joinedSet(userId) {
  if (!userId) return new Set();
  const user = await User.findById(userId, { joinedGroups: 1 }).lean();
  return new Set((user?.joinedGroups || []).map(String));
}

router.get('/', optionalAuth, async (req, res) => {
  const filter = req.query.q ? { $text: { $search: String(req.query.q).slice(0, 100) } } : {};
  const [groups, joined] = await Promise.all([Group.find(filter).sort({ memberCount: -1 }).lean(), joinedSet(req.userId)]);
  res.json({ groups: groups.map((g) => ({ ...g, joined: joined.has(String(g._id)) })) });
});

router.get('/:name', optionalAuth, async (req, res) => {
  const group = await Group.findOne({ name: String(req.params.name) }).lean();
  if (!group) throw httpError(404, 'Community not found.');
  const joined = await joinedSet(req.userId);
  res.json({ group: { ...group, joined: joined.has(String(group._id)) } });
});

async function setMembership(req, res, join) {
  const groupId = toId(req.params.id);
  if (!(await Group.exists({ _id: groupId }))) throw httpError(404, 'Community not found.');
  const update = join ? { $addToSet: { joinedGroups: groupId } } : { $pull: { joinedGroups: groupId } };
  const { modifiedCount } = await User.updateOne({ _id: req.userId }, update);
  const group = modifiedCount
    ? await Group.findByIdAndUpdate(groupId, { $inc: { memberCount: join ? 1 : -1 } }, { new: true })
    : await Group.findById(groupId);
  res.json({ joined: join, memberCount: group.memberCount, group: { _id: group._id, name: group.name, title: group.title, color: group.color } });
}

router.post('/:id/join', requireAuth, (req, res) => setMembership(req, res, true));
router.delete('/:id/join', requireAuth, (req, res) => setMembership(req, res, false));

export default router;
