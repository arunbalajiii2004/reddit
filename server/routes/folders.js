import { Router } from 'express';
import { Folder, SavedPost } from '../models/index.js';
import { requireAuth, toId, text, httpError } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth);

router.get('/', async (req, res) => {
  const [folders, counts] = await Promise.all([
    Folder.find({ user: req.userId }).sort({ createdAt: 1 }).lean(),
    SavedPost.aggregate([{ $match: { user: req.userId } }, { $group: { _id: '$folder', count: { $sum: 1 } } }]),
  ]);
  const countOf = new Map(counts.map((c) => [String(c._id), c.count]));
  res.json({
    folders: folders.map((f) => ({ ...f, count: countOf.get(String(f._id)) || 0 })),
    unfiled: countOf.get('null') || 0,
  });
});

async function uniqueName(req, exceptId) {
  const name = text(req.body.name, { field: 'Folder name', min: 1, max: 40 });
  const clash = await Folder.findOne({ user: req.userId, name: new RegExp(`^${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') });
  if (clash && !clash._id.equals(exceptId)) throw httpError(409, 'You already have a folder with that name.');
  return name;
}

router.post('/', async (req, res) => {
  const folder = await Folder.create({ user: req.userId, name: await uniqueName(req) });
  res.status(201).json({ folder: { ...folder.toObject(), count: 0 } });
});

router.put('/:id', async (req, res) => {
  const id = toId(req.params.id);
  const name = await uniqueName(req, id);
  const folder = await Folder.findOneAndUpdate({ _id: id, user: req.userId }, { name }, { new: true });
  if (!folder) throw httpError(404, 'Folder not found.');
  res.json({ folder });
});

// Deleting a folder keeps its posts saved; they become unfiled.
router.delete('/:id', async (req, res) => {
  const id = toId(req.params.id);
  const { deletedCount } = await Folder.deleteOne({ _id: id, user: req.userId });
  if (!deletedCount) throw httpError(404, 'Folder not found.');
  await SavedPost.updateMany({ user: req.userId, folder: id }, { $set: { folder: null } });
  res.status(204).end();
});

export default router;
