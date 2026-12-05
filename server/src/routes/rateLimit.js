// Small in-memory limiter for sign-in and registration. Replace with a shared store (e.g. Redis) when running several instances.
export default function rateLimit({ windowMs, max, message }) {
  const hits = new Map();
  return (req, res, next) => {
    const key = req.ip;
    const now = Date.now();
    const entry = hits.get(key) && hits.get(key).resetAt > now ? hits.get(key) : { count: 0, resetAt: now + windowMs };
    entry.count += 1;
    hits.set(key, entry);
    if (entry.count > max) return res.status(429).json({ message });
    next();
  };
}
