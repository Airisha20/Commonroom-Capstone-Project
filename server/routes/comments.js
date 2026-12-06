const router = require('express').Router();
const Comment = require('../models/Comment');
const { protect } = require('../middleware/auth');
const { ApiError, asyncHandler } = require('../utils/http');

// DELETE /api/comments/:id  (author, moderator or admin) - replies go with it
router.delete('/:id', protect, asyncHandler(async (req, res) => {
  const comment = await Comment.findById(req.params.id);
  if (!comment) throw new ApiError(404, 'Comment not found');
  const staff = ['moderator', 'admin'].includes(req.user.role);
  if (String(comment.author) !== String(req.user._id) && !staff) throw new ApiError(403, 'You can only delete your own comments');
  const ids = [comment._id];
  for (let i = 0; i < ids.length; i++) {
    const kids = await Comment.find({ parentComment: ids[i] }).select('_id');
    ids.push(...kids.map((k) => k._id));
  }
  await Comment.deleteMany({ _id: { $in: ids } });
  res.json({ message: 'Comment deleted', removed: ids.length });
}));

module.exports = router;
