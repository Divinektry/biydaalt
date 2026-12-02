CREATE TABLE roles(id INTEGER PRIMARY KEY, name TEXT NOT NULL UNIQUE);
CREATE TABLE users(
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  role_id INTEGER NOT NULL REFERENCES roles(id),
  full_name TEXT NOT NULL, email TEXT NOT NULL UNIQUE, phone TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL, is_active INTEGER NOT NULL DEFAULT 1,
  admin_notes TEXT, created_at TEXT NOT NULL DEFAULT (datetime('now')), updated_at TEXT NOT NULL DEFAULT (datetime('now')));
CREATE TABLE customer_addresses(
  id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  label TEXT, city TEXT NOT NULL, district TEXT NOT NULL, khoroo TEXT, address_line TEXT NOT NULL,
  apartment_info TEXT, is_default INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL DEFAULT (datetime('now')));
CREATE TABLE technicians(
  id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL UNIQUE REFERENCES users(id),
  specialty TEXT, is_active INTEGER NOT NULL DEFAULT 1);
CREATE TABLE categories(
  id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, slug TEXT NOT NULL UNIQUE,
  parent_id INTEGER REFERENCES categories(id), sort_order INTEGER NOT NULL DEFAULT 0);
CREATE TABLE products(
  id INTEGER PRIMARY KEY AUTOINCREMENT, category_id INTEGER NOT NULL REFERENCES categories(id),
  name TEXT NOT NULL, slug TEXT NOT NULL UNIQUE, brand TEXT, model TEXT, sku TEXT NOT NULL UNIQUE,
  description TEXT, price INTEGER NOT NULL CHECK(price>=0), discount_price INTEGER CHECK(discount_price>=0),
  capacity_lpd INTEGER, flow_rate_lph INTEGER, tank_liters INTEGER, filter_stages INTEGER,
  dimensions TEXT, install_requirements TEXT, warranty_months INTEGER NOT NULL DEFAULT 12,
  stock_qty INTEGER NOT NULL DEFAULT 0 CHECK(stock_qty>=0), reserved_qty INTEGER NOT NULL DEFAULT 0 CHECK(reserved_qty>=0),
  compatible_sources TEXT NOT NULL DEFAULT '[]', specs TEXT NOT NULL DEFAULT '{}', badges TEXT NOT NULL DEFAULT '[]',
  is_active INTEGER NOT NULL DEFAULT 1, archived_at TEXT, sold_count INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')), updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  CHECK(reserved_qty<=stock_qty));
CREATE TABLE product_images(
  id INTEGER PRIMARY KEY AUTOINCREMENT, product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  url TEXT NOT NULL, alt TEXT, sort_order INTEGER NOT NULL DEFAULT 0);
CREATE TABLE filter_types(
  id INTEGER PRIMARY KEY AUTOINCREMENT, code TEXT NOT NULL UNIQUE, name TEXT NOT NULL,
  default_interval_months INTEGER NOT NULL CHECK(default_interval_months>0), stock_qty INTEGER NOT NULL DEFAULT 0 CHECK(stock_qty>=0));
CREATE TABLE product_filters(
  id INTEGER PRIMARY KEY AUTOINCREMENT, product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  filter_type_id INTEGER NOT NULL REFERENCES filter_types(id), stage_no INTEGER NOT NULL,
  interval_months INTEGER NOT NULL CHECK(interval_months>0), UNIQUE(product_id, filter_type_id));
CREATE TABLE carts(
  id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER REFERENCES users(id), session_id TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')), updated_at TEXT NOT NULL DEFAULT (datetime('now')));
CREATE TABLE cart_items(
  id INTEGER PRIMARY KEY AUTOINCREMENT, cart_id INTEGER NOT NULL REFERENCES carts(id) ON DELETE CASCADE,
  product_id INTEGER NOT NULL REFERENCES products(id), qty INTEGER NOT NULL CHECK(qty>0), UNIQUE(cart_id, product_id));
CREATE TABLE discount_codes(
  id INTEGER PRIMARY KEY AUTOINCREMENT, code TEXT NOT NULL UNIQUE, type TEXT NOT NULL CHECK(type IN('percent','fixed')),
  value INTEGER NOT NULL CHECK(value>0), min_order INTEGER NOT NULL DEFAULT 0, starts_at TEXT, expires_at TEXT,
  usage_limit INTEGER, used_count INTEGER NOT NULL DEFAULT 0, is_active INTEGER NOT NULL DEFAULT 1);
CREATE TABLE orders(
  id INTEGER PRIMARY KEY AUTOINCREMENT, order_no TEXT NOT NULL UNIQUE, user_id INTEGER REFERENCES users(id),
  customer_name TEXT NOT NULL, phone TEXT NOT NULL, email TEXT, city TEXT NOT NULL, district TEXT NOT NULL, khoroo TEXT,
  address_line TEXT NOT NULL, apartment_info TEXT, preferred_install_date TEXT, notes TEXT, internal_notes TEXT,
  status TEXT NOT NULL DEFAULT 'received' CHECK(status IN('received','confirmed','payment_pending','paid','shipping','install_pending','installed','cancelled')),
  payment_method TEXT NOT NULL CHECK(payment_method IN('cod','bank_transfer','qpay','online','demo')),
  subtotal INTEGER NOT NULL, delivery_fee INTEGER NOT NULL DEFAULT 0, install_fee INTEGER NOT NULL DEFAULT 0,
  discount_total INTEGER NOT NULL DEFAULT 0, total INTEGER NOT NULL, discount_code_id INTEGER REFERENCES discount_codes(id),
  technician_id INTEGER REFERENCES technicians(id),
  created_at TEXT NOT NULL DEFAULT (datetime('now')), updated_at TEXT NOT NULL DEFAULT (datetime('now')));
CREATE TABLE order_items(
  id INTEGER PRIMARY KEY AUTOINCREMENT, order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id INTEGER REFERENCES products(id), product_name TEXT NOT NULL, sku TEXT NOT NULL,
  unit_price INTEGER NOT NULL, qty INTEGER NOT NULL CHECK(qty>0), spec_snapshot TEXT NOT NULL DEFAULT '{}');
CREATE TABLE payments(
  id INTEGER PRIMARY KEY AUTOINCREMENT, order_id INTEGER NOT NULL REFERENCES orders(id),
  provider TEXT NOT NULL, provider_ref TEXT UNIQUE, amount INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN('pending','confirmed','failed','refunded')),
  raw_callback TEXT, created_at TEXT NOT NULL DEFAULT (datetime('now')));
CREATE TABLE installed_devices(
  id INTEGER PRIMARY KEY AUTOINCREMENT, device_uid TEXT NOT NULL UNIQUE, serial_number TEXT NOT NULL UNIQUE,
  user_id INTEGER NOT NULL REFERENCES users(id), order_item_id INTEGER REFERENCES order_items(id),
  product_id INTEGER NOT NULL REFERENCES products(id), install_address TEXT NOT NULL,
  purchase_date TEXT, installed_at TEXT NOT NULL, technician_id INTEGER REFERENCES technicians(id),
  status TEXT NOT NULL DEFAULT 'active' CHECK(status IN('active','needs_service','inactive')),
  last_maintenance_at TEXT, next_maintenance_at TEXT, created_at TEXT NOT NULL DEFAULT (datetime('now')));
CREATE TABLE warranties(
  id INTEGER PRIMARY KEY AUTOINCREMENT, device_id INTEGER NOT NULL UNIQUE REFERENCES installed_devices(id) ON DELETE CASCADE,
  starts_at TEXT NOT NULL, expires_at TEXT NOT NULL, terms TEXT);
CREATE TABLE device_filters(
  id INTEGER PRIMARY KEY AUTOINCREMENT, device_id INTEGER NOT NULL REFERENCES installed_devices(id) ON DELETE CASCADE,
  filter_type_id INTEGER NOT NULL REFERENCES filter_types(id), interval_months INTEGER NOT NULL CHECK(interval_months>0),
  last_replaced_at TEXT NOT NULL, next_due_at TEXT NOT NULL, UNIQUE(device_id, filter_type_id));
CREATE TABLE filter_replacements(
  id INTEGER PRIMARY KEY AUTOINCREMENT, device_filter_id INTEGER NOT NULL REFERENCES device_filters(id),
  replaced_at TEXT NOT NULL, technician_id INTEGER REFERENCES technicians(id), filter_model TEXT,
  cost INTEGER NOT NULL DEFAULT 0, notes TEXT, next_due_at TEXT NOT NULL, created_at TEXT NOT NULL DEFAULT (datetime('now')));
CREATE TABLE installation_tasks(
  id INTEGER PRIMARY KEY AUTOINCREMENT, order_id INTEGER NOT NULL REFERENCES orders(id), technician_id INTEGER REFERENCES technicians(id),
  scheduled_at TEXT, status TEXT NOT NULL DEFAULT 'assigned' CHECK(status IN('assigned','in_progress','completed','cancelled')),
  notes TEXT, photos TEXT NOT NULL DEFAULT '[]', completed_at TEXT, created_at TEXT NOT NULL DEFAULT (datetime('now')));
CREATE TABLE maintenance_requests(
  id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL REFERENCES users(id), device_id INTEGER NOT NULL REFERENCES installed_devices(id),
  device_filter_id INTEGER REFERENCES device_filters(id), kind TEXT NOT NULL DEFAULT 'filter_replacement',
  preferred_date TEXT, description TEXT, status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN('pending','approved','rejected','completed')),
  created_at TEXT NOT NULL DEFAULT (datetime('now')));
