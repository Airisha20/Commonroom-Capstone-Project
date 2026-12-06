const fs = require('fs');
const path = require('path');

// mediaUrl looks like /uploads/abc.jpg -> remove the file from disk, ignoring errors.
exports.removeUpload = (url) => {
  if (!url || !url.startsWith('/uploads/')) return;
  fs.unlink(path.join(__dirname, '..', 'uploads', path.basename(url)), () => {});
};
