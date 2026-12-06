const router = require('express').Router();
const Notification = require('../models/Notification');
const { protect } = require('../middleware/auth');
const { ApiError, asyncHandler, paginate, pageResult } = require('../utils/http');

router.use(protect);

// GET /api/notifications?unread=1&page=
router.get('/', asyncHandler(async (req, res) => {
  const pg = paginate(req.query, 20);
  const filter = { recipient: req.user._id };
  if (req.query.unread === '1') filter.readAt = null;
  const [items, total] = await Promise.all([
    Notification.find(filter).sort({ createdAt: -1 }).skip(pg.skip).limit(pg.limit)
      .populate('actor', 'name username avatarUrl').populate('community', 'name slug').populate('post', 'text'),
    Notification.countDocuments(filter),
  ]);
  res.json(pageResult(items, total, pg));
}));

router.get('/unread-count', asyncHandler(async (req, res) => {
  res.json({ count: await Notification.countDocuments({ recipient: req.user._id, readAt: null }) });
}));

router.patch('/read-all', asyncHandler(async (req, res) => {
  await Notification.updateMany({ recipient: req.user._id, readAt: null }, { readAt: new Date() });
  res.json({ message: 'All notifications marked as read' });
}));

const setRead = (value) => asyncHandler(async (req, res) => {
  const n = await Notification.findOneAndUpdate({ _id: req.params.id, recipient: req.user._id }, { readAt: value ? new Date() : null }, { new: true });
  if (!n) throw new ApiError(404, 'Notification not found');
  res.json({ notification: n });
});
router.patch('/:id/read', setRead(true));
router.patch('/:id/unread', setRead(false));

module.exports = router;
