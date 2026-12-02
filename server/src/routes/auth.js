import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import db from '../database/db.js';
import { env } from '../config/env.js';
import { requireAuth } from '../middleware/auth.js';

const r = Router();
const limiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 10, standardHeaders: true, legacyHeaders: false,
  message: { error: 'Хэт олон оролдлого хийлээ. 15 минутын дараа дахин оролдоно уу.' } });
const cookieOpts = { httpOnly: true, secure: env.isProd, sameSite: 'lax', maxAge: 7 * 864e5, path: '/' };
const setSession = (res, id) => res.cookie('token', jwt.sign({ sub: id }, env.jwtSecret, { expiresIn: '7d' }), cookieOpts);
const publicUser = (id) => db.prepare('SELECT u.id,u.full_name,u.email,u.phone,r.name AS role FROM users u JOIN roles r ON r.id=u.role_id WHERE u.id=?').get(id);

const registerSchema = z.object({
  full_name: z.string().trim().min(2).max(100),
  email: z.string().trim().toLowerCase().email(),
  phone: z.string().trim().regex(/^\d{8}$/, 'Утасны дугаар 8 оронтой байх ёстой'),
  password: z.string().min(8, 'Нууц үг хамгийн багадаа 8 тэмдэгт').max(128),
});

r.post('/register', limiter, async (req, res) => {
  const p = registerSchema.safeParse(req.body);
  if (!p.success) return res.status(400).json({ error: 'Буруу мэдээлэл', details: p.error.flatten().fieldErrors });
  const { full_name, email, phone, password } = p.data;
  if (db.prepare('SELECT 1 FROM users WHERE email=? OR phone=?').get(email, phone))
    return res.status(409).json({ error: 'Имэйл эсвэл утасны дугаар бүртгэлтэй байна' });
  const roleId = db.prepare("SELECT id FROM roles WHERE name='customer'").get().id;
  const info = db.prepare('INSERT INTO users(role_id,full_name,email,phone,password_hash) VALUES(?,?,?,?,?)')
    .run(roleId, full_name, email, phone, await bcrypt.hash(password, 12));
  setSession(res, info.lastInsertRowid);
  res.status(201).json({ user: publicUser(info.lastInsertRowid) });
});

r.post('/login', limiter, async (req, res) => {
  const p = z.object({ email: z.string().trim().toLowerCase().email(), password: z.string().min(1).max(128) }).safeParse(req.body);
  if (!p.success) return res.status(400).json({ error: 'Имэйл болон нууц үгээ оруулна уу' });
  const u = db.prepare('SELECT id,password_hash,is_active FROM users WHERE email=?').get(p.data.email);
  const ok = u && u.is_active && (await bcrypt.compare(p.data.password, u.password_hash));
  if (!ok) return res.status(401).json({ error: 'Имэйл эсвэл нууц үг буруу байна' });
  setSession(res, u.id);
  res.json({ user: publicUser(u.id) });
});

r.post('/logout', (_req, res) => { res.clearCookie('token', { ...cookieOpts, maxAge: undefined }); res.json({ ok: true }); });
r.get('/me', requireAuth, (req, res) => res.json({ user: publicUser(req.user.id) }));

export default r;
