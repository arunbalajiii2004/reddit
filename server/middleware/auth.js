import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';

// shortcut: dev fallback secret, set JWT_SECRET in any shared or deployed environment.
const SECRET = process.env.JWT_SECRET || 'dev-only-secret-change-me';

export const signToken = (userId) => jwt.sign({ sub: String(userId) }, SECRET, { expiresIn: '7d' });

function readUserId(req) {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) return null;
  try {
    const { sub } = jwt.verify(header.slice(7), SECRET);
    return mongoose.isValidObjectId(sub) ? new mongoose.Types.ObjectId(sub) : null;
  } catch {
    return null;
  }
}

export function requireAuth(req, res, next) {
  req.userId = readUserId(req);
  if (!req.userId) return res.status(401).json({ error: 'Please log in to continue.' });
  next();
}

export function optionalAuth(req, _res, next) {
  req.userId = readUserId(req);
  next();
}

export const httpError = (status, message) => Object.assign(new Error(message), { status });

export function toId(value) {
  if (!mongoose.isValidObjectId(value)) throw httpError(400, 'Invalid id.');
  return new mongoose.Types.ObjectId(String(value));
}

export function text(value, { field, min = 0, max }) {
  const s = typeof value === 'string' ? value.trim() : '';
  if (s.length < min) throw httpError(400, min > 1 ? `${field} must be at least ${min} characters.` : `${field} is required.`);
  if (s.length > max) throw httpError(400, `${field} must be at most ${max} characters.`);
  return s;
}
