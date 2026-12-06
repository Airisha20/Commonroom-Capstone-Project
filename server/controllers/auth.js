const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { ApiError, asyncHandler } = require('../utils/http');

const sign = (user) => jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '7d' });
const validPassword = (p) => typeof p === 'string' && p.length >= 8 && /[A-Za-z]/.test(p) && /\d/.test(p);
const PASSWORD_RULE = 'Password needs at least 8 characters, with a letter and a number';

// POST /api/auth/register
exports.register = asyncHandler(async (req, res) => {
  const { name, username, email, password } = req.body;
  if (!validPassword(password)) throw new ApiError(400, PASSWORD_RULE);
  const passwordHash = await bcrypt.hash(password, 12);
  // Mongoose validators + unique indexes handle empty / invalid / duplicate input.
  const user = await User.create({ name, username, email, passwordHash });
  res.status(201).json({ token: sign(user), user });
});

// POST /api/auth/login  (email or username)
exports.login = asyncHandler(async (req, res) => {
  const { identifier, password } = req.body;
  if (!identifier || !password) throw new ApiError(400, 'Enter your email or username and your password');
  const id = String(identifier).toLowerCase().trim();
  const user = await User.findOne({ $or: [{ email: id }, { username: id }] }).select('+passwordHash');
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) throw new ApiError(401, 'Incorrect email/username or password');
  if (user.status === 'suspended') throw new ApiError(403, 'This account is suspended');
  res.json({ token: sign(user), user });
});

// GET /api/auth/me
exports.me = (req, res) => res.json({ user: req.user });

// PUT /api/auth/password
exports.changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  if (!validPassword(newPassword)) throw new ApiError(400, PASSWORD_RULE);
  const user = await User.findById(req.user._id).select('+passwordHash');
  if (!(await bcrypt.compare(currentPassword || '', user.passwordHash))) throw new ApiError(400, 'Current password is incorrect');
  user.passwordHash = await bcrypt.hash(newPassword, 12);
  await user.save();
  res.json({ message: 'Password updated' });
});
