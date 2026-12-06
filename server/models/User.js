const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  name: { type: String, required: [true, 'Name is required'], trim: true, maxlength: 60 },
  username: {
    type: String, required: [true, 'Username is required'], unique: true, lowercase: true, trim: true,
    match: [/^[a-z0-9_]{3,20}$/, 'Username must be 3-20 characters: letters, numbers or underscore'],
  },
  email: {
    type: String, required: [true, 'Email is required'], unique: true, lowercase: true, trim: true,
    match: [/^\S+@\S+\.\S+$/, 'Enter a valid email address'],
  },
  passwordHash: { type: String, required: true, select: false },
  role: { type: String, enum: ['user', 'moderator', 'admin'], default: 'user' },
  status: { type: String, enum: ['active', 'suspended'], default: 'active' },
  bio: { type: String, default: '', maxlength: 160 },
  interests: { type: [String], default: [] },
  avatarUrl: { type: String, default: '' },
}, { timestamps: true });

// Never leak the hash, even by accident.
userSchema.set('toJSON', { transform: (doc, ret) => { delete ret.passwordHash; delete ret.__v; return ret; } });

module.exports = mongoose.model('User', userSchema);
