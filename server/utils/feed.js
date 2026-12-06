const Like = require('../models/Like');
const Comment = require('../models/Comment');
const Bookmark = require('../models/Bookmark');

exports.AUTHOR = 'name username avatarUrl role';
exports.COMMUNITY = 'name slug color';

// Adds accurate like/comment counts (counted from the DB) and the viewer's liked/bookmarked flags.
exports.decoratePosts = async (posts, viewerId) => {
  const ids = posts.map((p) => p._id);
  const count = (Model) => Model.aggregate([{ $match: { post: { $in: ids } } }, { $group: { _id: '$post', n: { $sum: 1 } } }]);
  const mine = (Model) => (viewerId ? Model.find({ user: viewerId, post: { $in: ids } }).select('post').lean() : []);
  const [likes, comments, myLikes, myMarks] = await Promise.all([count(Like), count(Comment), mine(Like), mine(Bookmark)]);
  const toMap = (rows) => new Map(rows.map((r) => [String(r._id), r.n]));
  const L = toMap(likes), C = toMap(comments);
  const liked = new Set(myLikes.map((x) => String(x.post)));
  const saved = new Set(myMarks.map((x) => String(x.post)));
  return posts.map((p) => {
    const o = p.toObject ? p.toObject() : p;
    const id = String(o._id);
    return { ...o, likeCount: L.get(id) || 0, commentCount: C.get(id) || 0, liked: liked.has(id), bookmarked: saved.has(id) };
  });
};
