// Per-instance rate limit (on serverless this slows abuse but is not a hard guarantee)
module.exports = (max, minutes) => {
  const hits = new Map();
  return (req, res, next) => {
    const now = Date.now();
    const key = String(req.headers['x-forwarded-for'] || req.ip).split(',')[0];
    const recent = (hits.get(key) || []).filter((t) => now - t < minutes * 60000);
    if (recent.length >= max) return res.status(429).json({ message: 'Too many attempts. Please try again later.' });
    hits.set(key, [...recent, now]);
    next();
  };
};