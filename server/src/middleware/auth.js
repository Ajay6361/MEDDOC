import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { httpError } from '../utils/httpError.js';

export const AUTH_COOKIE = 'mdtoken';

// Token comes from an httpOnly cookie. A Bearer header is also accepted for API tools.
function readToken(req) {
  if (req.cookies?.[AUTH_COOKIE]) return req.cookies[AUTH_COOKIE];
  const header = req.headers.authorization || '';
  return header.startsWith('Bearer ') ? header.slice(7) : null;
}

export async function requireAuth(req, res, next) {
  try {
    const token = readToken(req);
    if (!token) throw httpError(401, 'Please sign in to continue');
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(payload.sub);
    if (!user || !user.isActive) throw httpError(401, 'Account not available');
    req.user = user;
    next();
  } catch (err) {
    next(err.status ? err : httpError(401, 'Your session has expired. Please sign in again'));
  }
}

// Server-side role enforcement. Client-side route guards are only for user experience.
export function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return next(httpError(403, 'You do not have permission to do that'));
    }
    next();
  };
}
