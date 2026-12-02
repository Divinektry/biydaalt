import { Router } from 'express';
import { z } from 'zod';
import db from '../database/db.js';

const r = Router();
const parse = (row) => row && { ...row, compatible_sources: JSON.parse(row.compatible_sources), specs: JSON.parse(row.specs), badges: JSON.parse(row.badges) };
const querySchema = z.object({
  q: z.string().trim().max(100).optional(), category: z.string().max(60).optional(),
  min: z.coerce.number().int().min(0).optional(), max: z.coerce.number().int().min(0).optional(),
  sort: z.enum(['popular', 'price_asc', 'price_desc', 'new']).default('popular'),
  page: z.coerce.number().int().min(1).default(1), limit: z.coerce.number().int().min(1).max(48).default(12),
});
const ORDER = { popular: 'p.sold_count DESC', price_asc: 'eff_price ASC', price_desc: 'eff_price DESC', new: 'p.created_at DESC' };

r.get('/', (req, res) => {
  const p = querySchema.safeParse(req.query);
  if (!p.success) return res.status(400).json({ error: 'Хайлтын параметр буруу байна' });
  const { q, category, min, max, sort, page, limit } = p.data;
  const w = ['p.is_active=1', 'p.archived_at IS NULL'], a = [];
  if (q) { w.push('(p.name LIKE ? OR p.model LIKE ? OR p.brand LIKE ?)'); a.push(`%${q}%`, `%${q}%`, `%${q}%`); }
  if (category) { w.push('c.slug=?'); a.push(category); }
  if (min != null) { w.push('COALESCE(p.discount_price,p.price)>=?'); a.push(min); }
  if (max != null) { w.push('COALESCE(p.discount_price,p.price)<=?'); a.push(max); }
  const from = `FROM products p JOIN categories c ON c.id=p.category_id WHERE ${w.join(' AND ')}`;
  const total = db.prepare(`SELECT COUNT(*) n ${from}`).get(...a).n;
  const items = db.prepare(`SELECT p.id,p.name,p.slug,p.brand,p.model,p.price,p.discount_price,COALESCE(p.discount_price,p.price) AS eff_price,
      p.capacity_lpd,p.stock_qty-p.reserved_qty AS available,p.badges,c.name AS category,
      (SELECT url FROM product_images WHERE product_id=p.id ORDER BY sort_order LIMIT 1) AS image
      ${from} ORDER BY ${ORDER[sort]} LIMIT ? OFFSET ?`).all(...a, limit, (page - 1) * limit)
    .map((i) => ({ ...i, badges: JSON.parse(i.badges) }));
  res.json({ items, total, page, pages: Math.ceil(total / limit) });
});

r.get('/:slug', (req, res) => {
  const p = db.prepare(`SELECT p.*, p.stock_qty-p.reserved_qty AS available, c.name AS category FROM products p
    JOIN categories c ON c.id=p.category_id WHERE p.slug=? AND p.is_active=1 AND p.archived_at IS NULL`).get(req.params.slug);
  if (!p) return res.status(404).json({ error: 'Бүтээгдэхүүн олдсонгүй' });
  const images = db.prepare('SELECT url,alt FROM product_images WHERE product_id=? ORDER BY sort_order').all(p.id);
  const filters = db.prepare(`SELECT f.name,f.code,pf.stage_no,pf.interval_months FROM product_filters pf
    JOIN filter_types f ON f.id=pf.filter_type_id WHERE pf.product_id=? ORDER BY pf.stage_no`).all(p.id);
  res.json({ ...parse(p), images, filters });
});

export default r;
