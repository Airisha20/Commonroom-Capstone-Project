const Post = require('../models/Post');
const Comment = require('../models/Comment');
const Like = require('../models/Like');
const Bookmark = require('../models/Bookmark');
const Notification = require('../models/Notification');
const Report = require('../models/Report');
const { removeUpload } = require('./files');

// Deletes a post and everything that hangs off it.
exports.removePost = async (post) => {
  await Promise.all([
    Comment.deleteMany({ post: post._id }),
    Like.deleteMany({ post: post._id }),
    Bookmark.deleteMany({ post: post._id }),
    Notification.deleteMany({ post: post._id }),
    Report.updateMany({ targetType: 'post', targetId: post._id, status: 'open' }, { status: 'resolved', resolution: 'Post was removed' }),
  ]);
  removeUpload(post.mediaUrl);
  await Post.deleteOne({ _id: post._id });
};
