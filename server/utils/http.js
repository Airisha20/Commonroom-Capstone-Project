class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}
// Forwards rejected promises from async route handlers to the error middleware.
const asyncHandler = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

// ?page=2&limit=10 -> { page, limit, skip }
const paginate = (query, defLimit = 10) => {
  const page = Math.max(parseInt(query.page) || 1, 1);
  const limit = Math.min(Math.max(parseInt(query.limit) || defLimit, 1), 50);
  return { page, limit, skip: (page - 1) * limit };
};
const pageResult = (items, total, { page, limit }) => ({
  items, total, page, pages: Math.max(Math.ceil(total / limit), 1),
});
const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

module.exports = { ApiError, asyncHandler, paginate, pageResult, escapeRegex };
