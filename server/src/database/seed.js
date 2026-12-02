import bcrypt from 'bcryptjs';
import db from './db.js';

const email = process.env.SEED_ADMIN_EMAIL || 'admin@example.com';
const pw = process.env.SEED_ADMIN_PASSWORD || 'ChangeMe-12345';
const DEMO = 'ДЕМО өгөгдөл — бодит спецификацээр солино уу.';

db.transaction(() => {
  for (const r of ['customer', 'technician', 'admin']) db.prepare('INSERT OR IGNORE INTO roles(name) VALUES(?)').run(r);
  const role = (n) => db.prepare('SELECT id FROM roles WHERE name=?').get(n).id;
  const addUser = db.prepare('INSERT OR IGNORE INTO users(role_id,full_name,email,phone,password_hash) VALUES(?,?,?,?,?)');
  addUser.run(role('admin'), 'Админ (демо)', email, '99000000', bcrypt.hashSync(pw, 12));
  addUser.run(role('technician'), 'Техникч (демо)', 'tech@example.com', '99000001', bcrypt.hashSync(pw, 12));
  const t = db.prepare("SELECT id FROM users WHERE email='tech@example.com'").get();
  db.prepare('INSERT OR IGNORE INTO technicians(user_id,specialty) VALUES(?,?)').run(t.id, 'Суурилуулалт');

  ['Ахуйн ус цэвэршүүлэгч:household', 'Оффисын ус цэвэршүүлэгч:office', 'Байгууллагын ус цэвэршүүлэгч:institutional',
   'Үйлдвэрийн ус цэвэршүүлэгч:industrial', 'Усны шүүлтүүр:filters', 'Сэлбэг хэрэгсэл:spare-parts']
    .forEach((c, i) => { const [n, s] = c.split(':'); db.prepare('INSERT OR IGNORE INTO categories(name,slug,sort_order) VALUES(?,?,?)').run(n, s, i); });

  // Жишээ хугацаа. Бодит хугацааг үйлдвэрлэгчийн заавраар тохируулна.
  const filters = [['sediment', 'Тунадас шүүгч', 3], ['pre_carbon', 'Урьдчилсан нүүрсний шүүгч', 6],
    ['carbon_block', 'Нүүрсний блок шүүгч', 6], ['ro_membrane', 'RO мембран', 24], ['post_carbon', 'Дараах нүүрсний шүүгч', 12]];
  for (const [c, n, m] of filters) db.prepare('INSERT OR IGNORE INTO filter_types(code,name,default_interval_months,stock_qty) VALUES(?,?,?,20)').run(c, n, m);

  const cat = (s) => db.prepare('SELECT id FROM categories WHERE slug=?').get(s).id;
  const products = [
    ['household', 'AquaPure RO-75', 'aquapure-ro-75', 'RO-75', 'AP-RO-75', 890000, 790000, 280, 60, 8, 5, '["Төвийн шугамын ус"]', '["Шинэ"]'],
    ['office', 'AquaPure Office-200', 'aquapure-office-200', 'OF-200', 'AP-OF-200', 2490000, null, 750, 180, 20, 5, '["Төвийн шугамын ус"]', '["Хамгийн их борлуулалттай"]'],
    ['household', 'AquaPure Compact-50', 'aquapure-compact-50', 'CP-50', 'AP-CP-50', 650000, null, 190, 40, 5, 4, '["Төвийн шугамын ус"]', '[]'],
  ];
  for (const [c, name, slug, model, sku, price, disc, cap, flow, tank, stages, src, badges] of products) {
    db.prepare(`INSERT OR IGNORE INTO products(category_id,name,slug,brand,model,sku,description,price,discount_price,capacity_lpd,flow_rate_lph,tank_liters,filter_stages,warranty_months,stock_qty,compatible_sources,badges)
      VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`).run(cat(c), name, slug, 'AquaPure', model, sku, DEMO, price, disc, cap, flow, tank, stages, 12, 10, src, badges);
    const p = db.prepare('SELECT id FROM products WHERE slug=?').get(slug);
    filters.slice(0, stages).forEach(([code, , m], i) => {
      const f = db.prepare('SELECT id FROM filter_types WHERE code=?').get(code);
      db.prepare('INSERT OR IGNORE INTO product_filters(product_id,filter_type_id,stage_no,interval_months) VALUES(?,?,?,?)').run(p.id, f.id, i + 1, m);
    });
  }
})();
console.log(`Seed дууслаа. Админ: ${email}`);
