const mongoose = require('mongoose');

const postSchema = new mongoose.Schema({
  author: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  text: { type: String, default: '', trim: true, maxlength: [2000, 'Posts can be up to 2000 characters'] },
  mediaUrl: { type: String, default: '' },
  community: { type: mongoose.Schema.Types.ObjectId, ref: 'Community', default: null, index: true },
  visibility: { type: String, enum: ['public'], default: 'public' },
  edited: { type: Boolean, default: false },
}, { timestamps: true });
postSchema.index({ createdAt: -1 });

module.exports = mongoose.model('Post', postSchema);
