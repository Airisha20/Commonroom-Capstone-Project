// Resets the database and fills it with demo data.  Run: npm run seed
require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const M = {
  User: require('../models/User'), Post: require('../models/Post'), Comment: require('../models/Comment'), Like: require('../models/Like'),
  Bookmark: require('../models/Bookmark'), Follow: require('../models/Follow'), Community: require('../models/Community'),
  CommunityMember: require('../models/CommunityMember'), Notification: require('../models/Notification'), Report: require('../models/Report'),
};

(async () => {
  await mongoose.connect(process.env.MONGO_URI);
  await Promise.all(Object.values(M).map((m) => m.deleteMany({})));

  const hash = await bcrypt.hash('Demo@1234', 12);
  const mk = (name, username, role, bio, interests) => ({ name, username, email: `${username}@commonroom.dev`, passwordHash: hash, role, bio, interests });
  const [admin, mod, asha, dev, mira, leo] = await M.User.create([
    mk('Admin User', 'admin', 'admin', 'Keeping the lights on.', ['moderation']),
    mk('Maya Moderator', 'maya', 'moderator', 'Reviewing reports with a cup of chai.', ['community', 'books']),
    mk('Asha Verma', 'asha', 'user', 'Frontend dev. Trying to ship one side project a year.', ['react', 'design', 'coffee']),
    mk('Dev Malhotra', 'dev', 'user', 'Backend tinkerer, weekend cyclist.', ['node', 'cycling']),
    mk('Mira Kapoor', 'mira', 'user', 'Photographer. Chasing golden hour.', ['photography', 'travel']),
    mk('Leo Fernandes', 'leo', 'user', 'Reads too many books at once.', ['books', 'chess']),
  ]);

  const [webdev, shutter, bookclub] = await M.Community.create([
    { name: 'Web Dev Corner', slug: 'web-dev-corner', description: 'Questions, wins and rants about building for the web.', rules: '1. Be kind.\n2. Share code, not just screenshots.\n3. No self-promotion spam.', color: '#14746F', owner: asha._id },
    { name: 'Golden Hour', slug: 'golden-hour', description: 'Photography from sunrise to blue hour.', rules: '1. Post your own photos.\n2. Constructive feedback only.', color: '#B4532A', owner: mira._id },
    { name: 'Page Turners', slug: 'page-turners', description: 'What are you reading this week?', rules: '1. Mark spoilers.\n2. Be respectful of other tastes.', color: '#4C5FD5', owner: leo._id },
  ]);
  const join = (c, users, owner) => M.CommunityMember.create(users.map((u) => ({ community: c._id, user: u._id, role: u._id.equals(owner._id) ? 'owner' : 'member' })));
  await join(webdev, [asha, dev, leo, mira], asha);
  await join(shutter, [mira, asha, dev], mira);
  await join(bookclub, [leo, mod, asha], leo);

  const ago = (h) => new Date(Date.now() - h * 3600e3);
  const posts = await M.Post.create([
    { author: asha._id, community: webdev._id, text: 'Finally understood useEffect cleanup functions today. If you fetch inside an effect, abort it on unmount or you will race yourself.', createdAt: ago(2) },
    { author: dev._id, community: webdev._id, text: 'Hot take: add a unique index before you write the duplicate check in code. The database is the only thing that cannot race.', createdAt: ago(5) },
    { author: mira._id, community: shutter._id, text: 'Rain stopped ten minutes before sunset and the whole street turned copper. Worth skipping dinner for.', createdAt: ago(8) },
    { author: leo._id, community: bookclub._id, text: 'Halfway through a 900-page novel and I have started three other books. Send help (or recommendations).', createdAt: ago(12) },
    { author: asha._id, text: 'Shipping small beats planning big. Posted my first full-stack project today.', createdAt: ago(20) },
    { author: dev._id, text: 'Sunday ride: 62 km, one flat tyre, zero regrets.', createdAt: ago(30) },
    { author: mira._id, text: 'Tip for beginners: shoot the same place at three different times of day.', createdAt: ago(40) },
  ]);
  await M.Follow.create([[asha, dev], [asha, mira], [dev, asha], [mira, asha], [leo, asha], [mod, asha]].map(([a, b]) => ({ follower: a._id, following: b._id })));
  await M.Like.create([[dev, 0], [mira, 0], [leo, 0], [asha, 1], [leo, 1], [asha, 2], [dev, 2], [mira, 3]].map(([u, i]) => ({ user: u._id, post: posts[i]._id })));
  await M.Bookmark.create([{ user: asha._id, post: posts[1]._id }, { user: leo._id, post: posts[0]._id }]);
  const c1 = await M.Comment.create({ post: posts[0]._id, author: dev._id, body: 'AbortController is your friend here.' });
  await M.Comment.create({ post: posts[0]._id, author: asha._id, body: 'Yes! Switched to it and the flicker is gone.', parentComment: c1._id });
  await M.Comment.create({ post: posts[2]._id, author: asha._id, body: 'That colour is unreal.' });
  await M.Notification.create([
    { recipient: asha._id, actor: dev._id, type: 'like', post: posts[0]._id },
    { recipient: asha._id, actor: dev._id, type: 'comment', post: posts[0]._id },
    { recipient: asha._id, actor: leo._id, type: 'follow' },
  ]);
  await M.Report.create({ reporter: leo._id, targetType: 'post', targetId: posts[5]._id, reason: 'Seems off-topic and promotional (demo report).' });

  console.log('Seeded. Demo accounts (password for all: Demo@1234):');
  console.log('  admin@commonroom.dev  (admin)\n  maya@commonroom.dev   (moderator)\n  asha@commonroom.dev   (user)\n  dev@commonroom.dev    (user)');
  await mongoose.disconnect();
})().catch((e) => { console.error(e); process.exit(1); });
