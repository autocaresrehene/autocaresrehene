-- AUTOCARES REHENE Production MySQL Schema & Initial Seed
-- Engine: InnoDB | Charset: utf8mb4_unicode_ci

CREATE TABLE IF NOT EXISTS `users` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `uid` VARCHAR(255) DEFAULT NULL,
  `email` VARCHAR(255) NOT NULL,
  `name` VARCHAR(255) DEFAULT NULL,
  `password_hash` TEXT DEFAULT NULL,
  `role` VARCHAR(50) NOT NULL DEFAULT 'owner',
  `must_change_password` BOOLEAN NOT NULL DEFAULT FALSE,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `users_email_unique` (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `customers` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `full_name` VARCHAR(255) NOT NULL,
  `email` VARCHAR(255) NOT NULL,
  `phone` VARCHAR(50) NOT NULL,
  `company_name` VARCHAR(255) DEFAULT NULL,
  `preferred_language` VARCHAR(10) NOT NULL DEFAULT 'es',
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `customers_email_unique` (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `vehicles` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(255) NOT NULL,
  `category` VARCHAR(100) NOT NULL,
  `seats` INT NOT NULL,
  `luggage_capacity` INT DEFAULT NULL,
  `transmission` VARCHAR(50) DEFAULT NULL,
  `doors` INT DEFAULT NULL,
  `description` TEXT DEFAULT NULL,
  `features` TEXT NOT NULL,
  `main_photo` VARCHAR(500) NOT NULL,
  `photos` TEXT NOT NULL,
  `downtime_fee` DECIMAL(10, 2) NOT NULL DEFAULT 400.00,
  `pricing_mode` VARCHAR(20) NOT NULL DEFAULT 'per_km',
  `one_way_rate_per_km` DECIMAL(10, 4) DEFAULT NULL,
  `return_rate_per_km` DECIMAL(10, 4) DEFAULT NULL,
  `hourly_rate` DECIMAL(10, 2) DEFAULT NULL,
  `mixed_hourly_rate` DECIMAL(10, 2) DEFAULT NULL,
  `mixed_km_rate` DECIMAL(10, 4) DEFAULT NULL,
  `downtime_pricing_mode` VARCHAR(20) DEFAULT NULL,
  `wheelchair_surcharge_percent` DECIMAL(5, 2) NOT NULL DEFAULT 30.00,
  `wheelchair_surcharge_base` VARCHAR(20) NOT NULL DEFAULT 'base_only',
  `extra_suitcase_fee` DECIMAL(10, 2) NOT NULL DEFAULT 5.00,
  `margin_percent` DECIMAL(5, 2) NOT NULL DEFAULT 0.00,
  `vat_percent` DECIMAL(5, 2) NOT NULL DEFAULT 0.00,
  `tolls_and_parking` DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
  `observatorio_tier` VARCHAR(40) DEFAULT NULL,
  `observatorio_scenario` VARCHAR(40) DEFAULT NULL,
  `enabled` BOOLEAN NOT NULL DEFAULT TRUE,
  `sort_order` INT NOT NULL DEFAULT 0,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `pricing_settings` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `one_way_rate_per_km` DECIMAL(10, 2) NOT NULL DEFAULT 3.00,
  `return_rate_per_km` DECIMAL(10, 2) NOT NULL DEFAULT 1.50,
  `default_downtime_fee` DECIMAL(10, 2) NOT NULL DEFAULT 400.00,
  `downtime_pricing_mode` VARCHAR(50) NOT NULL DEFAULT 'fixed',
  `valencia_half_day_duration_hours` INT NOT NULL DEFAULT 5,
  `valencia_half_day_price` DECIMAL(10, 2) NOT NULL DEFAULT 500.00,
  `valencia_full_day_duration_hours` INT NOT NULL DEFAULT 10,
  `valencia_full_day_price` DECIMAL(10, 2) NOT NULL DEFAULT 1000.00,
  `depot_enabled` BOOLEAN NOT NULL DEFAULT TRUE,
  `depot_address` VARCHAR(500) NOT NULL DEFAULT 'Parking - Valencia',
  `depot_lat` DECIMAL(10, 7) DEFAULT 39.4408610,
  `depot_lng` DECIMAL(10, 7) DEFAULT -0.4245050,
  `one_way_deadhead_outbound` BOOLEAN NOT NULL DEFAULT TRUE,
  `one_way_deadhead_return` BOOLEAN NOT NULL DEFAULT FALSE,
  `return_deadhead_outbound` BOOLEAN NOT NULL DEFAULT TRUE,
  `return_deadhead_return` BOOLEAN NOT NULL DEFAULT FALSE,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `bookings` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `reference` VARCHAR(50) NOT NULL,
  `customer_id` INT NOT NULL,
  `vehicle_id` INT NOT NULL,
  `trip_type` VARCHAR(50) NOT NULL,
  `tour_package` VARCHAR(50) DEFAULT NULL,
  `departure_location` TEXT NOT NULL,
  `destination` TEXT NOT NULL,
  `intermediate_stops` TEXT DEFAULT NULL,
  `outbound_date` VARCHAR(20) NOT NULL,
  `outbound_time` VARCHAR(10) NOT NULL,
  `return_date` VARCHAR(20) DEFAULT NULL,
  `return_time` VARCHAR(10) DEFAULT NULL,
  `passengers` INT NOT NULL,
  `luggage_count` INT NOT NULL DEFAULT 0,
  `wheelchair_count` INT NOT NULL DEFAULT 0,
  `extra_suitcase_count` INT NOT NULL DEFAULT 0,
  `outbound_distance_km` DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
  `return_distance_km` DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
  `total_distance_km` DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
  `depot_address` VARCHAR(500) DEFAULT NULL,
  `deadhead_outbound_km` DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
  `deadhead_return_km` DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
  `deadhead_km` DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
  `deadhead_duration_hours` DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
  `deadhead_charge` DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
  `duration_hours` DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
  `idle_days` INT NOT NULL DEFAULT 0,
  `pricing_mode` VARCHAR(20) NOT NULL DEFAULT 'per_km',
  `rate_per_km` DECIMAL(10, 4) NOT NULL DEFAULT 0.0000,
  `hourly_rate` DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
  `mixed_km_rate` DECIMAL(10, 4) NOT NULL DEFAULT 0.0000,
  `base_price` DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
  `downtime_charge` DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
  `downtime_override` DECIMAL(10, 2) DEFAULT NULL,
  `wheelchair_surcharge_percent` DECIMAL(5, 2) NOT NULL DEFAULT 30.00,
  `wheelchair_surcharge` DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
  `extra_suitcase_fee` DECIMAL(10, 2) NOT NULL DEFAULT 5.00,
  `extra_suitcase_charge` DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
  `tolls_and_parking` DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
  `margin_percent` DECIMAL(5, 2) NOT NULL DEFAULT 0.00,
  `margin_amount` DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
  `subtotal_ex_vat` DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
  `vat_percent` DECIMAL(5, 2) NOT NULL DEFAULT 0.00,
  `vat_amount` DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
  `fixed_tour_price` DECIMAL(10, 2) DEFAULT NULL,
  `tour_duration_hours` INT DEFAULT NULL,
  `total_amount` DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
  `currency` VARCHAR(10) NOT NULL DEFAULT 'EUR',
  `status` VARCHAR(50) NOT NULL DEFAULT 'new',
  `payment_status` VARCHAR(30) NOT NULL DEFAULT 'unpaid',
  `comments` TEXT DEFAULT NULL,
  `language` VARCHAR(10) NOT NULL DEFAULT 'es',
  `route_polyline` MEDIUMTEXT DEFAULT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `bookings_reference_unique` (`reference`),
  KEY `idx_bookings_customer_id` (`customer_id`),
  KEY `idx_bookings_vehicle_id` (`vehicle_id`),
  KEY `idx_bookings_status_created` (`status`, `created_at`),
  CONSTRAINT `fk_bookings_customer` FOREIGN KEY (`customer_id`) REFERENCES `customers` (`id`),
  CONSTRAINT `fk_bookings_vehicle` FOREIGN KEY (`vehicle_id`) REFERENCES `vehicles` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `quotations` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `booking_id` INT NOT NULL,
  `reference` VARCHAR(50) NOT NULL,
  `version` INT NOT NULL DEFAULT 1,
  `snapshot` MEDIUMTEXT NOT NULL,
  `total_amount` DECIMAL(10, 2) NOT NULL,
  `currency` VARCHAR(10) NOT NULL DEFAULT 'EUR',
  `language` VARCHAR(10) NOT NULL DEFAULT 'es',
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `quotations_reference_unique` (`reference`),
  CONSTRAINT `fk_quotations_booking` FOREIGN KEY (`booking_id`) REFERENCES `bookings` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `vehicle_availability` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `vehicle_id` INT NOT NULL,
  `start_date` VARCHAR(20) NOT NULL,
  `end_date` VARCHAR(20) NOT NULL,
  `reason` VARCHAR(50) NOT NULL DEFAULT 'manual_block',
  `booking_id` INT DEFAULT NULL,
  `notes` TEXT DEFAULT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_availability_vehicle_dates` (`vehicle_id`, `start_date`, `end_date`),
  CONSTRAINT `fk_availability_vehicle` FOREIGN KEY (`vehicle_id`) REFERENCES `vehicles` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_availability_booking` FOREIGN KEY (`booking_id`) REFERENCES `bookings` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `email_logs` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `booking_id` INT NOT NULL,
  `quotation_reference` VARCHAR(50) NOT NULL,
  `recipient_email` TEXT NOT NULL,
  `subject` VARCHAR(255) NOT NULL,
  `status` VARCHAR(50) NOT NULL,
  `error_message` TEXT DEFAULT NULL,
  `sent_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_email_logs_booking_id` (`booking_id`),
  CONSTRAINT `fk_email_logs_booking` FOREIGN KEY (`booking_id`) REFERENCES `bookings` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `payments` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `booking_id` INT NOT NULL,
  `customer_id` INT NOT NULL,
  `booking_reference` VARCHAR(50) NOT NULL,
  `stripe_customer_id` VARCHAR(255) DEFAULT NULL,
  `stripe_session_id` VARCHAR(255) DEFAULT NULL,
  `stripe_payment_intent_id` VARCHAR(255) DEFAULT NULL,
  `transaction_id` VARCHAR(255) DEFAULT NULL,
  `amount_cents` INT NOT NULL,
  `amount` DECIMAL(10, 2) NOT NULL,
  `refunded_amount` DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
  `currency` VARCHAR(10) NOT NULL DEFAULT 'EUR',
  `status` VARCHAR(30) NOT NULL DEFAULT 'pending',
  `payment_method_type` VARCHAR(60) DEFAULT NULL,
  `card_brand` VARCHAR(40) DEFAULT NULL,
  `card_last4` VARCHAR(4) DEFAULT NULL,
  `failure_reason` TEXT DEFAULT NULL,
  `receipt_url` TEXT DEFAULT NULL,
  `billing_name` VARCHAR(255) DEFAULT NULL,
  `billing_email` VARCHAR(255) DEFAULT NULL,
  `billing_address` TEXT DEFAULT NULL,
  `idempotency_key` VARCHAR(255) DEFAULT NULL,
  `last_webhook_event_id` VARCHAR(255) DEFAULT NULL,
  `completed_at` TIMESTAMP NULL DEFAULT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `payments_stripe_session_unique` (`stripe_session_id`),
  KEY `idx_payments_booking_id` (`booking_id`),
  KEY `idx_payments_reference` (`booking_reference`),
  KEY `idx_payments_pi` (`stripe_payment_intent_id`),
  KEY `idx_payments_status` (`status`),
  CONSTRAINT `fk_payments_booking` FOREIGN KEY (`booking_id`) REFERENCES `bookings` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_payments_customer` FOREIGN KEY (`customer_id`) REFERENCES `customers` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `payment_refunds` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `payment_id` INT NOT NULL,
  `booking_id` INT NOT NULL,
  `stripe_refund_id` VARCHAR(255) NOT NULL,
  `amount` DECIMAL(10, 2) NOT NULL,
  `currency` VARCHAR(10) NOT NULL DEFAULT 'EUR',
  `reason` TEXT DEFAULT NULL,
  `status` VARCHAR(30) NOT NULL DEFAULT 'succeeded',
  `created_by_email` VARCHAR(255) DEFAULT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `payment_refunds_stripe_id_unique` (`stripe_refund_id`),
  KEY `idx_payment_refunds_payment_id` (`payment_id`),
  CONSTRAINT `fk_refunds_payment` FOREIGN KEY (`payment_id`) REFERENCES `payments` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_refunds_booking` FOREIGN KEY (`booking_id`) REFERENCES `bookings` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `stripe_webhook_events` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `event_id` VARCHAR(255) NOT NULL,
  `event_type` VARCHAR(120) NOT NULL,
  `processed_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `stripe_webhook_event_id_unique` (`event_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Default pricing settings (idempotent)
INSERT IGNORE INTO `pricing_settings` (
  `id`, `one_way_rate_per_km`, `return_rate_per_km`, `default_downtime_fee`,
  `downtime_pricing_mode`, `valencia_half_day_duration_hours`, `valencia_half_day_price`,
  `valencia_full_day_duration_hours`, `valencia_full_day_price`
) VALUES (1, 3.00, 1.50, 400.00, 'fixed', 5, 500.00, 10, 1000.00);

-- Default fleet (idempotent)
INSERT IGNORE INTO `vehicles` (`id`, `name`, `category`, `seats`, `transmission`, `doors`, `description`, `features`, `main_photo`, `photos`, `downtime_fee`, `enabled`, `sort_order`) VALUES
(1, 'VIP Executive 40', 'VIP Bus', 40, 'Manual', 2, 'VIP 40-seat private coach from the AUTOCARES REHENE fleet.', '["40 seats","Manual transmission","2 doors"]', '/assets/fleet/vip-40.jpg', '["/assets/fleet/vip-40.jpg"]', 400.00, TRUE, 1),
(2, 'VIP Executive 49', 'VIP Bus', 49, 'Manual', 2, 'VIP 49-seat private coach from the AUTOCARES REHENE fleet.', '["49 seats","Manual transmission","2 doors"]', '/assets/fleet/vip-49.avif', '["/assets/fleet/vip-49.avif"]', 400.00, TRUE, 2),
(3, 'MAN 53 Places', 'MAN BUS', 53, 'Automatic', 2, 'MAN 53-seat touring coach from the AUTOCARES REHENE fleet.', '["53 seats","Automatic transmission","2 doors"]', '/assets/fleet/man-53.jpg', '["/assets/fleet/man-53.jpg"]', 400.00, TRUE, 3),
(4, 'Bus 59 Places', 'MAN BUS', 59, 'Automatic', 2, 'MAN 59-seat high-capacity coach from the AUTOCARES REHENE fleet.', '["59 seats","Automatic transmission","2 doors"]', '/assets/fleet/man-59.jpg', '["/assets/fleet/man-59.jpg"]', 400.00, TRUE, 4),
(5, 'Bus 63 Pax', 'MAN BUS', 63, 'Automatic', 2, 'MAN 63-passenger executive coach from the AUTOCARES REHENE fleet.', '["63 seats","Automatic transmission","2 doors"]', '/assets/fleet/man-63.webp', '["/assets/fleet/man-63.webp"]', 400.00, TRUE, 5),
(6, 'Double-Decker bus with 77 seats', 'Double-Decker', 77, 'Automatic', 2, 'Double-Decker 77-seat touring coach from the AUTOCARES REHENE fleet.', '["77 seats","Double-Decker","Automatic transmission","2 doors"]', '/assets/fleet/double-decker-77.webp', '["/assets/fleet/double-decker-77.webp"]', 400.00, TRUE, 6),
(7, 'Double-Decker bus with 89 seats', 'Double-Decker', 89, 'Automatic', 2, 'Double-Decker 89-seat grand coach from the AUTOCARES REHENE fleet.', '["89 seats","Double-Decker","Automatic transmission","2 doors"]', '/assets/fleet/double-decker-89.webp', '["/assets/fleet/double-decker-89.webp"]', 400.00, TRUE, 7),
(8, 'AYATS 93 Places', 'AYATS BUS', 93, 'Automatic', 2, 'AYATS 93-seat flagship double-decker coach from the AUTOCARES REHENE fleet.', '["93 seats","AYATS flagship","Automatic transmission","2 doors"]', '/assets/fleet/ayats-93.avif', '["/assets/fleet/ayats-93.avif"]', 400.00, TRUE, 8);

-- Note: Create the initial owner via OWNER_INITIAL_EMAIL / OWNER_INITIAL_PASSWORD env vars
-- or through the first-run /api/auth/claim setup screen. Do NOT commit owner credentials to SQL.
