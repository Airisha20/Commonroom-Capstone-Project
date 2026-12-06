const router = require('express').Router();
const c = require('../controllers/communities');
const { protect, optionalAuth } = require('../middleware/auth');

router.get('/', optionalAuth, c.list);
router.post('/', protect, c.create);
router.get('/:slug', optionalAuth, c.get);
router.put('/:slug', protect, c.update);
router.delete('/:slug', protect, c.remove);
router.post('/:slug/join', protect, c.join);
router.delete('/:slug/join', protect, c.leave);
router.get('/:slug/members', protect, c.members);

module.exports = router;
