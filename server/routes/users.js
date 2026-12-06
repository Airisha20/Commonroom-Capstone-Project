const router = require('express').Router();
const c = require('../controllers/users');
const { protect } = require('../middleware/auth');
const upload = require('../middleware/upload');

router.use(protect);
router.get('/search', c.search);
router.put('/me', ...upload.single('avatar'), c.updateMe);
router.get('/:username', c.getProfile);
router.get('/:username/posts', c.posts);
router.get('/:username/followers', c.followers);
router.get('/:username/following', c.following);
router.post('/:username/follow', c.follow);
router.delete('/:username/follow', c.unfollow);

module.exports = router;
