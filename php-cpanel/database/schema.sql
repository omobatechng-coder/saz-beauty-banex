-- ============================================================================
-- SAZ BEAUTY BANEX — MySQL / MariaDB Production Database Schema
-- Engineered for 10,000+ beauty & cosmetics products (InnoDB, utf8mb4, FULLTEXT)
-- Zero prices • Cosmetics-First Hierarchy • Stock & Market Intelligence
-- Designed by @omobatechng
-- ============================================================================

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

CREATE TABLE IF NOT EXISTS `categories` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `slug` VARCHAR(120) NOT NULL,
  `name` VARCHAR(160) NOT NULL,
  `parent_id` INT UNSIGNED NULL DEFAULT NULL,
  `description` TEXT NOT NULL,
  `image_url` VARCHAR(512) NOT NULL DEFAULT '',
  `sort_order` INT NOT NULL DEFAULT 0,
  `is_featured` TINYINT(1) NOT NULL DEFAULT 0,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_categories_slug` (`slug`),
  KEY `idx_categories_parent` (`parent_id`),
  KEY `idx_categories_sort` (`sort_order`),
  CONSTRAINT `fk_categories_parent` FOREIGN KEY (`parent_id`) REFERENCES `categories` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `brands` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `slug` VARCHAR(120) NOT NULL,
  `name` VARCHAR(160) NOT NULL,
  `logo_url` VARCHAR(512) NOT NULL DEFAULT '',
  `description` TEXT NOT NULL,
  `is_featured` TINYINT(1) NOT NULL DEFAULT 0,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_brands_slug` (`slug`),
  UNIQUE KEY `uq_brands_name` (`name`),
  KEY `idx_brands_featured` (`is_featured`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `suppliers` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(180) NOT NULL,
  `contact_name` VARCHAR(140) NOT NULL DEFAULT '',
  `phone` VARCHAR(60) NOT NULL DEFAULT '',
  `email` VARCHAR(160) NOT NULL DEFAULT '',
  `location` VARCHAR(200) NOT NULL DEFAULT '',
  `notes` TEXT NOT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_suppliers_name` (`name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `products` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `slug` VARCHAR(160) NOT NULL,
  `sku` VARCHAR(80) NOT NULL DEFAULT '',
  `name` VARCHAR(255) NOT NULL,
  `brand_id` INT UNSIGNED NOT NULL,
  `category_id` INT UNSIGNED NOT NULL,
  `subcategory_id` INT UNSIGNED NULL DEFAULT NULL,
  `product_type` VARCHAR(120) NOT NULL DEFAULT '',
  `short_description` TEXT NOT NULL,
  `description` MEDIUMTEXT NOT NULL,
  `size_volume` VARCHAR(80) NOT NULL DEFAULT '',
  `main_image` VARCHAR(600) NOT NULL DEFAULT '',
  `gallery_images` JSON NULL,
  `image_verified` TINYINT(1) NOT NULL DEFAULT 1,
  `info_verified` TINYINT(1) NOT NULL DEFAULT 1,
  `is_visible` TINYINT(1) NOT NULL DEFAULT 1,
  `shades` JSON NULL,
  `ingredients` TEXT NOT NULL,
  `usage_instructions` TEXT NOT NULL,
  `skin_type` VARCHAR(160) NOT NULL DEFAULT '',
  `skin_concern` VARCHAR(200) NOT NULL DEFAULT '',
  `availability_status` VARCHAR(80) NOT NULL DEFAULT 'Confirm Stock via WhatsApp',
  `stock_status` ENUM('confirmed_available','confirmation_required','restocking_needed','discontinued') NOT NULL DEFAULT 'confirmation_required',
  `supplier_id` INT UNSIGNED NULL DEFAULT NULL,
  `supplier_name` VARCHAR(180) NOT NULL DEFAULT '',
  `supplier_contact` VARCHAR(120) NOT NULL DEFAULT '',
  `last_stock_verified_at` VARCHAR(40) NOT NULL DEFAULT '',
  `restock_flag` TINYINT(1) NOT NULL DEFAULT 0,
  `source_name` VARCHAR(180) NOT NULL DEFAULT '',
  `source_url` VARCHAR(600) NOT NULL DEFAULT '',
  `last_info_verified_at` VARCHAR(40) NOT NULL DEFAULT '',
  `search_interest_score` DECIMAL(5,1) NOT NULL DEFAULT 60.0,
  `trend_direction` ENUM('rising','steady','declining','new') NOT NULL DEFAULT 'steady',
  `retail_visibility_score` DECIMAL(5,1) NOT NULL DEFAULT 60.0,
  `view_count` INT UNSIGNED NOT NULL DEFAULT 0,
  `add_to_list_count` INT UNSIGNED NOT NULL DEFAULT 0,
  `enquiry_count` INT UNSIGNED NOT NULL DEFAULT 0,
  `is_featured` TINYINT(1) NOT NULL DEFAULT 0,
  `is_new_arrival` TINYINT(1) NOT NULL DEFAULT 0,
  `search_keywords` TEXT NOT NULL,
  `tags` JSON NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_products_slug` (`slug`),
  KEY `idx_products_sku` (`sku`),
  KEY `idx_products_brand` (`brand_id`),
  KEY `idx_products_cat` (`category_id`),
  KEY `idx_products_subcat` (`subcategory_id`),
  KEY `idx_products_type` (`product_type`),
  KEY `idx_products_stock` (`stock_status`),
  KEY `idx_products_visible_featured` (`is_visible`, `is_featured`),
  KEY `idx_products_new` (`is_new_arrival`),
  KEY `idx_products_verified` (`image_verified`, `info_verified`),
  KEY `idx_products_interest` (`search_interest_score`),
  KEY `idx_products_enquiries` (`enquiry_count`, `add_to_list_count`, `view_count`),
  FULLTEXT KEY `ft_products_search` (`name`, `product_type`, `short_description`, `search_keywords`, `sku`),
  CONSTRAINT `fk_products_brand` FOREIGN KEY (`brand_id`) REFERENCES `brands` (`id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_products_cat` FOREIGN KEY (`category_id`) REFERENCES `categories` (`id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_products_subcat` FOREIGN KEY (`subcategory_id`) REFERENCES `categories` (`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_products_supplier` FOREIGN KEY (`supplier_id`) REFERENCES `suppliers` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `product_images` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `product_id` INT UNSIGNED NOT NULL,
  `image_url` VARCHAR(600) NOT NULL,
  `is_primary` TINYINT(1) NOT NULL DEFAULT 0,
  `sort_order` INT NOT NULL DEFAULT 0,
  PRIMARY KEY (`id`),
  KEY `idx_prod_images_pid` (`product_id`),
  CONSTRAINT `fk_prod_images_product` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `stock_logs` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `product_id` INT UNSIGNED NOT NULL,
  `previous_status` VARCHAR(40) NOT NULL DEFAULT '',
  `new_status` VARCHAR(40) NOT NULL,
  `supplier_name` VARCHAR(180) NOT NULL DEFAULT '',
  `notes` VARCHAR(255) NOT NULL DEFAULT '',
  `changed_by` VARCHAR(80) NOT NULL DEFAULT 'admin',
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_stock_logs_pid` (`product_id`),
  CONSTRAINT `fk_stock_logs_product` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `bundles` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `slug` VARCHAR(140) NOT NULL,
  `name` VARCHAR(200) NOT NULL,
  `tagline` VARCHAR(200) NOT NULL DEFAULT '',
  `description` TEXT NOT NULL,
  `category_tag` VARCHAR(100) NOT NULL DEFAULT '',
  `image_url` VARCHAR(512) NOT NULL DEFAULT '',
  `product_ids` JSON NULL,
  `is_featured` TINYINT(1) NOT NULL DEFAULT 1,
  `sort_order` INT NOT NULL DEFAULT 0,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_bundles_slug` (`slug`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `market_trends` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `keyword` VARCHAR(255) NOT NULL,
  `category_slug` VARCHAR(100) NOT NULL DEFAULT 'skincare',
  `region` VARCHAR(120) NOT NULL DEFAULT 'Nigeria',
  `search_interest` DECIMAL(5,1) NOT NULL DEFAULT 75.0,
  `trend_direction` ENUM('rising','steady','declining','new') NOT NULL DEFAULT 'rising',
  `source` VARCHAR(255) NOT NULL DEFAULT '',
  `notes` TEXT NOT NULL,
  `researched_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_trends_keyword` (`keyword`),
  KEY `idx_trends_interest` (`search_interest`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `discovery_candidates` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(255) NOT NULL,
  `brand_name` VARCHAR(160) NOT NULL,
  `category_slug` VARCHAR(100) NOT NULL DEFAULT 'skincare',
  `subcategory_slug` VARCHAR(100) NOT NULL DEFAULT '',
  `product_type` VARCHAR(120) NOT NULL DEFAULT '',
  `size_volume` VARCHAR(80) NOT NULL DEFAULT '',
  `main_image` VARCHAR(600) NOT NULL DEFAULT '',
  `description` TEXT NOT NULL,
  `ingredients` TEXT NOT NULL,
  `source_name` VARCHAR(180) NOT NULL DEFAULT '',
  `source_url` VARCHAR(600) NOT NULL DEFAULT '',
  `search_interest_score` DECIMAL(5,1) NOT NULL DEFAULT 75.0,
  `trend_direction` ENUM('rising','steady','declining','new') NOT NULL DEFAULT 'rising',
  `retail_visibility_score` DECIMAL(5,1) NOT NULL DEFAULT 70.0,
  `status` ENUM('pending_review','approved','rejected','duplicate') NOT NULL DEFAULT 'pending_review',
  `duplicate_of_product_id` INT UNSIGNED NULL DEFAULT NULL,
  `review_notes` VARCHAR(255) NOT NULL DEFAULT '',
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `reviewed_at` VARCHAR(40) NOT NULL DEFAULT '',
  PRIMARY KEY (`id`),
  KEY `idx_disc_status` (`status`, `search_interest_score`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `search_analytics` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `query_text` VARCHAR(160) NOT NULL,
  `normalized_query` VARCHAR(160) NOT NULL,
  `results_count` INT UNSIGNED NOT NULL DEFAULT 0,
  `category_filter` VARCHAR(100) NOT NULL DEFAULT '',
  `brand_filter` VARCHAR(100) NOT NULL DEFAULT '',
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_search_norm` (`normalized_query`),
  KEY `idx_search_zero` (`results_count`, `created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `product_events` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `event_type` ENUM('view','whatsapp_enquiry','add_to_list','category_view','brand_view') NOT NULL,
  `product_id` INT UNSIGNED NULL DEFAULT NULL,
  `category_slug` VARCHAR(100) NOT NULL DEFAULT '',
  `brand_slug` VARCHAR(100) NOT NULL DEFAULT '',
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_events_type_date` (`event_type`, `created_at`),
  KEY `idx_events_cat` (`category_slug`),
  KEY `idx_events_brand` (`brand_slug`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `consultation_requests` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(140) NOT NULL,
  `phone` VARCHAR(60) NOT NULL,
  `email` VARCHAR(160) NOT NULL DEFAULT '',
  `skin_type` VARCHAR(80) NOT NULL,
  `concerns` JSON NULL,
  `sensitivity` VARCHAR(80) NOT NULL DEFAULT '',
  `current_routine` TEXT NOT NULL,
  `goals` TEXT NOT NULL,
  `status` ENUM('new','reviewed','responded','archived') NOT NULL DEFAULT 'new',
  `admin_notes` TEXT NOT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_consult_status` (`status`, `created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `contact_messages` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(140) NOT NULL,
  `phone` VARCHAR(60) NOT NULL DEFAULT '',
  `email` VARCHAR(160) NOT NULL DEFAULT '',
  `subject` VARCHAR(200) NOT NULL DEFAULT '',
  `message` TEXT NOT NULL,
  `status` ENUM('new','reviewed','responded','archived') NOT NULL DEFAULT 'new',
  `admin_notes` TEXT NOT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_contact_status` (`status`, `created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `admin_users` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `username` VARCHAR(80) NOT NULL,
  `email` VARCHAR(160) NOT NULL DEFAULT '',
  `password_hash` VARCHAR(255) NOT NULL,
  `role` VARCHAR(40) NOT NULL DEFAULT 'superadmin',
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `last_login_at` VARCHAR(40) NOT NULL DEFAULT '',
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_admin_username` (`username`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `admin_login_attempts` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `ip_hash` VARCHAR(64) NOT NULL,
  `username` VARCHAR(80) NOT NULL DEFAULT '',
  `attempted_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_login_attempts` (`ip_hash`, `attempted_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `site_settings` (
  `setting_key` VARCHAR(100) NOT NULL,
  `setting_value` MEDIUMTEXT NOT NULL,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`setting_key`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

SET FOREIGN_KEY_CHECKS = 1;