CREATE TABLE service_appointments(
  id INTEGER PRIMARY KEY AUTOINCREMENT, kind TEXT NOT NULL CHECK(kind IN('installation','filter_replacement','maintenance')),
  device_id INTEGER REFERENCES installed_devices(id), task_id INTEGER REFERENCES installation_tasks(id),
  request_id INTEGER REFERENCES maintenance_requests(id), technician_id INTEGER REFERENCES technicians(id),
  starts_at TEXT NOT NULL, ends_at TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'scheduled' CHECK(status IN('scheduled','done','cancelled')),
  created_at TEXT NOT NULL DEFAULT (datetime('now')));
CREATE TABLE service_history(
  id INTEGER PRIMARY KEY AUTOINCREMENT, device_id INTEGER NOT NULL REFERENCES installed_devices(id), event_type TEXT NOT NULL,
  technician_id INTEGER REFERENCES technicians(id), notes TEXT, cost INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL DEFAULT (datetime('now')));
CREATE TABLE inventory_movements(
  id INTEGER PRIMARY KEY AUTOINCREMENT, product_id INTEGER REFERENCES products(id), filter_type_id INTEGER REFERENCES filter_types(id),
  delta INTEGER NOT NULL, reason TEXT NOT NULL, order_id INTEGER REFERENCES orders(id), created_by INTEGER REFERENCES users(id),
  created_at TEXT NOT NULL DEFAULT (datetime('now')), CHECK(product_id IS NOT NULL OR filter_type_id IS NOT NULL));
