import jwt from 'jsonwebtoken';
import { User } from '../models/index.js';

export async function optionalAuth(req, _res, next) {
  const token = req.headers.authorization?.match(/^Bearer\s+(.+)$/i)?.[1];
  if (!token) return next();
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    req.user = await User.findById(payload.sub).select('_id email name role publicMemberId avatar');
  } catch { /* Expired/invalid tokens remain guest requests; protected routes reject separately. */ }
  next();
}
export function requireAuth(req, res, next) {
  if (!req.user) return res.status(401).json({ success: false, error: 'Sign in to save this activity.' });
  next();
}

export async function requireAdmin(req, res, next) {
  const token = req.headers.authorization?.match(/^Bearer\s+(.+)$/i)?.[1];
  if (!token) return res.status(401).json({ success: false, error: 'Admin sign-in required.' });
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(payload.sub).select('_id email name role');
    if (!user || user.role !== 'admin') return res.status(403).json({ success: false, error: 'Administrator access required.' });
    req.user = user;
    next();
  } catch {
    return res.status(401).json({ success: false, error: 'Admin session expired. Please sign in again.' });
  }
}

