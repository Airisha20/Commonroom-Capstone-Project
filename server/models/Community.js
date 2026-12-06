const mongoose = require('mongoose');

const communitySchema = new mongoose.Schema({
  name: { type: String, required: [true, 'Room name is required'], trim: true, minlength: [3, 'Room name needs at least 3 characters'], maxlength: 40 },
  slug: { type: String, required: true, unique: true, index: true },
  description: { type: String, required: [true, 'Add a short description'], trim: true, maxlength: 300 },
  rules: { type: String, default: '', trim: true, maxlength: 1000 },
  color: { type: String, default: '#14746F' },
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
}, { timestamps: true });

module.exports = mongoose.model('Community', communitySchema);
