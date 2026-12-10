import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { User } from '../models/index.js';
import { requireAuth, signToken, text, httpError } from '../middleware/auth.js';

const router = Router();
const GROUP_FIELDS = 'name title color';
const COLORS = ['#ff6a3d', '#7c5cff', '#16a34a', '#0ea5e9', '#e11d48', '#f59e0b', '#14b8a6'];

const withGroups = (id) => User.findById(id).populate('joinedGroups', GROUP_FIELDS);

router.post('/register', async (req, res) => {
  const username = text(req.body.username, { field: 'Username', min: 3, max: 20 }).toLowerCase();
  if (!/^[a-z0-9_]+$/.test(username)) throw httpError(400, 'Username can use letters, numbers and _ only.');
  const email = text(req.body.email, { field: 'Email', min: 3, max: 120 });
  if (!/^\S+@\S+\.\S+$/.test(email)) throw httpError(400, 'Enter a valid email address.');
  const password = typeof req.body.password === 'string' ? req.body.password : '';
  if (password.length < 8) throw httpError(400, 'Password must be at least 8 characters.');
  if (await User.exists({ username })) throw httpError(409, 'That username is taken.');
  const user = await User.create({
    username,
    email,
    displayName: username,
    passwordHash: await bcrypt.hash(password, 10),
    avatarColor: COLORS[Math.floor(Math.random() * COLORS.length)],
  });
  res.status(201).json({ token: signToken(user._id), user: await withGroups(user._id) });
});

router.post('/login', async (req, res) => {
  const username = String(req.body.username || '').trim().toLowerCase();
  const user = await User.findOne({ username });
  if (!user || !(await bcrypt.compare(String(req.body.password || ''), user.passwordHash))) {
    throw httpError(401, 'Wrong username or password.');
  }
  res.json({ token: signToken(user._id), user: await withGroups(user._id) });
});

router.get('/me', requireAuth, async (req, res) => {
  const user = await withGroups(req.userId);
  if (!user) throw httpError(401, 'Please log in to continue.');
  res.json({ user });
});

export default router;
