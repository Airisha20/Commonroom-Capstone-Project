const mongoose = require('mongoose');

const likeSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  post: { type: mongoose.Schema.Types.ObjectId, ref: 'Post', required: true, index: true },
}, { timestamps: true });
likeSchema.index({ user: 1, post: 1 }, { unique: true }); // one like per user per post

module.exports = mongoose.model('Like', likeSchema);
