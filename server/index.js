import express from 'express';
import mongoose from 'mongoose';
import cors from 'cors';
import auth from './routes/auth.js';
import posts from './routes/posts.js';
import groups from './routes/groups.js';
import saved from './routes/saved.js';
import folders from './routes/folders.js';
import recommendations from './routes/recommendations.js';
import users from './routes/users.js';
import search from './routes/search.js';

const PORT = process.env.PORT || 5050;
const MONGO_URL = process.env.MONGO_URL || 'mongodb://127.0.0.1:27017/redditplus';

const app = express();
app.use(cors({ origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173' }));
app.use(express.json({ limit: '100kb' }));
app.use((req, _res, next) => { req.body ??= {}; next(); }); // Express 5 leaves body undefined when none is sent

app.use('/api/auth', auth);
app.use('/api/posts', posts);
app.use('/api/groups', groups);
app.use('/api/saved', saved);
app.use('/api/folders', folders);
app.use('/api/recommendations', recommendations);
app.use('/api/users', users);
app.use('/api/search', search);

app.use((_req, res) => res.status(404).json({ error: 'Not found.' }));
// Express 5 forwards async errors here. Known errors keep their message; others are hidden.
app.use((err, _req, res, _next) => {
  if (err.name === 'ValidationError') return res.status(400).json({ error: Object.values(err.errors)[0].message });
  if (err.code === 11000) return res.status(409).json({ error: 'That name is already taken.' });
  if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'Invalid JSON body.' });
  if (!err.status) console.error(err);
  res.status(err.status || 500).json({ error: err.status ? err.message : 'Something went wrong. Please try again.' });
});

await mongoose.connect(MONGO_URL);
app.listen(PORT, () => console.log(`API ready on http://localhost:${PORT}`));
