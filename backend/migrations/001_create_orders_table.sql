-- Migration: 001_create_orders_table
-- Note: Compatible with PlanetScale / Vitess sharded clusters.
-- No explicit FOREIGN KEY constraints are defined; indexing is used for high-performance query access.

CREATE TABLE IF NOT EXISTS orders (
  id VARCHAR(36) PRIMARY KEY,
  customer_id VARCHAR(36) NOT NULL,
  rider_id VARCHAR(36) NULL,
  status VARCHAR(32) NOT NULL DEFAULT 'PLACED',
  delivery_address TEXT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_status (status),
  INDEX idx_customer_id (customer_id),
  INDEX idx_rider_id (rider_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
