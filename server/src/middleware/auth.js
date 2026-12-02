import jwt from 'jsonwebtoken';
import db from '../database/db.js';
import { env } from '../config/env.js';

const q = db.prepare('SELECT u.id, u.is_active, r.name AS role FROM users u JOIN roles r ON r.id=u.role_id WHERE u.id=?');

export function requireAuth(req, res, next) {
  const token = req.cookies?.token;
  if (!token) return res.status(401).json({ error: 'Нэвтрэх шаардлагатай' });
  try {
    const d = jwt.verify(token, env.jwtSecret);
    const u = q.get(d.sub); // эрхийг үргэлж өгөгдлийн сангаас шалгана
    if (!u || !u.is_active) return res.status(401).json({ error: 'Хэрэглэгч идэвхгүй байна' });
    req.user = { id: u.id, role: u.role };
    next();
  } catch {
    res.status(401).json({ error: 'Сешн дууссан. Дахин нэвтэрнэ үү' });
  }
}

export const requireRole = (...roles) => (req, res, next) =>
  roles.includes(req.user?.role) ? next() : res.status(403).json({ error: 'Эрх хүрэхгүй байна' });
