import { Router } from 'express';
import { Group, Post } from '../models/index.js';

const router = Router();
const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

router.get('/', async (req, res) => {
  const q = String(req.query.q || '').trim().slice(0, 80);
  if (!q) return res.json({ groups: [], posts: [] });
  const re = new RegExp(escape(q), 'i');
  const [groups, posts] = await Promise.all([
    Group.find({ $or: [{ name: re }, { title: re }, { tags: re }] }, { name: 1, title: 1, color: 1, memberCount: 1 })
      .sort({ memberCount: -1 }).limit(5).lean(),
    Post.find({ title: re }, { title: 1, score: 1, commentCount: 1, group: 1 })
      .populate('group', 'name color').sort({ score: -1 }).limit(6).lean(),
  ]);
  res.json({ groups, posts });
});

export default router;
