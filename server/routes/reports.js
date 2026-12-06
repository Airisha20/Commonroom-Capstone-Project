const router = require('express').Router();
const Report = require('../models/Report');
const Post = require('../models/Post');
const User = require('../models/User');
const { protect } = require('../middleware/auth');
const { ApiError, asyncHandler } = require('../utils/http');

// POST /api/reports  { targetType: 'post'|'user', targetId, reason }
router.post('/', protect, asyncHandler(async (req, res) => {
  const { targetType, targetId, reason } = req.body;
  if (!['post', 'user'].includes(targetType)) throw new ApiError(400, 'targetType must be post or user');
  const target = targetType === 'post' ? await Post.findById(targetId) : await User.findById(targetId);
  if (!target) throw new ApiError(404, `That ${targetType} no longer exists`);
  const ownerId = targetType === 'post' ? target.author : target._id;
  if (String(ownerId) === String(req.user._id)) throw new ApiError(400, 'You cannot report yourself');
  const dup = await Report.exists({ reporter: req.user._id, targetType, targetId, status: 'open' });
  if (dup) throw new ApiError(409, 'You already reported this. A moderator will review it.');
  await Report.create({ reporter: req.user._id, targetType, targetId, reason });
  res.status(201).json({ message: 'Report sent. Thanks for helping keep Commonroom safe.' });
}));

module.exports = router;
