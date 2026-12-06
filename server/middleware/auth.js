const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { ApiError, asyncHandler } = require('../utils/http');

async function loadUser(req) {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) return null;
  let payload;
  try {
    payload = jwt.verify(header.slice(7), process.env.JWT_SECRET);
  } catch {
    throw new ApiError(401, 'Session expired. Please log in again.');
  }
  const user = await User.findById(payload.id);
  if (!user) throw new ApiError(401, 'This account no longer exists');
  if (user.status === 'suspended') throw new ApiError(403, 'This account is suspended');
  return user;
}

// Requires a valid JWT; attaches req.user.
exports.protect = asyncHandler(async (req, res, next) => {
  const user = await loadUser(req);
  if (!user) throw new ApiError(401, 'Please log in to continue');
  req.user = user;
  next();
});

// Public routes that personalise output when a user is logged in.
exports.optionalAuth = asyncHandler(async (req, res, next) => {
  req.user = await loadUser(req).catch(() => null);
  next();
});

// Role-based authorization, enforced on the server (not just hidden in the UI).
exports.requireRole = (...roles) => (req, res, next) =>
  roles.includes(req.user.role) ? next() : next(new ApiError(403, 'You do not have permission to do that'));
