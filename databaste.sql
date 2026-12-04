-- =====================================================================
-- FlowPOS — Auto Parts POS database
-- Dialect: MySQL 8.0+ / MariaDB 10.6+  (InnoDB, utf8mb4 for Lao text)
--
-- Mirrors the data the frontend currently keeps in browser storage:
--   products & packages, customers & vehicles, suppliers,
--   purchase orders & goods counting, sales & payments, stock movements.
-- Money is stored in LAK as DECIMAL(15,2) unless a currency column says otherwise.
-- =====================================================================

CREATE DATABASE IF NOT EXISTS flowpos
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE flowpos;

SET FOREIGN_KEY_CHECKS = 0;

-- ---------------------------------------------------------------------
-- 1. USERS (cashiers / staff)
-- ---------------------------------------------------------------------
CREATE TABLE users (
  id            INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  username      VARCHAR(50)  NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  full_name     VARCHAR(100) NOT NULL,
  email         VARCHAR(150) NULL,
  role          ENUM('admin', 'manager', 'cashier') NOT NULL DEFAULT 'cashier',
  is_active     TINYINT(1)   NOT NULL DEFAULT 1,
  created_at    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at    DATETIME     NULL ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 2. PRODUCT CATEGORIES (ໝວດໝູ່)
-- ---------------------------------------------------------------------
CREATE TABLE categories (
  id         INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  code       VARCHAR(50)  NOT NULL UNIQUE,      -- e.g. Filter, Brake
  name_lo    VARCHAR(100) NOT NULL,             -- ກອງ, ລະບົບເບຣກ
  created_at DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 3. PRODUCTS (ສິນຄ້າ) — stocked items and packages share this table
--    Level 1–4 prices are NOT stored: retail price +10/15/20/25%.
-- ---------------------------------------------------------------------
CREATE TABLE products (
  id              INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  sku             VARCHAR(50)  NOT NULL UNIQUE,  -- PD-0001 / PKG-001
  parts_number    VARCHAR(100) NULL,
  barcode         VARCHAR(50)  NULL UNIQUE,      -- EAN-13 or Code 128
  oem             VARCHAR(100) NULL,
  name            VARCHAR(255) NOT NULL,
  type            ENUM('product', 'package') NOT NULL DEFAULT 'product',
  category_id     INT UNSIGNED NULL,
  brand           VARCHAR(100) NULL,             -- ຍີ່ຫໍ້
  compatible_models VARCHAR(255) NULL,           -- ລຸ້ນທີ່ໃຊ້ໄດ້
  grade           VARCHAR(100) NULL,             -- ປະເພດເກຍ (1.5L, 15W-50)
  vehicle_year    VARCHAR(50)  NULL,             -- ລົດປີ (2015-2023)
  vehicle_type    VARCHAR(50)  NULL,             -- ປະເພດລົດ
  unit            VARCHAR(30)  NULL,             -- ຫົວໜ່ວຍ (ອັນ, ກ່ອງ, ຊຸດ)
  image_url       VARCHAR(500) NULL,
  cost            DECIMAL(15,2) NOT NULL DEFAULT 0,   -- ລາຄາຊື້ (LAK)
  price           DECIMAL(15,2) NOT NULL DEFAULT 0,   -- ລາຄາຂາຍຍ່ອຍ
  wholesale_price DECIMAL(15,2) NULL,                 -- ລາຄາຂາຍສົ່ງ
  stock           INT          NOT NULL DEFAULT 0,    -- may go negative (ຕິດລົບ)
  min_stock       INT UNSIGNED NOT NULL DEFAULT 5,    -- ເຕືອນສະຕ໊ອກ
  created_at      DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at      DATETIME     NULL ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_products_category FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE SET NULL,
  INDEX idx_products_name (name),
  INDEX idx_products_parts (parts_number),
  INDEX idx_products_type (type)
) ENGINE=InnoDB;

-- Storage locations (ບ່ອນຈັດເກັບ), several per product
CREATE TABLE product_locations (
  id         INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  product_id INT UNSIGNED NOT NULL,
  location   VARCHAR(50)  NOT NULL,              -- A1-03
  quantity   INT UNSIGNED NOT NULL DEFAULT 0,
  CONSTRAINT fk_locations_product FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
  UNIQUE KEY uq_product_location (product_id, location)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 4. PACKAGES (Package) — extra settings for products.type = 'package'
--    Package price = paid items' price − discount (free items count 0).
-- ---------------------------------------------------------------------
CREATE TABLE packages (
  product_id     INT UNSIGNED PRIMARY KEY,
  package_type   ENUM('buyget', 'combo', 'campaign', 'monthly') NOT NULL, -- ຊື້ແຖມ/ຄອມໂບ/ແຄມເປນ/ລາຍເດືອນ
  discount_type  ENUM('percent', 'amount') NOT NULL DEFAULT 'percent',
  discount_value DECIMAL(15,2) NOT NULL DEFAULT 0,
  start_date     DATE NULL,                     -- campaign only
  end_date       DATE NULL,                     -- campaign only
  uses_per_cycle INT UNSIGNED NULL,             -- monthly: uses per customer per cycle
  cycle_days     INT UNSIGNED NULL,             -- monthly: cycle length in days
  usage_limit    INT UNSIGNED NULL,             -- NULL = unlimited
  is_active      TINYINT(1) NOT NULL DEFAULT 1,
  CONSTRAINT fk_packages_product FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
  CONSTRAINT chk_campaign_dates CHECK (end_date IS NULL OR start_date IS NULL OR end_date >= start_date)
) ENGINE=InnoDB;

CREATE TABLE package_items (
  id         INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  package_id INT UNSIGNED NOT NULL,
  product_id INT UNSIGNED NOT NULL,
  quantity   INT UNSIGNED NOT NULL DEFAULT 1,
  is_free    TINYINT(1)   NOT NULL DEFAULT 0,   -- ແຖມ (buy-get free item)
  CONSTRAINT fk_pkgitems_package FOREIGN KEY (package_id) REFERENCES packages(product_id) ON DELETE CASCADE,
  CONSTRAINT fk_pkgitems_product FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE RESTRICT,
  UNIQUE KEY uq_package_item (package_id, product_id, is_free)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 5. CUSTOMERS (ລູກຄ້າ) — walk-in sales use customer_id = NULL
-- ---------------------------------------------------------------------
CREATE TABLE customers (
  id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  code        VARCHAR(20)  NOT NULL UNIQUE,     -- CUS-ED52DE17
  name        VARCHAR(150) NOT NULL,
  type        ENUM('person', 'company') NOT NULL DEFAULT 'person',   -- ບຸກຄົນ / ນິຕິບຸກຄົນ
  company     VARCHAR(150) NULL,
  gender      ENUM('male', 'female', 'other') NULL,
  phone       VARCHAR(30)  NULL UNIQUE,
  email       VARCHAR(150) NULL,
  province    VARCHAR(100) NULL,                -- ແຂວງ
  district    VARCHAR(100) NULL,                -- ເມືອງ
  village     VARCHAR(100) NULL,                -- ບ້ານ
  price_level ENUM('retail', 'wholesale', 'level1', 'level2', 'level3', 'level4') NOT NULL DEFAULT 'retail',
  photo_url   VARCHAR(500) NULL,
  note        TEXT NULL,
  created_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at  DATETIME NULL ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_customers_name (name)
) ENGINE=InnoDB;

CREATE TABLE customer_vehicles (
  id             INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  customer_id    INT UNSIGNED NOT NULL,
  photo_url      VARCHAR(500) NULL,
  plate_province VARCHAR(100) NULL,             -- ແຂວງທະບຽນ
  plate_no       VARCHAR(30)  NULL,             -- ກກ 1234
  brand          VARCHAR(50)  NULL,
  model          VARCHAR(50)  NULL,
  year           SMALLINT UNSIGNED NULL,
  color          VARCHAR(30)  NULL,
  gear           VARCHAR(30)  NULL,             -- ອໍໂຕ້ / ທຳມະດາ / CVT
  engine_no      VARCHAR(50)  NULL,
  chassis_no     VARCHAR(50)  NULL,
  mileage_km     INT UNSIGNED NULL,
  note           TEXT NULL,
  created_at     DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_vehicles_customer FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE,
  INDEX idx_vehicles_plate (plate_no)
) ENGINE=InnoDB;

CREATE TABLE vehicle_documents (
  id         INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  vehicle_id INT UNSIGNED NOT NULL,
  file_name  VARCHAR(255) NOT NULL,
  file_url   VARCHAR(500) NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_vdocs_vehicle FOREIGN KEY (vehicle_id) REFERENCES customer_vehicles(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 6. SUPPLIERS (ຜູ້ສະໜອງ)
-- ---------------------------------------------------------------------
CREATE TABLE suppliers (
  id         INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  code       VARCHAR(20)  NOT NULL UNIQUE,      -- SP-00001
  name       VARCHAR(150) NOT NULL UNIQUE,
  phone      VARCHAR(30)  NOT NULL UNIQUE,
  email      VARCHAR(150) NULL,
  address    VARCHAR(255) NULL,
  photo_url  VARCHAR(500) NULL,
  note       TEXT NULL,
  is_active  TINYINT(1) NOT NULL DEFAULT 1,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NULL ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 7. PURCHASE ORDERS (ໃບສັ່ງຊື້ / ເພີ່ມສາງ)
--    status: pending = waiting, partial = counted short, received = complete
-- ---------------------------------------------------------------------
CREATE TABLE purchase_orders (
  id            INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  ref           VARCHAR(30) NOT NULL UNIQUE,    -- PO-2026-5E05E2DC
  supplier_id   INT UNSIGNED NULL,
  currency      ENUM('LAK', 'THB', 'USD', 'CNY') NOT NULL DEFAULT 'LAK',
  exchange_rate DECIMAL(15,4) NOT NULL DEFAULT 1, -- LAK per 1 unit of currency
  status        ENUM('pending', 'partial', 'received') NOT NULL DEFAULT 'pending',
  note          TEXT NULL,
  created_by    INT UNSIGNED NULL,
  created_at    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  received_at   DATETIME NULL,
  CONSTRAINT fk_po_supplier FOREIGN KEY (supplier_id) REFERENCES suppliers(id) ON DELETE RESTRICT,
  CONSTRAINT fk_po_user FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL,
  INDEX idx_po_status (status)
) ENGINE=InnoDB;

CREATE TABLE purchase_order_items (
  id           INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  order_id     INT UNSIGNED NOT NULL,
  product_id   INT UNSIGNED NOT NULL,
  quantity     INT UNSIGNED NOT NULL,           -- ordered
  unit_cost    DECIMAL(15,2) NOT NULL,          -- in the order's currency
  received_qty INT UNSIGNED NOT NULL DEFAULT 0, -- counted in so far
  CONSTRAINT fk_poitems_order FOREIGN KEY (order_id) REFERENCES purchase_orders(id) ON DELETE CASCADE,
  CONSTRAINT fk_poitems_product FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE RESTRICT,
  UNIQUE KEY uq_po_product (order_id, product_id)
) ENGINE=InnoDB;

-- One row per delivery counted in (ກວດນັບເຄື່ອງ)
CREATE TABLE goods_receipts (
  id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  order_id    INT UNSIGNED NOT NULL,
  received_by INT UNSIGNED NULL,
  note        TEXT NULL,
  received_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_gr_order FOREIGN KEY (order_id) REFERENCES purchase_orders(id) ON DELETE CASCADE,
  CONSTRAINT fk_gr_user FOREIGN KEY (received_by) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE goods_receipt_lines (
  id              INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  receipt_id      INT UNSIGNED NOT NULL,
  product_id      INT UNSIGNED NOT NULL,
  expected_qty    INT UNSIGNED NOT NULL,        -- still expected before this count
  counted_qty     INT UNSIGNED NOT NULL,
  shortage_reason ENUM('supplier_short', 'damaged', 'wrong_item', 'backorder', 'other') NULL,
  -- ຜູ້ສະໜອງສົ່ງບໍ່ຄົບ / ເຄື່ອງເສຍຫາຍ / ສົ່ງຜິດລາຍການ / ສິນຄ້າໝົດ-ສົ່ງຕາມຫຼັງ / ອື່ນໆ
  CONSTRAINT fk_grl_receipt FOREIGN KEY (receipt_id) REFERENCES goods_receipts(id) ON DELETE CASCADE,
  CONSTRAINT fk_grl_product FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE RESTRICT
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 8. SALES (ບິນຂາຍ) — bill numbers RV-YYMM-NNNN, one sequence per month
-- ---------------------------------------------------------------------
CREATE TABLE sales (
  id              INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  bill_no         VARCHAR(20) NOT NULL UNIQUE,  -- RV-2612-0001
  customer_id     INT UNSIGNED NULL,            -- NULL = ລູກຄ້າທົ່ວໄປ (walk-in)
  cashier_id      INT UNSIGNED NULL,
  price_level     ENUM('retail', 'wholesale', 'level1', 'level2', 'level3', 'level4') NOT NULL DEFAULT 'retail',
  subtotal        DECIMAL(15,2) NOT NULL,
  discount        DECIMAL(15,2) NOT NULL DEFAULT 0,
  vat_rate        DECIMAL(5,2)  NOT NULL DEFAULT 10.00,
  vat             DECIMAL(15,2) NOT NULL DEFAULT 0,
  total           DECIMAL(15,2) NOT NULL,
  payment_type    ENUM('full', 'partial', 'debt') NOT NULL DEFAULT 'full',   -- ຈ່າຍເຕັມ/ແບ່ງຈ່າຍ/ຕິດໜີ້
  payment_method  ENUM('cash', 'transfer', 'mixed') NOT NULL DEFAULT 'cash',
  payment_status  ENUM('paid', 'partial', 'unpaid') NOT NULL DEFAULT 'paid',
  currency        ENUM('LAK', 'THB', 'USD') NOT NULL DEFAULT 'LAK',          -- cash currency
  exchange_rate   DECIMAL(15,4) NOT NULL DEFAULT 1,
  cash_amount     DECIMAL(15,2) NOT NULL DEFAULT 0, -- in `currency`
  cash_lak        DECIMAL(15,2) NOT NULL DEFAULT 0,
  transfer_amount DECIMAL(15,2) NOT NULL DEFAULT 0, -- LAK
  received        DECIMAL(15,2) NOT NULL DEFAULT 0,
  change_amount   DECIMAL(15,2) NOT NULL DEFAULT 0, -- ເງິນທອນ
  balance         DECIMAL(15,2) NOT NULL DEFAULT 0, -- ຍອດຄ້າງ
  due_date        DATE NULL,                        -- ວັນນັດຈ່າຍ (partial/debt)
  proof_file_url  VARCHAR(500) NULL,                -- transfer slip
  created_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_sales_customer FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE RESTRICT,
  CONSTRAINT fk_sales_cashier FOREIGN KEY (cashier_id) REFERENCES users(id) ON DELETE SET NULL,
  CONSTRAINT chk_credit_customer CHECK (payment_type = 'full' OR customer_id IS NOT NULL),
  INDEX idx_sales_created (created_at),
  INDEX idx_sales_status (payment_status)
) ENGINE=InnoDB;

-- Lines keep a snapshot of name/SKU/price so old bills never change
CREATE TABLE sale_items (
  id           INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  sale_id      INT UNSIGNED NOT NULL,
  product_id   INT UNSIGNED NULL,
  sku          VARCHAR(50)  NOT NULL,
  name         VARCHAR(255) NOT NULL,
  is_package   TINYINT(1)   NOT NULL DEFAULT 0,
  quantity     INT UNSIGNED NOT NULL,
  unit_price   DECIMAL(15,2) NOT NULL,
  line_total   DECIMAL(15,2) NOT NULL,
  CONSTRAINT fk_saleitems_sale FOREIGN KEY (sale_id) REFERENCES sales(id) ON DELETE CASCADE,
  CONSTRAINT fk_saleitems_product FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE SET NULL
) ENGINE=InnoDB;

-- Payments: the first payment at checkout + later debt collection (ຮັບຊຳລະ)
CREATE TABLE sale_payments (
  id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  sale_id     INT UNSIGNED NOT NULL,
  amount      DECIMAL(15,2) NOT NULL,
  method      ENUM('cash', 'transfer', 'mixed') NOT NULL DEFAULT 'cash',
  note        VARCHAR(255) NULL,
  received_by INT UNSIGNED NULL,
  paid_at     DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_payments_sale FOREIGN KEY (sale_id) REFERENCES sales(id) ON DELETE CASCADE,
  CONSTRAINT fk_payments_user FOREIGN KEY (received_by) REFERENCES users(id) ON DELETE SET NULL,
  CONSTRAINT chk_payment_positive CHECK (amount > 0)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 9. STOCK MOVEMENTS (ປະຫວັດເຄື່ອນໄຫວ) — every stock change
--    type: in = stock-in (PO-…), sale = sale (RV-…), count = stock count (SC-…)
-- ---------------------------------------------------------------------
CREATE TABLE stock_movements (
  id          BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  ref         VARCHAR(30)  NOT NULL,
  product_id  INT UNSIGNED NOT NULL,
  type        ENUM('in', 'sale', 'count') NOT NULL,
  quantity    INT NOT NULL,                     -- signed change (+in, −sale)
  before_qty  INT NOT NULL,
  after_qty   INT NOT NULL,
  unit_price  DECIMAL(15,2) NOT NULL DEFAULT 0,
  currency    ENUM('LAK', 'THB', 'USD', 'CNY') NOT NULL DEFAULT 'LAK',
  supplier_id INT UNSIGNED NULL,
  customer_id INT UNSIGNED NULL,                -- monthly package limits per customer
  reason      VARCHAR(100) NULL,                -- stock count: ເສຍຫາຍ / ແຕກຫັກ …
  note        VARCHAR(255) NULL,
  created_by  INT UNSIGNED NULL,
  created_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_moves_product FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
  CONSTRAINT fk_moves_supplier FOREIGN KEY (supplier_id) REFERENCES suppliers(id) ON DELETE SET NULL,
  CONSTRAINT fk_moves_customer FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE SET NULL,
  CONSTRAINT fk_moves_user FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL,
  INDEX idx_moves_product_date (product_id, created_at),
  INDEX idx_moves_ref (ref),
  INDEX idx_moves_type (type)
) ENGINE=InnoDB;

SET FOREIGN_KEY_CHECKS = 1;

-- =====================================================================
-- VIEWS
-- =====================================================================

-- Products needing restock (ສິນຄ້າຕ້ອງເຕີມ) with a suggested order quantity
CREATE OR REPLACE VIEW v_restock AS
SELECT
  p.id, p.sku, p.name, p.unit, p.stock, p.min_stock, p.cost,
  CASE WHEN p.stock < 0 THEN 'negative' ELSE 'low' END AS level,
  GREATEST(1, p.min_stock * 2 - p.stock, p.min_stock - p.stock) AS suggested_qty
FROM products p
WHERE p.type = 'product'
  AND (p.stock <= 0 OR p.stock <= p.min_stock);

-- Customer totals: spent and still owed (ຍອດຄ້າງຊຳລະ)
CREATE OR REPLACE VIEW v_customer_balance AS
SELECT
  c.id, c.code, c.name, c.phone,
  COUNT(s.id)                 AS bills,
  COALESCE(SUM(s.total), 0)   AS total_spent,
  COALESCE(SUM(s.balance), 0) AS total_owed
FROM customers c
LEFT JOIN sales s ON s.customer_id = c.id
GROUP BY c.id, c.code, c.name, c.phone;

-- Purchase order totals in LAK
CREATE OR REPLACE VIEW v_purchase_order_totals AS
SELECT
  o.id, o.ref, o.supplier_id, o.status, o.currency, o.exchange_rate, o.created_at,
  SUM(i.quantity * i.unit_cost)                   AS total_in_currency,
  SUM(i.quantity * i.unit_cost) * o.exchange_rate AS total_lak,
  SUM(GREATEST(0, i.quantity - i.received_qty))   AS missing_qty
FROM purchase_orders o
JOIN purchase_order_items i ON i.order_id = o.id
GROUP BY o.id, o.ref, o.supplier_id, o.status, o.currency, o.exchange_rate, o.created_at;

-- Package price: paid items' retail price minus the discount
CREATE OR REPLACE VIEW v_package_prices AS
SELECT
  pk.product_id AS package_id,
  SUM(c.price * pi.quantity) AS normal_price,
  GREATEST(0,
    SUM(CASE WHEN pi.is_free = 0 THEN c.price * pi.quantity ELSE 0 END)
    - CASE
        WHEN pk.discount_type = 'amount' THEN pk.discount_value
        ELSE ROUND(SUM(CASE WHEN pi.is_free = 0 THEN c.price * pi.quantity ELSE 0 END)
                   * LEAST(pk.discount_value, 100) / 100)
      END
  ) AS package_price
FROM packages pk
JOIN package_items pi ON pi.package_id = pk.product_id
JOIN products c ON c.id = pi.product_id
GROUP BY pk.product_id, pk.discount_type, pk.discount_value;

-- =====================================================================
-- STARTING DATA
-- =====================================================================

-- Default admin (password: change-me — replace the hash before going live)
INSERT INTO users (username, password_hash, full_name, role) VALUES
  ('admin', '$2y$10$REPLACE_WITH_A_REAL_BCRYPT_HASH_BEFORE_USE_000000000000', 'Administrator', 'admin'),
  ('sing',  '$2y$10$REPLACE_WITH_A_REAL_BCRYPT_HASH_BEFORE_USE_000000000000', 'Sing', 'cashier');

INSERT INTO categories (code, name_lo) VALUES
  ('Filter',     'ກອງ'),
  ('Brake',      'ລະບົບເບຣກ'),
  ('Engine',     'ເຄື່ອງຈັກ'),
  ('Oil',        'ນ້ຳມັນເຄື່ອງ'),
  ('Electrical', 'ລະບົບໄຟ'),
  ('Package',    'ຊຸດສິນຄ້າ');
