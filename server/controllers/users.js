const User = require('../models/User');
const Post = require('../models/Post');
const Follow = require('../models/Follow');
const { ApiError, asyncHandler, paginate, pageResult, escapeRegex } = require('../utils/http');
const { notify } = require('../utils/notify');
const { decoratePosts, AUTHOR, COMMUNITY } = require('../utils/feed');
const { removeUpload } = require('../utils/files');
const { checkContent } = require('../utils/moderation');

const findByUsername = async (username) => {
  const user = await User.findOne({ username: String(username).toLowerCase() });
  if (!user) throw new ApiError(404, 'User not found');
  return user;
};

// GET /api/users/search?q=
exports.search = asyncHandler(async (req, res) => {
  const q = String(req.query.q || '').trim();
  if (!q) return res.json({ items: [] });
  const rx = new RegExp(escapeRegex(q), 'i');
  const users = await User.find({ status: 'active', $or: [{ name: rx }, { username: rx }] }).limit(20).select('name username avatarUrl bio');
  res.json({ items: users });
});

// GET /api/users/:username
exports.getProfile = asyncHandler(async (req, res) => {
  const user = await findByUsername(req.params.username);
  const [followers, following, posts, isFollowing] = await Promise.all([
    Follow.countDocuments({ following: user._id }),
    Follow.countDocuments({ follower: user._id }),
    Post.countDocuments({ author: user._id }),
    Follow.exists({ follower: req.user._id, following: user._id }),
  ]);
  const { email, ...safe } = user.toJSON(); // email stays private
  res.json({ user: String(user._id) === String(req.user._id) ? user : safe, stats: { followers, following, posts }, isFollowing: !!isFollowing });
});

// PUT /api/users/me  (multipart: avatar optional)
exports.updateMe = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);
  const { name, bio, interests } = req.body;
  const bad = checkContent(`${bio || ''} ${name || ''}`);
  if (bad) { if (req.file) removeUpload('/uploads/' + req.file.filename); throw new ApiError(400, bad); }
  if (name !== undefined) user.name = name;
  if (bio !== undefined) user.bio = bio;
  if (interests !== undefined) {
    const list = Array.isArray(interests) ? interests : String(interests).split(',');
    user.interests = [...new Set(list.map((s) => s.trim().toLowerCase()).filter(Boolean))].slice(0, 8);
  }
  if (req.file) { removeUpload(user.avatarUrl); user.avatarUrl = '/uploads/' + req.file.filename; }
  try { await user.save(); } catch (e) { if (req.file) removeUpload('/uploads/' + req.file.filename); throw e; }
  res.json({ user });
});

// POST /api/users/:username/follow
exports.follow = asyncHandler(async (req, res) => {
  const target = await findByUsername(req.params.username);
  if (String(target._id) === String(req.user._id)) throw new ApiError(400, 'You cannot follow yourself');
  const r = await Follow.updateOne({ follower: req.user._id, following: target._id }, { $setOnInsert: { follower: req.user._id, following: target._id } }, { upsert: true });
  if (r.upsertedCount) await notify({ recipient: target._id, actor: req.user._id, type: 'follow' });
  res.json({ isFollowing: true, followers: await Follow.countDocuments({ following: target._id }) });
});

// DELETE /api/users/:username/follow
exports.unfollow = asyncHandler(async (req, res) => {
  const target = await findByUsername(req.params.username);
  await Follow.deleteOne({ follower: req.user._id, following: target._id });
  res.json({ isFollowing: false, followers: await Follow.countDocuments({ following: target._id }) });
});

// GET /api/users/:username/followers | /following
const list = (field, other) => asyncHandler(async (req, res) => {
  const user = await findByUsername(req.params.username);
  const pg = paginate(req.query, 20);
  const filter = { [field]: user._id };
  const [rows, total] = await Promise.all([
    Follow.find(filter).sort({ createdAt: -1 }).skip(pg.skip).limit(pg.limit).populate(other, 'name username avatarUrl bio'),
    Follow.countDocuments(filter),
  ]);
  const people = rows.map((r) => r[other]).filter(Boolean);
  const mine = await Follow.find({ follower: req.user._id, following: { $in: people.map((p) => p._id) } }).select('following').lean();
  const set = new Set(mine.map((m) => String(m.following)));
  res.json(pageResult(people.map((p) => ({ ...p.toObject(), isFollowing: set.has(String(p._id)), isMe: String(p._id) === String(req.user._id) })), total, pg));
});
exports.followers = list('following', 'follower');
exports.following = list('follower', 'following');

// GET /api/users/:username/posts
exports.posts = asyncHandler(async (req, res) => {
  const user = await findByUsername(req.params.username);
  const pg = paginate(req.query);
  const [posts, total] = await Promise.all([
    Post.find({ author: user._id }).sort({ createdAt: -1 }).skip(pg.skip).limit(pg.limit).populate('author', AUTHOR).populate('community', COMMUNITY),
    Post.countDocuments({ author: user._id }),
  ]);
  res.json(pageResult(await decoratePosts(posts, req.user._id), total, pg));
});
