import { Router } from 'express';
import { User, Post, SavedPost } from '../models/index.js';
import { requireAuth, text, httpError } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth);

router.get('/me', async (req, res) => {
  const [user, karma, postCount, savedCount] = await Promise.all([
    User.findById(req.userId).populate('joinedGroups', 'name title color description memberCount'),
    Post.aggregate([{ $match: { author: req.userId } }, { $group: { _id: null, total: { $sum: '$score' } } }]),
    Post.countDocuments({ author: req.userId }),
    SavedPost.countDocuments({ user: req.userId }),
  ]);
  if (!user) throw httpError(401, 'Please log in to continue.');
  res.json({ user, stats: { karma: karma[0]?.total || 0, posts: postCount, saved: savedCount, communities: user.joinedGroups.length } });
});

router.put('/me', async (req, res) => {
  const displayName = text(req.body.displayName, { field: 'Display name', min: 1, max: 40 });
  const bio = text(req.body.bio, { field: 'Bio', max: 200 });
  const user = await User.findByIdAndUpdate(req.userId, { displayName, bio }, { new: true, runValidators: true });
  res.json({ user: { displayName: user.displayName, bio: user.bio } });
});

export default router;
