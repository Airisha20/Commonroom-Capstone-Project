const Post = require('../models/Post');
const Comment = require('../models/Comment');
const Like = require('../models/Like');
const Bookmark = require('../models/Bookmark');
const Follow = require('../models/Follow');
const Community = require('../models/Community');
const CommunityMember = require('../models/CommunityMember');
const { ApiError, asyncHandler, paginate, pageResult, escapeRegex } = require('../utils/http');
const { decoratePosts, AUTHOR, COMMUNITY } = require('../utils/feed');
const { checkContent } = require('../utils/moderation');
const { notify } = require('../utils/notify');
const { removeUpload } = require('../utils/files');
const { removePost } = require('../utils/cleanup');

const populated = (q) => q.populate('author', AUTHOR).populate('community', COMMUNITY);
const isStaff = (u) => u.role === 'moderator' || u.role === 'admin';
const dropUpload = (file) => file && removeUpload('/uploads/' + file.filename);

async function getPost(id) {
  const post = await Post.findById(id);
  if (!post) throw new ApiError(404, 'Post not found');
  return post;
}

// GET /api/posts?scope=following|latest&community=slug&q=text&page=
exports.list = asyncHandler(async (req, res) => {
  const pg = paginate(req.query);
  const { scope, community, q } = req.query;
  const filter = {};
  if (scope === 'following') {
    const rows = await Follow.find({ follower: req.user._id }).select('following').lean();
    filter.author = { $in: [req.user._id, ...rows.map((r) => r.following)] };
  }
  if (community) {
    const c = await Community.findOne({ slug: community });
    if (!c) throw new ApiError(404, 'Room not found');
    filter.community = c._id;
  }
  if (q && String(q).trim()) filter.text = { $regex: escapeRegex(String(q).trim()), $options: 'i' };
  const [posts, total] = await Promise.all([
    populated(Post.find(filter).sort({ createdAt: -1 }).skip(pg.skip).limit(pg.limit)),
    Post.countDocuments(filter),
  ]);
  res.json(pageResult(await decoratePosts(posts, req.user._id), total, pg));
});

// GET /api/posts/saved
exports.saved = asyncHandler(async (req, res) => {
  const pg = paginate(req.query);
  const [rows, total] = await Promise.all([
    Bookmark.find({ user: req.user._id }).sort({ createdAt: -1 }).skip(pg.skip).limit(pg.limit),
    Bookmark.countDocuments({ user: req.user._id }),
  ]);
  const posts = await populated(Post.find({ _id: { $in: rows.map((r) => r.post) } }));
  const order = new Map(rows.map((r, i) => [String(r.post), i]));
  posts.sort((a, b) => order.get(String(a._id)) - order.get(String(b._id)));
  res.json(pageResult(await decoratePosts(posts, req.user._id), total, pg));
});

// POST /api/posts  (multipart: text, communityId, image)
exports.create = asyncHandler(async (req, res) => {
  try {
    const text = (req.body.text || '').trim();
    if (!text && !req.file) throw new ApiError(400, 'Write something or add an image');
    const bad = checkContent(text);
    if (bad) throw new ApiError(400, bad);
    let community = null;
    if (req.body.communityId) {
      community = await Community.findById(req.body.communityId);
      if (!community) throw new ApiError(404, 'Room not found');
      const member = await CommunityMember.exists({ community: community._id, user: req.user._id });
      if (!member) throw new ApiError(403, 'Join this room before posting in it');
    }
    const post = await Post.create({ author: req.user._id, text, community: community?._id || null, mediaUrl: req.file ? '/uploads/' + req.file.filename : '' });
    if (community) {
      const members = await CommunityMember.find({ community: community._id, user: { $ne: req.user._id } }).limit(200).select('user');
      await Promise.all(members.map((m) => notify({ recipient: m.user, actor: req.user._id, type: 'community_post', post: post._id, community: community._id })));
    }
    const full = await populated(Post.findById(post._id));
    res.status(201).json({ post: (await decoratePosts([full], req.user._id))[0] });
  } catch (e) { dropUpload(req.file); throw e; }
});

