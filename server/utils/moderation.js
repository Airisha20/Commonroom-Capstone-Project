const BLOCKED = (process.env.BLOCKED_WORDS || 'spamword,scamlink,freemoney,buyfollowers')
  .split(',').map((w) => w.trim().toLowerCase()).filter(Boolean);

// Basic blocked-word and spam checks. Returns an error message, or null if the text is fine.
exports.checkContent = (text = '') => {
  const t = text.toLowerCase();
  if (BLOCKED.some((w) => t.includes(w))) return 'This contains a blocked word. Edit it and try again.';
  if ((t.match(/https?:\/\//g) || []).length > 3) return 'Too many links. Keep it to 3 or fewer.';
  if (/(.)\1{14,}/.test(t)) return 'This looks like spam (a character repeats too many times).';
  return null;
};
