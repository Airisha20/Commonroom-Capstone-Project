const router = require('express').Router();
const c = require('../controllers/posts');
const { protect } = require('../middleware/auth');
const upload = require('../middleware/upload');

router.use(protect);
router.get('/', c.list);
router.get('/saved', c.saved); // must stay above /:id
router.post('/', ...upload.single('image'), c.create);
router.get('/:id', c.get);
router.put('/:id', ...upload.single('image'), c.update);
router.delete('/:id', c.remove);
router.post('/:id/like', c.like);
router.delete('/:id/like', c.unlike);
router.post('/:id/bookmark', c.bookmark);
router.delete('/:id/bookmark', c.unbookmark);
router.get('/:id/comments', c.comments);
router.post('/:id/comments', c.addComment);

module.exports = router;
