const Notification = require('../models/Notification');

// Creates a notification. Never notifies you about your own actions, and
// like/follow notifications are not duplicated if the same one already exists.
exports.notify = async ({ recipient, actor, type, post = null, community = null }) => {
  if (String(recipient) === String(actor)) return;
  if (type === 'like' || type === 'follow') {
    const exists = await Notification.exists({ recipient, actor, type, post });
    if (exists) return;
  }
  await Notification.create({ recipient, actor, type, post, community });
};
