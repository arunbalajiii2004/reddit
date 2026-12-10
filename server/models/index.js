import mongoose from 'mongoose';

const { Schema, model } = mongoose;
const ref = (name, extra = {}) => ({ type: Schema.Types.ObjectId, ref: name, ...extra });

const userSchema = new Schema(
  {
    username: { type: String, required: true, unique: true, trim: true, lowercase: true, match: /^[a-z0-9_]{3,20}$/ },
    email: { type: String, required: true, trim: true, lowercase: true, maxlength: 120 },
    passwordHash: { type: String, required: true },
    displayName: { type: String, trim: true, maxlength: 40 },
    bio: { type: String, default: '', maxlength: 200 },
    avatarColor: { type: String, default: '#ff6a3d' },
    joinedGroups: [ref('Group')],
  },
  { timestamps: true },
);
userSchema.set('toJSON', { transform: (_doc, ret) => { delete ret.passwordHash; return ret; } });

const groupSchema = new Schema({
  name: { type: String, required: true, unique: true },
  title: { type: String, required: true },
  description: { type: String, default: '' },
  tags: [String],
  color: { type: String, default: '#ff6a3d' },
  memberCount: { type: Number, default: 0 },
});
groupSchema.index({ name: 'text', title: 'text', description: 'text', tags: 'text' });

const postSchema = new Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 300 },
    body: { type: String, default: '', maxlength: 10000 },
    group: ref('Group', { required: true, index: true }),
    author: ref('User', { required: true, index: true }),
    score: { type: Number, default: 1 },
    commentCount: { type: Number, default: 0 },
  },
  { timestamps: true },
);
postSchema.index({ createdAt: -1 });
postSchema.index({ score: -1 });

const commentSchema = new Schema(
  {
    post: ref('Post', { required: true, index: true }),
    parent: ref('Comment', { default: null }),
    author: ref('User', { required: true }),
    body: { type: String, required: true, trim: true, maxlength: 10000 },
    score: { type: Number, default: 1 },
    depth: { type: Number, default: 0 },
  },
  { timestamps: true },
);

const voteSchema = new Schema({
  user: ref('User', { required: true }),
  target: { type: Schema.Types.ObjectId, required: true },
  kind: { type: String, enum: ['post', 'comment'], required: true },
  value: { type: Number, enum: [-1, 1], required: true },
});
voteSchema.index({ user: 1, target: 1 }, { unique: true });

const folderSchema = new Schema(
  {
    user: ref('User', { required: true, index: true }),
    name: { type: String, required: true, trim: true, maxlength: 40 },
  },
  { timestamps: true },
);

const savedPostSchema = new Schema(
  {
    user: ref('User', { required: true, index: true }),
    post: ref('Post', { required: true }),
    folder: ref('Folder', { default: null }),
    clusterId: { type: Number, default: null },
    clusterTerms: [String],
  },
  { timestamps: true },
);
savedPostSchema.index({ user: 1, post: 1 }, { unique: true });

const recommendationSchema = new Schema(
  {
    user: ref('User', { required: true, index: true }),
    answers: [String],
    results: [{ group: ref('Group'), score: Number, terms: [String] }],
  },
  { timestamps: true },
);

export const User = model('User', userSchema);
export const Group = model('Group', groupSchema);
export const Post = model('Post', postSchema);
export const Comment = model('Comment', commentSchema);
export const Vote = model('Vote', voteSchema);
export const Folder = model('Folder', folderSchema);
export const SavedPost = model('SavedPost', savedPostSchema);
export const Recommendation = model('Recommendation', recommendationSchema);
