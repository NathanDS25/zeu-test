-- Migration: 002_create_order_status_events_table
-- Append-only audit log for order status changes.
-- PlanetScale-compatible: uses order_id index rather than FOREIGN KEY constraint to enable sharding across nodes without global locking.

CREATE TABLE IF NOT EXISTS order_status_events (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  order_id VARCHAR(36) NOT NULL,
  previous_status VARCHAR(32) NULL,
  new_status VARCHAR(32) NOT NULL,
  notes TEXT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_order_id_created_at (order_id, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
