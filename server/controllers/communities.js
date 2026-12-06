const Community = require('../models/Community');
const CommunityMember = require('../models/CommunityMember');
const Post = require('../models/Post');
const { ApiError, asyncHandler, paginate, pageResult, escapeRegex } = require('../utils/http');
const { checkContent } = require('../utils/moderation');
const { removePost } = require('../utils/cleanup');

const COLORS = ['#14746F', '#B4532A', '#4C5FD5', '#8A3FA0', '#2E7D32', '#C2185B', '#00838F', '#6D4C41'];
const slugify = (s) => s.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

async function withMembership(communities, viewerId) {
  const ids = communities.map((c) => c._id);
  const counts = await CommunityMember.aggregate([{ $match: { community: { $in: ids } } }, { $group: { _id: '$community', n: { $sum: 1 } } }]);
  const mine = viewerId ? await CommunityMember.find({ user: viewerId, community: { $in: ids } }).select('community role').lean() : [];
  const cMap = new Map(counts.map((c) => [String(c._id), c.n]));
  const mMap = new Map(mine.map((m) => [String(m.community), m.role]));
  return communities.map((c) => ({ ...c.toObject(), memberCount: cMap.get(String(c._id)) || 0, isMember: mMap.has(String(c._id)), myRole: mMap.get(String(c._id)) || null }));
}
async function bySlug(slug) {
  const c = await Community.findOne({ slug }).populate('owner', 'name username avatarUrl');
  if (!c) throw new ApiError(404, 'Room not found');
  return c;
}

// GET /api/communities?q=&mine=1  (public; personalised when logged in)
exports.list = asyncHandler(async (req, res) => {
  const pg = paginate(req.query, 12);
  const filter = {};
  if (req.query.q) filter.$or = [{ name: new RegExp(escapeRegex(String(req.query.q)), 'i') }, { description: new RegExp(escapeRegex(String(req.query.q)), 'i') }];
  if (req.query.mine === '1' && req.user) {
    const rows = await CommunityMember.find({ user: req.user._id }).select('community');
    filter._id = { $in: rows.map((r) => r.community) };
  }
  const [items, total] = await Promise.all([Community.find(filter).sort({ createdAt: -1 }).skip(pg.skip).limit(pg.limit), Community.countDocuments(filter)]);
  res.json(pageResult(await withMembership(items, req.user?._id), total, pg));
});

// POST /api/communities
exports.create = asyncHandler(async (req, res) => {
  const { name = '', description = '', rules = '' } = req.body;
  const bad = checkContent(`${name} ${description} ${rules}`);
  if (bad) throw new ApiError(400, bad);
  const slug = slugify(name);
  if (!slug) throw new ApiError(400, 'Room name needs letters or numbers');
  const community = await Community.create({ name, slug, description, rules, owner: req.user._id, color: COLORS[slug.length % COLORS.length] });
  await CommunityMember.create({ community: community._id, user: req.user._id, role: 'owner' });
  res.status(201).json({ community: (await withMembership([community], req.user._id))[0] });
});

// GET /api/communities/:slug
exports.get = asyncHandler(async (req, res) => {
  const c = await bySlug(req.params.slug);
  res.json({ community: (await withMembership([c], req.user?._id))[0] });
});

// PUT /api/communities/:slug  (owner)
exports.update = asyncHandler(async (req, res) => {
  const c = await bySlug(req.params.slug);
  if (String(c.owner._id) !== String(req.user._id)) throw new ApiError(403, 'Only the room owner can edit it');
  const { description, rules } = req.body;
  const bad = checkContent(`${description || ''} ${rules || ''}`);
  if (bad) throw new ApiError(400, bad);
  if (description !== undefined) c.description = description;
  if (rules !== undefined) c.rules = rules;
  await c.save();
  res.json({ community: (await withMembership([c], req.user._id))[0] });
});

// DELETE /api/communities/:slug  (owner or admin)
exports.remove = asyncHandler(async (req, res) => {
  const c = await bySlug(req.params.slug);
  if (String(c.owner._id) !== String(req.user._id) && req.user.role !== 'admin') throw new ApiError(403, 'Only the room owner can delete it');
  const posts = await Post.find({ community: c._id });
  for (const p of posts) await removePost(p);
  await CommunityMember.deleteMany({ community: c._id });
  await c.deleteOne();
  res.json({ message: 'Room deleted' });
});

// POST/DELETE /api/communities/:slug/join
exports.join = asyncHandler(async (req, res) => {
  const c = await bySlug(req.params.slug);
  await CommunityMember.updateOne({ community: c._id, user: req.user._id }, { $setOnInsert: { community: c._id, user: req.user._id, role: 'member' } }, { upsert: true });
  res.json({ isMember: true, memberCount: await CommunityMember.countDocuments({ community: c._id }) });
});
exports.leave = asyncHandler(async (req, res) => {
  const c = await bySlug(req.params.slug);
  if (String(c.owner._id) === String(req.user._id)) throw new ApiError(400, 'Owners cannot leave their own room. Delete it instead.');
  await CommunityMember.deleteOne({ community: c._id, user: req.user._id });
  res.json({ isMember: false, memberCount: await CommunityMember.countDocuments({ community: c._id }) });
});

// GET /api/communities/:slug/members
exports.members = asyncHandler(async (req, res) => {
  const c = await bySlug(req.params.slug);
  const pg = paginate(req.query, 20);
  const [rows, total] = await Promise.all([
    CommunityMember.find({ community: c._id }).sort({ createdAt: 1 }).skip(pg.skip).limit(pg.limit).populate('user', 'name username avatarUrl bio'),
    CommunityMember.countDocuments({ community: c._id }),
  ]);
  res.json(pageResult(rows.filter((r) => r.user).map((r) => ({ ...r.user.toObject(), roleInRoom: r.role })), total, pg));
});
