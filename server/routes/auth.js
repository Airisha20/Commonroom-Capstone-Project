const router = require('express').Router();
const rateLimit = require('express-rate-limit');
const c = require('../controllers/auth');
const { protect } = require('../middleware/auth');

// Slow down password guessing.
const limiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 50, message: { message: 'Too many attempts. Try again in a few minutes.' } });

router.post('/register', limiter, c.register);
router.post('/login', limiter, c.login);
router.get('/me', protect, c.me);
router.put('/password', protect, c.changePassword);

module.exports = router;