// GET /api/posts/:id
exports.get = asyncHandler(async (req, res) => {
  const post = await populated(Post.findById(req.params.id));
  if (!post) throw new ApiError(404, 'Post not found');
  res.json({ post: (await decoratePosts([post], req.user._id))[0] });
});

// PUT /api/posts/:id  (owner only)
exports.update = asyncHandler(async (req, res) => {
  try {
    const post = await getPost(req.params.id);
    if (String(post.author) !== String(req.user._id)) throw new ApiError(403, 'You can only edit your own posts');
    const text = req.body.text !== undefined ? String(req.body.text).trim() : post.text;
    const bad = checkContent(text);
    if (bad) throw new ApiError(400, bad);
    const old = post.mediaUrl;
    if (req.file) post.mediaUrl = '/uploads/' + req.file.filename;
    else if (req.body.removeImage === 'true') post.mediaUrl = '';
    if (!text && !post.mediaUrl) throw new ApiError(400, 'A post needs text or an image');
    post.text = text;
    post.edited = true;
    await post.save();
    if (old && old !== post.mediaUrl) removeUpload(old);
    const full = await populated(Post.findById(post._id));
    res.json({ post: (await decoratePosts([full], req.user._id))[0] });
  } catch (e) { dropUpload(req.file); throw e; }
});

// DELETE /api/posts/:id  (owner, moderator or admin)
exports.remove = asyncHandler(async (req, res) => {
  const post = await getPost(req.params.id);
  if (String(post.author) !== String(req.user._id) && !isStaff(req.user)) throw new ApiError(403, 'You can only delete your own posts');
  await removePost(post);
  res.json({ message: 'Post deleted' });
});

// POST/DELETE /api/posts/:id/like
exports.like = asyncHandler(async (req, res) => {
  const post = await getPost(req.params.id);
  const r = await Like.updateOne({ user: req.user._id, post: post._id }, { $setOnInsert: { user: req.user._id, post: post._id } }, { upsert: true });
  if (r.upsertedCount) await notify({ recipient: post.author, actor: req.user._id, type: 'like', post: post._id });
  res.json({ liked: true, likeCount: await Like.countDocuments({ post: post._id }) });
});
exports.unlike = asyncHandler(async (req, res) => {
  const post = await getPost(req.params.id);
  await Like.deleteOne({ user: req.user._id, post: post._id });
  res.json({ liked: false, likeCount: await Like.countDocuments({ post: post._id }) });
});

// POST/DELETE /api/posts/:id/bookmark
exports.bookmark = asyncHandler(async (req, res) => {
  const post = await getPost(req.params.id);
  await Bookmark.updateOne({ user: req.user._id, post: post._id }, { $setOnInsert: { user: req.user._id, post: post._id } }, { upsert: true });
  res.json({ bookmarked: true });
});
exports.unbookmark = asyncHandler(async (req, res) => {
  const post = await getPost(req.params.id);
  await Bookmark.deleteOne({ user: req.user._id, post: post._id });
  res.json({ bookmarked: false });
});

// GET/POST /api/posts/:id/comments
exports.comments = asyncHandler(async (req, res) => {
  const post = await getPost(req.params.id);
  const items = await Comment.find({ post: post._id }).sort({ createdAt: 1 }).limit(300).populate('author', AUTHOR);
  res.json({ items });
});
exports.addComment = asyncHandler(async (req, res) => {
  const post = await getPost(req.params.id);
  const body = (req.body.body || '').trim();
  if (!body) throw new ApiError(400, 'Comment cannot be empty');
  const bad = checkContent(body);
  if (bad) throw new ApiError(400, bad);
  let parent = null;
  if (req.body.parentComment) {
    parent = await Comment.findOne({ _id: req.body.parentComment, post: post._id });
    if (!parent) throw new ApiError(404, 'The comment you are replying to no longer exists');
  }
  const comment = await Comment.create({ post: post._id, author: req.user._id, body, parentComment: parent?._id || null });
  await notify({ recipient: post.author, actor: req.user._id, type: 'comment', post: post._id });
  if (parent && String(parent.author) !== String(post.author)) await notify({ recipient: parent.author, actor: req.user._id, type: 'comment', post: post._id });
  res.status(201).json({ comment: await comment.populate('author', AUTHOR) });
});