CREATE TABLE notifications(
  id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, type TEXT NOT NULL,
  title TEXT NOT NULL, body TEXT NOT NULL, reminder_key TEXT UNIQUE, device_filter_id INTEGER REFERENCES device_filters(id),
  is_read INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL DEFAULT (datetime('now')));
CREATE TABLE notification_delivery_logs(
  id INTEGER PRIMARY KEY AUTOINCREMENT, notification_id INTEGER NOT NULL REFERENCES notifications(id) ON DELETE CASCADE,
  channel TEXT NOT NULL CHECK(channel IN('in_app','email','sms','push')), status TEXT NOT NULL CHECK(status IN('sent','failed','skipped')),
  error TEXT, created_at TEXT NOT NULL DEFAULT (datetime('now')));
CREATE TABLE notification_preferences(
  user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE, in_app INTEGER NOT NULL DEFAULT 1, email INTEGER NOT NULL DEFAULT 1,
  sms INTEGER NOT NULL DEFAULT 0, push INTEGER NOT NULL DEFAULT 0, overdue_every_days INTEGER NOT NULL DEFAULT 7);
CREATE TABLE reviews(
  id INTEGER PRIMARY KEY AUTOINCREMENT, product_id INTEGER NOT NULL REFERENCES products(id), user_id INTEGER NOT NULL REFERENCES users(id),
  rating INTEGER NOT NULL CHECK(rating BETWEEN 1 AND 5), comment TEXT, is_approved INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')), UNIQUE(product_id, user_id));
CREATE TABLE contact_messages(
  id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, phone TEXT, email TEXT, message TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'new', created_at TEXT NOT NULL DEFAULT (datetime('now')));
CREATE TABLE company_settings(key TEXT PRIMARY KEY, value TEXT, updated_at TEXT NOT NULL DEFAULT (datetime('now')));
CREATE TABLE website_content(key TEXT PRIMARY KEY, value TEXT NOT NULL, updated_at TEXT NOT NULL DEFAULT (datetime('now')));
CREATE TABLE audit_logs(
  id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER REFERENCES users(id), action TEXT NOT NULL, entity TEXT, entity_id TEXT,
  ip TEXT, meta TEXT, created_at TEXT NOT NULL DEFAULT (datetime('now')));
CREATE INDEX idx_products_cat ON products(category_id, is_active);
CREATE INDEX idx_orders_user ON orders(user_id, created_at);
CREATE INDEX idx_orders_status ON orders(status);
CREATE INDEX idx_devices_user ON installed_devices(user_id);
CREATE INDEX idx_dfilters_due ON device_filters(next_due_at);
CREATE INDEX idx_notif_user ON notifications(user_id, is_read);
CREATE INDEX idx_appt_time ON service_appointments(technician_id, starts_at);
CREATE INDEX idx_audit_time ON audit_logs(created_at);
