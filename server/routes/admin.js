const router = require('express').Router();
const User = require('../models/User');
const Post = require('../models/Post');
const Community = require('../models/Community');
const Report = require('../models/Report');
const { protect, requireRole } = require('../middleware/auth');
const { ApiError, asyncHandler, paginate, pageResult, escapeRegex } = require('../utils/http');
const { removePost } = require('../utils/cleanup');
const { AUTHOR } = require('../utils/feed');

router.use(protect, requireRole('moderator', 'admin'));

// GET /api/admin/stats
router.get('/stats', asyncHandler(async (req, res) => {
  const [users, suspended, posts, communities, openReports] = await Promise.all([
    User.countDocuments(), User.countDocuments({ status: 'suspended' }), Post.countDocuments(), Community.countDocuments(), Report.countDocuments({ status: 'open' }),
  ]);
  res.json({ users, suspended, posts, communities, openReports });
}));

// GET /api/admin/reports?status=open
router.get('/reports', asyncHandler(async (req, res) => {
  const pg = paginate(req.query);
  const filter = { status: req.query.status || 'open' };
  const [rows, total] = await Promise.all([
    Report.find(filter).sort({ createdAt: -1 }).skip(pg.skip).limit(pg.limit).populate('reporter', 'name username').populate('resolvedBy', 'name username'),
    Report.countDocuments(filter),
  ]);
  // Attach a preview of the reported post / user so moderators can decide.
  const items = await Promise.all(rows.map(async (r) => {
    const o = r.toObject();
    o.target = r.targetType === 'post'
      ? await Post.findById(r.targetId).populate('author', AUTHOR).lean()
      : await User.findById(r.targetId).select('name username avatarUrl status role bio').lean();
    return o;
  }));
  res.json(pageResult(items, total, pg));
}));

// PATCH /api/admin/reports/:id  { action: 'remove_content'|'suspend_user'|'dismiss', note }
router.patch('/reports/:id', asyncHandler(async (req, res) => {
  const report = await Report.findById(req.params.id);
  if (!report) throw new ApiError(404, 'Report not found');
  if (report.status !== 'open') throw new ApiError(409, 'This report was already handled');
  const { action, note = '' } = req.body;
  if (!['remove_content', 'suspend_user', 'dismiss'].includes(action)) throw new ApiError(400, 'Unknown action');

  if (action === 'remove_content') {
    if (report.targetType !== 'post') throw new ApiError(400, 'Only posts can be removed');
    const post = await Post.findById(report.targetId);
    if (post) await removePost(post);
  }
  if (action === 'suspend_user') {
    const userId = report.targetType === 'user' ? report.targetId : (await Post.findById(report.targetId))?.author;
    const user = userId && await User.findById(userId);
    if (!user) throw new ApiError(404, 'User no longer exists');
    if (user.role !== 'user' && req.user.role !== 'admin') throw new ApiError(403, 'Only an admin can suspend staff');
    if (String(user._id) === String(req.user._id)) throw new ApiError(400, 'You cannot suspend yourself');
    user.status = 'suspended';
    await user.save();
  }
  report.status = action === 'dismiss' ? 'dismissed' : 'resolved';
  report.resolvedBy = req.user._id;
  report.resolution = note || action.replace('_', ' ');
  await report.save();
  res.json({ report });
}));

// GET /api/admin/users?q=&status=
router.get('/users', asyncHandler(async (req, res) => {
  const pg = paginate(req.query, 15);
  const filter = {};
  if (req.query.status) filter.status = req.query.status;
  if (req.query.q) { const rx = new RegExp(escapeRegex(String(req.query.q)), 'i'); filter.$or = [{ name: rx }, { username: rx }, { email: rx }]; }
  const [items, total] = await Promise.all([User.find(filter).sort({ createdAt: -1 }).skip(pg.skip).limit(pg.limit), User.countDocuments(filter)]);
  res.json(pageResult(items, total, pg));
}));

// PATCH /api/admin/users/:id  { status?, role? }  - role changes are admin-only
router.patch('/users/:id', asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) throw new ApiError(404, 'User not found');
  if (String(user._id) === String(req.user._id)) throw new ApiError(400, 'You cannot change your own account here');
  if (user.role !== 'user' && req.user.role !== 'admin') throw new ApiError(403, 'Only an admin can change staff accounts');
  const { status, role } = req.body;
  if (status) {
    if (!['active', 'suspended'].includes(status)) throw new ApiError(400, 'Invalid status');
    user.status = status;
  }
  if (role) {
    if (req.user.role !== 'admin') throw new ApiError(403, 'Only an admin can change roles');
    if (!['user', 'moderator', 'admin'].includes(role)) throw new ApiError(400, 'Invalid role');
    user.role = role;
  }
  await user.save();
  res.json({ user });
}));

module.exports = router;
