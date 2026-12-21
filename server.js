var __defProp = Object.defineProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};

// server.ts
import "dotenv/config";
import crypto4 from "node:crypto";
import fs2 from "node:fs";
import path2 from "node:path";
import zlib from "node:zlib";
import express from "express";
import { createServer as createViteServer } from "vite";
import { and as and2, count as count2, desc as desc2, eq as eq4, ne } from "drizzle-orm";
import { z } from "zod";

// src/db/index.ts
import mysql from "mysql2/promise";
import { drizzle } from "drizzle-orm/mysql2";

// src/db/mysql-schema.ts
var mysql_schema_exports = {};
__export(mysql_schema_exports, {
  bookings: () => bookings,
  customers: () => customers,
  emailLogs: () => emailLogs,
  paymentRefunds: () => paymentRefunds,
  payments: () => payments,
  pricingSettings: () => pricingSettings,
  quotations: () => quotations,
  stripeWebhookEvents: () => stripeWebhookEvents,
  users: () => users,
  vehicleAvailability: () => vehicleAvailability,
  vehicles: () => vehicles
});
import {
  boolean,
  decimal,
  int,
  mysqlTable,
  serial,
  text,
  timestamp,
  varchar
} from "drizzle-orm/mysql-core";
var users = mysqlTable("users", {
  id: serial("id").primaryKey(),
  uid: varchar("uid", { length: 255 }),
  email: varchar("email", { length: 255 }).notNull().unique(),
  name: varchar("name", { length: 255 }),
  passwordHash: text("password_hash"),
  role: varchar("role", { length: 50 }).notNull().default("owner"),
  mustChangePassword: boolean("must_change_password").notNull().default(false),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull()
});
var customers = mysqlTable("customers", {
  id: serial("id").primaryKey(),
  fullName: varchar("full_name", { length: 255 }).notNull(),
  email: varchar("email", { length: 255 }).notNull().unique(),
  phone: varchar("phone", { length: 50 }).notNull(),
  companyName: varchar("company_name", { length: 255 }),
  preferredLanguage: varchar("preferred_language", { length: 10 }).notNull().default("es"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull()
});
var vehicles = mysqlTable("vehicles", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 255 }).notNull(),
  category: varchar("category", { length: 100 }).notNull(),
  seats: int("seats").notNull(),
  luggageCapacity: int("luggage_capacity"),
  transmission: varchar("transmission", { length: 50 }),
  doors: int("doors"),
  description: text("description"),
  features: text("features").notNull(),
  // JSON string array
  mainPhoto: varchar("main_photo", { length: 500 }).notNull(),
  photos: text("photos").notNull(),
  // JSON string array
  downtimeFee: decimal("downtime_fee", { precision: 10, scale: 2 }).notNull().default("400.00"),
  // Per-bus customizable pricing rules (nullable fields fall back to global pricing_settings)
  pricingMode: varchar("pricing_mode", { length: 20 }).notNull().default("per_km"),
  oneWayRatePerKm: decimal("one_way_rate_per_km", { precision: 10, scale: 4 }),
  returnRatePerKm: decimal("return_rate_per_km", { precision: 10, scale: 4 }),
  hourlyRate: decimal("hourly_rate", { precision: 10, scale: 2 }),
  mixedHourlyRate: decimal("mixed_hourly_rate", { precision: 10, scale: 2 }),
  mixedKmRate: decimal("mixed_km_rate", { precision: 10, scale: 4 }),
  downtimePricingMode: varchar("downtime_pricing_mode", { length: 20 }),
  wheelchairSurchargePercent: decimal("wheelchair_surcharge_percent", { precision: 5, scale: 2 }).notNull().default("30.00"),
  wheelchairSurchargeBase: varchar("wheelchair_surcharge_base", { length: 20 }).notNull().default("base_only"),
  extraSuitcaseFee: decimal("extra_suitcase_fee", { precision: 10, scale: 2 }).notNull().default("5.00"),
  marginPercent: decimal("margin_percent", { precision: 5, scale: 2 }).notNull().default("0.00"),
  vatPercent: decimal("vat_percent", { precision: 5, scale: 2 }).notNull().default("0.00"),
  tollsAndParking: decimal("tolls_and_parking", { precision: 10, scale: 2 }).notNull().default("0.00"),
  observatorioTier: varchar("observatorio_tier", { length: 40 }),
  observatorioScenario: varchar("observatorio_scenario", { length: 40 }),
  enabled: boolean("enabled").notNull().default(true),
  sortOrder: int("sort_order").notNull().default(0),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull()
});
var pricingSettings = mysqlTable("pricing_settings", {
  id: serial("id").primaryKey(),
  oneWayRatePerKm: decimal("one_way_rate_per_km", { precision: 10, scale: 2 }).notNull().default("3.00"),
  returnRatePerKm: decimal("return_rate_per_km", { precision: 10, scale: 2 }).notNull().default("1.50"),
  defaultDowntimeFee: decimal("default_downtime_fee", { precision: 10, scale: 2 }).notNull().default("400.00"),
  downtimePricingMode: varchar("downtime_pricing_mode", { length: 50 }).notNull().default("fixed"),
  valenciaHalfDayDurationHours: int("valencia_half_day_duration_hours").notNull().default(5),
  valenciaHalfDayPrice: decimal("valencia_half_day_price", { precision: 10, scale: 2 }).notNull().default("500.00"),
  valenciaFullDayDurationHours: int("valencia_full_day_duration_hours").notNull().default(10),
  valenciaFullDayPrice: decimal("valencia_full_day_price", { precision: 10, scale: 2 }).notNull().default("1000.00"),
  // Bus Parking / Depot positioning (deadhead) configuration
  depotEnabled: boolean("depot_enabled").notNull().default(true),
  depotAddress: varchar("depot_address", { length: 500 }).notNull().default("Parking - Valencia"),
  depotLat: decimal("depot_lat", { precision: 10, scale: 7 }).default("39.4408610"),
  depotLng: decimal("depot_lng", { precision: 10, scale: 7 }).default("-0.4245050"),
  oneWayDeadheadOutbound: boolean("one_way_deadhead_outbound").notNull().default(true),
  oneWayDeadheadReturn: boolean("one_way_deadhead_return").notNull().default(false),
  returnDeadheadOutbound: boolean("return_deadhead_outbound").notNull().default(true),
  returnDeadheadReturn: boolean("return_deadhead_return").notNull().default(false),
  updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull()
});
var bookings = mysqlTable("bookings", {
  id: serial("id").primaryKey(),
  reference: varchar("reference", { length: 50 }).notNull().unique(),
  customerId: int("customer_id").notNull(),
  vehicleId: int("vehicle_id").notNull(),
  tripType: varchar("trip_type", { length: 50 }).notNull(),
  tourPackage: varchar("tour_package", { length: 50 }),
  departureLocation: text("departure_location").notNull(),
  destination: text("destination").notNull(),
  intermediateStops: text("intermediate_stops"),
  // JSON string array
  outboundDate: varchar("outbound_date", { length: 20 }).notNull(),
  outboundTime: varchar("outbound_time", { length: 10 }).notNull(),
  returnDate: varchar("return_date", { length: 20 }),
  returnTime: varchar("return_time", { length: 10 }),
  passengers: int("passengers").notNull(),
  luggageCount: int("luggage_count").notNull().default(0),
  wheelchairCount: int("wheelchair_count").notNull().default(0),
  extraSuitcaseCount: int("extra_suitcase_count").notNull().default(0),
  outboundDistanceKm: decimal("outbound_distance_km", { precision: 10, scale: 2 }).notNull().default("0.00"),
  returnDistanceKm: decimal("return_distance_km", { precision: 10, scale: 2 }).notNull().default("0.00"),
  totalDistanceKm: decimal("total_distance_km", { precision: 10, scale: 2 }).notNull().default("0.00"),
  depotAddress: varchar("depot_address", { length: 500 }),
  deadheadOutboundKm: decimal("deadhead_outbound_km", { precision: 10, scale: 2 }).notNull().default("0.00"),
  deadheadReturnKm: decimal("deadhead_return_km", { precision: 10, scale: 2 }).notNull().default("0.00"),
  deadheadKm: decimal("deadhead_km", { precision: 10, scale: 2 }).notNull().default("0.00"),
  deadheadDurationHours: decimal("deadhead_duration_hours", { precision: 10, scale: 2 }).notNull().default("0.00"),
  deadheadCharge: decimal("deadhead_charge", { precision: 10, scale: 2 }).notNull().default("0.00"),
  durationHours: decimal("duration_hours", { precision: 10, scale: 2 }).notNull().default("0.00"),
  idleDays: int("idle_days").notNull().default(0),
  pricingMode: varchar("pricing_mode", { length: 20 }).notNull().default("per_km"),
  ratePerKm: decimal("rate_per_km", { precision: 10, scale: 4 }).notNull().default("0.0000"),
  hourlyRate: decimal("hourly_rate", { precision: 10, scale: 2 }).notNull().default("0.00"),
  mixedKmRate: decimal("mixed_km_rate", { precision: 10, scale: 4 }).notNull().default("0.0000"),
  basePrice: decimal("base_price", { precision: 10, scale: 2 }).notNull().default("0.00"),
  downtimeCharge: decimal("downtime_charge", { precision: 10, scale: 2 }).notNull().default("0.00"),
  downtimeOverride: decimal("downtime_override", { precision: 10, scale: 2 }),
  wheelchairSurchargePercent: decimal("wheelchair_surcharge_percent", { precision: 5, scale: 2 }).notNull().default("30.00"),
  wheelchairSurcharge: decimal("wheelchair_surcharge", { precision: 10, scale: 2 }).notNull().default("0.00"),
  extraSuitcaseFee: decimal("extra_suitcase_fee", { precision: 10, scale: 2 }).notNull().default("5.00"),
  extraSuitcaseCharge: decimal("extra_suitcase_charge", { precision: 10, scale: 2 }).notNull().default("0.00"),
  tollsAndParking: decimal("tolls_and_parking", { precision: 10, scale: 2 }).notNull().default("0.00"),
  marginPercent: decimal("margin_percent", { precision: 5, scale: 2 }).notNull().default("0.00"),
  marginAmount: decimal("margin_amount", { precision: 10, scale: 2 }).notNull().default("0.00"),
  subtotalExVat: decimal("subtotal_ex_vat", { precision: 10, scale: 2 }).notNull().default("0.00"),
  vatPercent: decimal("vat_percent", { precision: 5, scale: 2 }).notNull().default("0.00"),
  vatAmount: decimal("vat_amount", { precision: 10, scale: 2 }).notNull().default("0.00"),
  fixedTourPrice: decimal("fixed_tour_price", { precision: 10, scale: 2 }),
  tourDurationHours: int("tour_duration_hours"),
  totalAmount: decimal("total_amount", { precision: 10, scale: 2 }).notNull().default("0.00"),
  currency: varchar("currency", { length: 10 }).notNull().default("EUR"),
  status: varchar("status", { length: 50 }).notNull().default("new"),
  paymentStatus: varchar("payment_status", { length: 30 }).notNull().default("unpaid"),
  comments: text("comments"),
  language: varchar("language", { length: 10 }).notNull().default("es"),
  routePolyline: text("route_polyline"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull()
});
var quotations = mysqlTable("quotations", {
  id: serial("id").primaryKey(),
  bookingId: int("booking_id").notNull(),
  reference: varchar("reference", { length: 50 }).notNull().unique(),
  version: int("version").notNull().default(1),
  snapshot: text("snapshot").notNull(),
  // JSON object string
  totalAmount: decimal("total_amount", { precision: 10, scale: 2 }).notNull(),
  currency: varchar("currency", { length: 10 }).notNull().default("EUR"),
  language: varchar("language", { length: 10 }).notNull().default("es"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull()
});
var vehicleAvailability = mysqlTable("vehicle_availability", {
  id: serial("id").primaryKey(),
  vehicleId: int("vehicle_id").notNull(),
  startDate: varchar("start_date", { length: 20 }).notNull(),
  endDate: varchar("end_date", { length: 20 }).notNull(),
  reason: varchar("reason", { length: 50 }).notNull().default("manual_block"),
  bookingId: int("booking_id"),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow().notNull()
});
var emailLogs = mysqlTable("email_logs", {
  id: serial("id").primaryKey(),
  bookingId: int("booking_id").notNull(),
  quotationReference: varchar("quotation_reference", { length: 50 }).notNull(),
  recipientEmail: text("recipient_email").notNull(),
  subject: varchar("subject", { length: 255 }).notNull(),
  status: varchar("status", { length: 50 }).notNull(),
  errorMessage: text("error_message"),
  sentAt: timestamp("sent_at").defaultNow().notNull()
});
var payments = mysqlTable("payments", {
  id: serial("id").primaryKey(),
  bookingId: int("booking_id").notNull(),
  customerId: int("customer_id").notNull(),
  bookingReference: varchar("booking_reference", { length: 50 }).notNull(),
  stripeCustomerId: varchar("stripe_customer_id", { length: 255 }),
  stripeSessionId: varchar("stripe_session_id", { length: 255 }).unique(),
  stripePaymentIntentId: varchar("stripe_payment_intent_id", { length: 255 }),
  transactionId: varchar("transaction_id", { length: 255 }),
  amountCents: int("amount_cents").notNull(),
  amount: decimal("amount", { precision: 10, scale: 2 }).notNull(),
  refundedAmount: decimal("refunded_amount", { precision: 10, scale: 2 }).notNull().default("0.00"),
  currency: varchar("currency", { length: 10 }).notNull().default("EUR"),
  status: varchar("status", { length: 30 }).notNull().default("pending"),
  paymentMethodType: varchar("payment_method_type", { length: 60 }),
  cardBrand: varchar("card_brand", { length: 40 }),
  cardLast4: varchar("card_last4", { length: 4 }),
  failureReason: text("failure_reason"),
  receiptUrl: text("receipt_url"),
  billingName: varchar("billing_name", { length: 255 }),
  billingEmail: varchar("billing_email", { length: 255 }),
  billingAddress: text("billing_address"),
  idempotencyKey: varchar("idempotency_key", { length: 255 }),
  lastWebhookEventId: varchar("last_webhook_event_id", { length: 255 }),
  completedAt: timestamp("completed_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull()
});
var paymentRefunds = mysqlTable("payment_refunds", {
  id: serial("id").primaryKey(),
  paymentId: int("payment_id").notNull(),
  bookingId: int("booking_id").notNull(),
  stripeRefundId: varchar("stripe_refund_id", { length: 255 }).notNull().unique(),
  amount: decimal("amount", { precision: 10, scale: 2 }).notNull(),
  currency: varchar("currency", { length: 10 }).notNull().default("EUR"),
  reason: text("reason"),
  status: varchar("status", { length: 30 }).notNull().default("succeeded"),
  createdByEmail: varchar("created_by_email", { length: 255 }),
  createdAt: timestamp("created_at").defaultNow().notNull()
});
var stripeWebhookEvents = mysqlTable("stripe_webhook_events", {
  id: serial("id").primaryKey(),
  eventId: varchar("event_id", { length: 255 }).notNull().unique(),
  eventType: varchar("event_type", { length: 120 }).notNull(),
  processedAt: timestamp("processed_at").defaultNow().notNull()
});

// src/db/index.ts
var poolInstance = null;
var dbInstance = null;
var schemaReadyPromise = null;
function requireMysqlConfig() {
  const rawHost = (process.env["SQL_HOST"] || process.env["DB_HOST"] || process.env["MYSQL_HOST"] || "").trim();
  const user = (process.env["SQL_USER"] || process.env["DB_USER"] || process.env["MYSQL_USER"] || "").trim();
  const password = process.env["SQL_PASSWORD"] ?? process.env["DB_PASSWORD"] ?? process.env["MYSQL_PASSWORD"] ?? "";
  const database = (process.env["SQL_DB_NAME"] || process.env["DB_NAME"] || process.env["MYSQL_DATABASE"] || "").trim();
  let port = Number(
    process.env["SQL_PORT"] || process.env["DB_PORT"] || process.env["MYSQL_PORT"] || 3306
  );
  let host = rawHost.replace(/^mysql:\/\//i, "").replace(/\/.*$/, "");
  const portMatch = host.match(/^([^:]+):(\d+)$/);
  if (portMatch) {
    host = portMatch[1];
    port = Number(portMatch[2]);
  }
  if (!Number.isFinite(port) || port <= 0) port = 3306;
  const missing = [];
  if (!host) missing.push("SQL_HOST");
  if (!user) missing.push("SQL_USER");
  if (!database) missing.push("SQL_DB_NAME");
  if (missing.length > 0) {
    const err = new Error(
      `MySQL database configuration is missing: ${missing.join(", ")}`
    );
    err.code = "MISSING_ENV";
    err.missingEnv = missing;
    throw err;
  }
  return { host, user, password, database, port };
}
function getPool() {
  if (poolInstance) return poolInstance;
  const cfg = requireMysqlConfig();
  poolInstance = mysql.createPool({
    host: cfg.host,
    user: cfg.user,
    password: cfg.password,
    database: cfg.database,
    port: cfg.port,
    waitForConnections: true,
    connectionLimit: Number(process.env["SQL_POOL_LIMIT"] || 10),
    queueLimit: 0,
    connectTimeout: 1e4,
    enableKeepAlive: true,
    keepAliveInitialDelay: 1e4,
    charset: "utf8mb4",
    timezone: "Z"
  });
  return poolInstance;
}
function getDb() {
  if (dbInstance) return dbInstance;
  dbInstance = drizzle(getPool(), { schema: mysql_schema_exports, mode: "default" });
  return dbInstance;
}
var db = new Proxy({}, {
  get(_target, prop, receiver) {
    const realDb = getDb();
    const value = Reflect.get(realDb, prop, receiver);
    return typeof value === "function" ? value.bind(realDb) : value;
  }
});
async function ensureColumnExists(pool, tableName, columnName, columnDefinitionSql) {
  const [rows] = await pool.query(
    `SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND COLUMN_NAME = ? LIMIT 1`,
    [tableName, columnName]
  );
  if (rows.length === 0) {
    await pool.query(
      `ALTER TABLE \`${tableName}\` ADD COLUMN \`${columnName}\` ${columnDefinitionSql}`
    );
    console.log(`[db] Added missing column ${tableName}.${columnName}`);
  }
}
async function ensureIndexExists(pool, tableName, indexName, indexColumnsSql) {
  const [rows] = await pool.query(
    `SELECT 1 FROM INFORMATION_SCHEMA.STATISTICS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND INDEX_NAME = ? LIMIT 1`,
    [tableName, indexName]
  );
  if (rows.length === 0) {
    await pool.query(
      `CREATE INDEX \`${indexName}\` ON \`${tableName}\` (${indexColumnsSql})`
    );
  }
}
function ensureMysqlSchemaReady() {
  if (!schemaReadyPromise) {
    schemaReadyPromise = (async () => {
      const pool = getPool();
      await pool.query("SELECT 1");
      await pool.query(`
        CREATE TABLE IF NOT EXISTS \`users\` (
          \`id\` INT NOT NULL AUTO_INCREMENT,
          \`uid\` VARCHAR(255) DEFAULT NULL,
          \`email\` VARCHAR(255) NOT NULL,
          \`name\` VARCHAR(255) DEFAULT NULL,
          \`password_hash\` TEXT DEFAULT NULL,
          \`role\` VARCHAR(50) NOT NULL DEFAULT 'owner',
          \`must_change_password\` BOOLEAN NOT NULL DEFAULT FALSE,
          \`created_at\` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
          \`updated_at\` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
          PRIMARY KEY (\`id\`),
          UNIQUE KEY \`users_email_unique\` (\`email\`)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
      `);
      await pool.query(`
        CREATE TABLE IF NOT EXISTS \`customers\` (
          \`id\` INT NOT NULL AUTO_INCREMENT,
          \`full_name\` VARCHAR(255) NOT NULL,
          \`email\` VARCHAR(255) NOT NULL,
          \`phone\` VARCHAR(50) NOT NULL,
          \`company_name\` VARCHAR(255) DEFAULT NULL,
          \`preferred_language\` VARCHAR(10) NOT NULL DEFAULT 'es',
          \`created_at\` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
          \`updated_at\` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
          PRIMARY KEY (\`id\`),
          UNIQUE KEY \`customers_email_unique\` (\`email\`)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
      `);
      await pool.query(`
        CREATE TABLE IF NOT EXISTS \`vehicles\` (
          \`id\` INT NOT NULL AUTO_INCREMENT,
          \`name\` VARCHAR(255) NOT NULL,
          \`category\` VARCHAR(100) NOT NULL,
          \`seats\` INT NOT NULL,
          \`luggage_capacity\` INT DEFAULT NULL,
          \`transmission\` VARCHAR(50) DEFAULT NULL,
          \`doors\` INT DEFAULT NULL,
          \`description\` TEXT DEFAULT NULL,
          \`features\` TEXT NOT NULL,
          \`main_photo\` VARCHAR(500) NOT NULL,
          \`photos\` TEXT NOT NULL,
          \`downtime_fee\` DECIMAL(10, 2) NOT NULL DEFAULT 400.00,
          \`enabled\` BOOLEAN NOT NULL DEFAULT TRUE,
          \`sort_order\` INT NOT NULL DEFAULT 0,
          \`created_at\` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
          \`updated_at\` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
          PRIMARY KEY (\`id\`)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
      `);
      await pool.query(`
        CREATE TABLE IF NOT EXISTS \`pricing_settings\` (
          \`id\` INT NOT NULL AUTO_INCREMENT,
          \`one_way_rate_per_km\` DECIMAL(10, 2) NOT NULL DEFAULT 3.00,
          \`return_rate_per_km\` DECIMAL(10, 2) NOT NULL DEFAULT 1.50,
          \`default_downtime_fee\` DECIMAL(10, 2) NOT NULL DEFAULT 400.00,
          \`downtime_pricing_mode\` VARCHAR(50) NOT NULL DEFAULT 'fixed',
          \`valencia_half_day_duration_hours\` INT NOT NULL DEFAULT 5,
          \`valencia_half_day_price\` DECIMAL(10, 2) NOT NULL DEFAULT 500.00,
          \`valencia_full_day_duration_hours\` INT NOT NULL DEFAULT 10,
          \`valencia_full_day_price\` DECIMAL(10, 2) NOT NULL DEFAULT 1000.00,
          \`updated_at\` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
          PRIMARY KEY (\`id\`)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
      `);
      await pool.query(`
        CREATE TABLE IF NOT EXISTS \`bookings\` (
          \`id\` INT NOT NULL AUTO_INCREMENT,
          \`reference\` VARCHAR(50) NOT NULL,
          \`customer_id\` INT NOT NULL,
          \`vehicle_id\` INT NOT NULL,
          \`trip_type\` VARCHAR(50) NOT NULL,
          \`tour_package\` VARCHAR(50) DEFAULT NULL,
          \`departure_location\` TEXT NOT NULL,
          \`destination\` TEXT NOT NULL,
          \`intermediate_stops\` TEXT DEFAULT NULL,
          \`outbound_date\` VARCHAR(20) NOT NULL,
          \`outbound_time\` VARCHAR(10) NOT NULL,
          \`return_date\` VARCHAR(20) DEFAULT NULL,
          \`return_time\` VARCHAR(10) DEFAULT NULL,
          \`passengers\` INT NOT NULL,
          \`luggage_count\` INT NOT NULL DEFAULT 0,
          \`wheelchair_count\` INT NOT NULL DEFAULT 0,
          \`extra_suitcase_count\` INT NOT NULL DEFAULT 0,
          \`outbound_distance_km\` DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
          \`return_distance_km\` DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
          \`total_distance_km\` DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
          \`idle_days\` INT NOT NULL DEFAULT 0,
          \`rate_per_km\` DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
          \`base_price\` DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
          \`downtime_charge\` DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
          \`downtime_override\` DECIMAL(10, 2) DEFAULT NULL,
          \`fixed_tour_price\` DECIMAL(10, 2) DEFAULT NULL,
          \`tour_duration_hours\` INT DEFAULT NULL,
          \`total_amount\` DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
          \`currency\` VARCHAR(10) NOT NULL DEFAULT 'EUR',
          \`status\` VARCHAR(50) NOT NULL DEFAULT 'new',
          \`comments\` TEXT DEFAULT NULL,
          \`language\` VARCHAR(10) NOT NULL DEFAULT 'es',
          \`route_polyline\` MEDIUMTEXT DEFAULT NULL,
          \`created_at\` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
          \`updated_at\` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
          PRIMARY KEY (\`id\`),
          UNIQUE KEY \`bookings_reference_unique\` (\`reference\`),
          CONSTRAINT \`fk_bookings_customer\` FOREIGN KEY (\`customer_id\`) REFERENCES \`customers\` (\`id\`),
          CONSTRAINT \`fk_bookings_vehicle\` FOREIGN KEY (\`vehicle_id\`) REFERENCES \`vehicles\` (\`id\`)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
      `);
      await pool.query(`
        CREATE TABLE IF NOT EXISTS \`quotations\` (
          \`id\` INT NOT NULL AUTO_INCREMENT,
          \`booking_id\` INT NOT NULL,
          \`reference\` VARCHAR(50) NOT NULL,
          \`version\` INT NOT NULL DEFAULT 1,
          \`snapshot\` MEDIUMTEXT NOT NULL,
          \`total_amount\` DECIMAL(10, 2) NOT NULL,
          \`currency\` VARCHAR(10) NOT NULL DEFAULT 'EUR',
          \`language\` VARCHAR(10) NOT NULL DEFAULT 'es',
          \`created_at\` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
          \`updated_at\` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
          PRIMARY KEY (\`id\`),
          UNIQUE KEY \`quotations_reference_unique\` (\`reference\`),
          CONSTRAINT \`fk_quotations_booking\` FOREIGN KEY (\`booking_id\`) REFERENCES \`bookings\` (\`id\`) ON DELETE CASCADE
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
      `);
      await pool.query(`
        CREATE TABLE IF NOT EXISTS \`vehicle_availability\` (
          \`id\` INT NOT NULL AUTO_INCREMENT,
          \`vehicle_id\` INT NOT NULL,
          \`start_date\` VARCHAR(20) NOT NULL,
          \`end_date\` VARCHAR(20) NOT NULL,
          \`reason\` VARCHAR(50) NOT NULL DEFAULT 'manual_block',
          \`booking_id\` INT DEFAULT NULL,
          \`notes\` TEXT DEFAULT NULL,
          \`created_at\` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
          PRIMARY KEY (\`id\`),
          CONSTRAINT \`fk_availability_vehicle\` FOREIGN KEY (\`vehicle_id\`) REFERENCES \`vehicles\` (\`id\`) ON DELETE CASCADE,
          CONSTRAINT \`fk_availability_booking\` FOREIGN KEY (\`booking_id\`) REFERENCES \`bookings\` (\`id\`) ON DELETE CASCADE
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
      `);
      await pool.query(`
        CREATE TABLE IF NOT EXISTS \`email_logs\` (
          \`id\` INT NOT NULL AUTO_INCREMENT,
          \`booking_id\` INT NOT NULL,
          \`quotation_reference\` VARCHAR(50) NOT NULL,
          \`recipient_email\` TEXT NOT NULL,
          \`subject\` VARCHAR(255) NOT NULL,
          \`status\` VARCHAR(50) NOT NULL,
          \`error_message\` TEXT DEFAULT NULL,
          \`sent_at\` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
          PRIMARY KEY (\`id\`),
          CONSTRAINT \`fk_email_logs_booking\` FOREIGN KEY (\`booking_id\`) REFERENCES \`bookings\` (\`id\`) ON DELETE CASCADE
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
      `);
      await pool.query(`
        CREATE TABLE IF NOT EXISTS \`payments\` (
          \`id\` INT NOT NULL AUTO_INCREMENT,
          \`booking_id\` INT NOT NULL,
          \`customer_id\` INT NOT NULL,
          \`booking_reference\` VARCHAR(50) NOT NULL,
          \`stripe_customer_id\` VARCHAR(255) DEFAULT NULL,
          \`stripe_session_id\` VARCHAR(255) DEFAULT NULL,
          \`stripe_payment_intent_id\` VARCHAR(255) DEFAULT NULL,
          \`transaction_id\` VARCHAR(255) DEFAULT NULL,
          \`amount_cents\` INT NOT NULL,
          \`amount\` DECIMAL(10, 2) NOT NULL,
          \`refunded_amount\` DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
          \`currency\` VARCHAR(10) NOT NULL DEFAULT 'EUR',
          \`status\` VARCHAR(30) NOT NULL DEFAULT 'pending',
          \`payment_method_type\` VARCHAR(60) DEFAULT NULL,
          \`card_brand\` VARCHAR(40) DEFAULT NULL,
          \`card_last4\` VARCHAR(4) DEFAULT NULL,
          \`failure_reason\` TEXT DEFAULT NULL,
          \`receipt_url\` TEXT DEFAULT NULL,
          \`billing_name\` VARCHAR(255) DEFAULT NULL,
          \`billing_email\` VARCHAR(255) DEFAULT NULL,
          \`billing_address\` TEXT DEFAULT NULL,
          \`idempotency_key\` VARCHAR(255) DEFAULT NULL,
          \`last_webhook_event_id\` VARCHAR(255) DEFAULT NULL,
          \`completed_at\` TIMESTAMP NULL DEFAULT NULL,
          \`created_at\` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
          \`updated_at\` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
          PRIMARY KEY (\`id\`),
          UNIQUE KEY \`payments_stripe_session_unique\` (\`stripe_session_id\`),
          KEY \`idx_payments_booking_id\` (\`booking_id\`),
          KEY \`idx_payments_reference\` (\`booking_reference\`),
          KEY \`idx_payments_pi\` (\`stripe_payment_intent_id\`),
          KEY \`idx_payments_status\` (\`status\`),
          CONSTRAINT \`fk_payments_booking\` FOREIGN KEY (\`booking_id\`) REFERENCES \`bookings\` (\`id\`) ON DELETE CASCADE,
          CONSTRAINT \`fk_payments_customer\` FOREIGN KEY (\`customer_id\`) REFERENCES \`customers\` (\`id\`)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
      `);
      await pool.query(`
        CREATE TABLE IF NOT EXISTS \`payment_refunds\` (
          \`id\` INT NOT NULL AUTO_INCREMENT,
          \`payment_id\` INT NOT NULL,
          \`booking_id\` INT NOT NULL,
          \`stripe_refund_id\` VARCHAR(255) NOT NULL,
          \`amount\` DECIMAL(10, 2) NOT NULL,
          \`currency\` VARCHAR(10) NOT NULL DEFAULT 'EUR',
          \`reason\` TEXT DEFAULT NULL,
          \`status\` VARCHAR(30) NOT NULL DEFAULT 'succeeded',
          \`created_by_email\` VARCHAR(255) DEFAULT NULL,
          \`created_at\` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
          PRIMARY KEY (\`id\`),
          UNIQUE KEY \`payment_refunds_stripe_id_unique\` (\`stripe_refund_id\`),
          KEY \`idx_payment_refunds_payment_id\` (\`payment_id\`),
          CONSTRAINT \`fk_refunds_payment\` FOREIGN KEY (\`payment_id\`) REFERENCES \`payments\` (\`id\`) ON DELETE CASCADE,
          CONSTRAINT \`fk_refunds_booking\` FOREIGN KEY (\`booking_id\`) REFERENCES \`bookings\` (\`id\`) ON DELETE CASCADE
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
      `);
      await pool.query(`
        CREATE TABLE IF NOT EXISTS \`stripe_webhook_events\` (
          \`id\` INT NOT NULL AUTO_INCREMENT,
          \`event_id\` VARCHAR(255) NOT NULL,
          \`event_type\` VARCHAR(120) NOT NULL,
          \`processed_at\` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
          PRIMARY KEY (\`id\`),
          UNIQUE KEY \`stripe_webhook_event_id_unique\` (\`event_id\`)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
      `);
      await ensureColumnExists(pool, "bookings", "wheelchair_count", "INT NOT NULL DEFAULT 0");
      await ensureColumnExists(pool, "bookings", "extra_suitcase_count", "INT NOT NULL DEFAULT 0");
      await ensureColumnExists(pool, "users", "uid", "VARCHAR(255) DEFAULT NULL");
      await ensureColumnExists(pool, "users", "must_change_password", "BOOLEAN NOT NULL DEFAULT FALSE");
      await ensureColumnExists(pool, "vehicles", "pricing_mode", "VARCHAR(20) NOT NULL DEFAULT 'per_km'");
      await ensureColumnExists(pool, "vehicles", "one_way_rate_per_km", "DECIMAL(10, 4) DEFAULT NULL");
      await ensureColumnExists(pool, "vehicles", "return_rate_per_km", "DECIMAL(10, 4) DEFAULT NULL");
      await ensureColumnExists(pool, "vehicles", "hourly_rate", "DECIMAL(10, 2) DEFAULT NULL");
      await ensureColumnExists(pool, "vehicles", "mixed_hourly_rate", "DECIMAL(10, 2) DEFAULT NULL");
      await ensureColumnExists(pool, "vehicles", "mixed_km_rate", "DECIMAL(10, 4) DEFAULT NULL");
      await ensureColumnExists(pool, "vehicles", "downtime_pricing_mode", "VARCHAR(20) DEFAULT NULL");
      await ensureColumnExists(pool, "vehicles", "wheelchair_surcharge_percent", "DECIMAL(5, 2) NOT NULL DEFAULT 30.00");
      await ensureColumnExists(pool, "vehicles", "wheelchair_surcharge_base", "VARCHAR(20) NOT NULL DEFAULT 'base_only'");
      await ensureColumnExists(pool, "vehicles", "extra_suitcase_fee", "DECIMAL(10, 2) NOT NULL DEFAULT 5.00");
      await ensureColumnExists(pool, "vehicles", "margin_percent", "DECIMAL(5, 2) NOT NULL DEFAULT 0.00");
      await ensureColumnExists(pool, "vehicles", "vat_percent", "DECIMAL(5, 2) NOT NULL DEFAULT 0.00");
      await ensureColumnExists(pool, "vehicles", "tolls_and_parking", "DECIMAL(10, 2) NOT NULL DEFAULT 0.00");
      await ensureColumnExists(pool, "vehicles", "observatorio_tier", "VARCHAR(40) DEFAULT NULL");
      await ensureColumnExists(pool, "vehicles", "observatorio_scenario", "VARCHAR(40) DEFAULT NULL");
      await ensureColumnExists(pool, "bookings", "duration_hours", "DECIMAL(10, 2) NOT NULL DEFAULT 0.00");
      await ensureColumnExists(pool, "bookings", "pricing_mode", "VARCHAR(20) NOT NULL DEFAULT 'per_km'");
      await ensureColumnExists(pool, "bookings", "hourly_rate", "DECIMAL(10, 2) NOT NULL DEFAULT 0.00");
      await ensureColumnExists(pool, "bookings", "mixed_km_rate", "DECIMAL(10, 4) NOT NULL DEFAULT 0.0000");
      await ensureColumnExists(pool, "bookings", "wheelchair_surcharge_percent", "DECIMAL(5, 2) NOT NULL DEFAULT 30.00");
      await ensureColumnExists(pool, "bookings", "wheelchair_surcharge", "DECIMAL(10, 2) NOT NULL DEFAULT 0.00");
      await ensureColumnExists(pool, "bookings", "extra_suitcase_fee", "DECIMAL(10, 2) NOT NULL DEFAULT 5.00");
      await ensureColumnExists(pool, "bookings", "extra_suitcase_charge", "DECIMAL(10, 2) NOT NULL DEFAULT 0.00");
      await ensureColumnExists(pool, "bookings", "tolls_and_parking", "DECIMAL(10, 2) NOT NULL DEFAULT 0.00");
      await ensureColumnExists(pool, "bookings", "margin_percent", "DECIMAL(5, 2) NOT NULL DEFAULT 0.00");
      await ensureColumnExists(pool, "bookings", "margin_amount", "DECIMAL(10, 2) NOT NULL DEFAULT 0.00");
      await ensureColumnExists(pool, "bookings", "subtotal_ex_vat", "DECIMAL(10, 2) NOT NULL DEFAULT 0.00");
      await ensureColumnExists(pool, "bookings", "vat_percent", "DECIMAL(5, 2) NOT NULL DEFAULT 0.00");
      await ensureColumnExists(pool, "bookings", "vat_amount", "DECIMAL(10, 2) NOT NULL DEFAULT 0.00");
      await ensureColumnExists(pool, "pricing_settings", "depot_enabled", "BOOLEAN NOT NULL DEFAULT TRUE");
      await ensureColumnExists(pool, "pricing_settings", "depot_address", "VARCHAR(500) NOT NULL DEFAULT 'Parking - Valencia'");
      await ensureColumnExists(pool, "pricing_settings", "depot_lat", "DECIMAL(10, 7) DEFAULT 39.4408610");
      await ensureColumnExists(pool, "pricing_settings", "depot_lng", "DECIMAL(10, 7) DEFAULT -0.4245050");
      await ensureColumnExists(pool, "pricing_settings", "one_way_deadhead_outbound", "BOOLEAN NOT NULL DEFAULT TRUE");
      await ensureColumnExists(pool, "pricing_settings", "one_way_deadhead_return", "BOOLEAN NOT NULL DEFAULT FALSE");
      await ensureColumnExists(pool, "pricing_settings", "return_deadhead_outbound", "BOOLEAN NOT NULL DEFAULT TRUE");
      await ensureColumnExists(pool, "pricing_settings", "return_deadhead_return", "BOOLEAN NOT NULL DEFAULT FALSE");
      await ensureColumnExists(pool, "bookings", "depot_address", "VARCHAR(500) DEFAULT NULL");
      await ensureColumnExists(pool, "bookings", "deadhead_outbound_km", "DECIMAL(10, 2) NOT NULL DEFAULT 0.00");
      await ensureColumnExists(pool, "bookings", "deadhead_return_km", "DECIMAL(10, 2) NOT NULL DEFAULT 0.00");
      await ensureColumnExists(pool, "bookings", "deadhead_km", "DECIMAL(10, 2) NOT NULL DEFAULT 0.00");
      await ensureColumnExists(pool, "bookings", "deadhead_duration_hours", "DECIMAL(10, 2) NOT NULL DEFAULT 0.00");
      await ensureColumnExists(pool, "bookings", "deadhead_charge", "DECIMAL(10, 2) NOT NULL DEFAULT 0.00");
      await ensureColumnExists(pool, "bookings", "payment_status", "VARCHAR(30) NOT NULL DEFAULT 'unpaid'");
      await ensureIndexExists(pool, "bookings", "idx_bookings_customer_id", "`customer_id`");
      await ensureIndexExists(pool, "bookings", "idx_bookings_vehicle_id", "`vehicle_id`");
      await ensureIndexExists(pool, "bookings", "idx_bookings_status_created", "`status`, `created_at`");
      await ensureIndexExists(pool, "vehicle_availability", "idx_availability_vehicle_dates", "`vehicle_id`, `start_date`, `end_date`");
      await ensureIndexExists(pool, "email_logs", "idx_email_logs_booking_id", "`booking_id`");
    })().catch((err) => {
      schemaReadyPromise = null;
      throw err;
    });
  }
  return schemaReadyPromise;
}
async function closeDatabasePool() {
  if (poolInstance) {
    const p = poolInstance;
    poolInstance = null;
    dbInstance = null;
    schemaReadyPromise = null;
    await p.end();
  }
}
function parseJsonStringArray(value) {
  if (Array.isArray(value)) {
    return value.filter((item) => typeof item === "string");
  }
  if (typeof value === "string" && value.trim()) {
    try {
      const parsed = JSON.parse(value);
      if (Array.isArray(parsed)) {
        return parsed.filter((item) => typeof item === "string");
      }
    } catch {
      return [];
    }
  }
  return [];
}
function parseJsonObject(value) {
  if (value && typeof value === "object" && !Array.isArray(value)) {
    return value;
  }
  if (typeof value === "string" && value.trim()) {
    try {
      const parsed = JSON.parse(value);
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
        return parsed;
      }
    } catch {
      return null;
    }
  }
  return null;
}
async function checkMysqlHealth() {
  try {
    const pool = getPool();
    await pool.query("SELECT 1");
    return { ok: true };
  } catch (err) {
    const e = err;
    console.error("[health] MySQL check failed:", e?.code || "UNKNOWN", e?.message || err);
    return {
      ok: false,
      code: e?.code || "UNKNOWN_DB_ERROR",
      ...Array.isArray(e?.missingEnv) && e.missingEnv.length > 0 ? { missingEnv: e.missingEnv } : {}
    };
  }
}
var users2 = users;
var customers2 = customers;
var vehicles2 = vehicles;
var pricingSettings2 = pricingSettings;
var bookings2 = bookings;
var quotations2 = quotations;
var vehicleAvailability2 = vehicleAvailability;
var emailLogs2 = emailLogs;
var payments2 = payments;
var paymentRefunds2 = paymentRefunds;
var stripeWebhookEvents2 = stripeWebhookEvents;

// src/db/seed.ts
import crypto from "node:crypto";
import { count, eq } from "drizzle-orm";
function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, salt, 64).toString("hex");
  return `scrypt:${salt}:${hash}`;
}
function verifyPassword(password, stored) {
  const parts = stored.split(":");
  if (parts.length !== 3 || parts[0] !== "scrypt") return false;
  const [, salt, originalHash] = parts;
  const derived = crypto.scryptSync(password, salt, 64);
  const original = Buffer.from(originalHash, "hex");
  if (derived.length !== original.length) return false;
  return crypto.timingSafeEqual(derived, original);
}
var INITIAL_FLEET = [
  {
    name: "VIP Executive 40",
    category: "VIP Bus",
    seats: 40,
    luggageCapacity: null,
    transmission: "Manual",
    doors: 2,
    description: "VIP 40-seat private coach from the AUTOCARES REHENE fleet.",
    features: JSON.stringify(["40 seats", "Manual transmission", "2 doors"]),
    mainPhoto: "/assets/fleet/vip-40.jpg",
    photos: JSON.stringify(["/assets/fleet/vip-40.jpg"]),
    downtimeFee: "400.00",
    enabled: true,
    sortOrder: 1
  },
  {
    name: "VIP Executive 49",
    category: "VIP Bus",
    seats: 49,
    luggageCapacity: null,
    transmission: "Manual",
    doors: 2,
    description: "VIP 49-seat private coach from the AUTOCARES REHENE fleet.",
    features: JSON.stringify(["49 seats", "Manual transmission", "2 doors"]),
    mainPhoto: "/assets/fleet/vip-49.avif",
    photos: JSON.stringify(["/assets/fleet/vip-49.avif"]),
    downtimeFee: "400.00",
    enabled: true,
    sortOrder: 2
  },
  {
    name: "MAN 53 Places",
    category: "MAN BUS",
    seats: 53,
    luggageCapacity: null,
    transmission: "Automatic",
    doors: 2,
    description: "MAN 53-seat touring coach from the AUTOCARES REHENE fleet.",
    features: JSON.stringify(["53 seats", "Automatic transmission", "2 doors"]),
    mainPhoto: "/assets/fleet/man-53.jpg",
    photos: JSON.stringify(["/assets/fleet/man-53.jpg"]),
    downtimeFee: "400.00",
    enabled: true,
    sortOrder: 3
  },
  {
    name: "Bus 59 Places",
    category: "MAN BUS",
    seats: 59,
    luggageCapacity: null,
    transmission: "Automatic",
    doors: 2,
    description: "MAN 59-seat high-capacity coach from the AUTOCARES REHENE fleet.",
    features: JSON.stringify(["59 seats", "Automatic transmission", "2 doors"]),
    mainPhoto: "/assets/fleet/man-59.jpg",
    photos: JSON.stringify(["/assets/fleet/man-59.jpg"]),
    downtimeFee: "400.00",
    enabled: true,
    sortOrder: 4
  },
  {
    name: "Bus 63 Pax",
    category: "MAN BUS",
    seats: 63,
    luggageCapacity: null,
    transmission: "Automatic",
    doors: 2,
    description: "MAN 63-passenger executive coach from the AUTOCARES REHENE fleet.",
    features: JSON.stringify(["63 seats", "Automatic transmission", "2 doors"]),
    mainPhoto: "/assets/fleet/man-63.webp",
    photos: JSON.stringify(["/assets/fleet/man-63.webp"]),
    downtimeFee: "400.00",
    enabled: true,
    sortOrder: 5
  },
  {
    name: "Double-Decker bus with 77 seats",
    category: "Double-Decker",
    seats: 77,
    luggageCapacity: null,
    transmission: "Automatic",
    doors: 2,
    description: "Double-Decker 77-seat touring coach from the AUTOCARES REHENE fleet.",
    features: JSON.stringify(["77 seats", "Double-Decker", "Automatic transmission", "2 doors"]),
    mainPhoto: "/assets/fleet/double-decker-77.webp",
    photos: JSON.stringify(["/assets/fleet/double-decker-77.webp"]),
    downtimeFee: "400.00",
    enabled: true,
    sortOrder: 6
  },
  {
    name: "Double-Decker bus with 89 seats",
    category: "Double-Decker",
    seats: 89,
    luggageCapacity: null,
    transmission: "Automatic",
    doors: 2,
    description: "Double-Decker 89-seat grand coach from the AUTOCARES REHENE fleet.",
    features: JSON.stringify(["89 seats", "Double-Decker", "Automatic transmission", "2 doors"]),
    mainPhoto: "/assets/fleet/double-decker-89.webp",
    photos: JSON.stringify(["/assets/fleet/double-decker-89.webp"]),
    downtimeFee: "400.00",
    enabled: true,
    sortOrder: 7
  },
  {
    name: "AYATS 93 Places",
    category: "AYATS BUS",
    seats: 93,
    luggageCapacity: null,
    transmission: "Automatic",
    doors: 2,
    description: "AYATS 93-seat flagship double-decker coach from the AUTOCARES REHENE fleet.",
    features: JSON.stringify(["93 seats", "AYATS flagship", "Automatic transmission", "2 doors"]),
    mainPhoto: "/assets/fleet/ayats-93.avif",
    photos: JSON.stringify(["/assets/fleet/ayats-93.avif"]),
    downtimeFee: "400.00",
    enabled: true,
    sortOrder: 8
  }
];
var bootstrapPromise = null;
function ensureDatabaseBootstrapped() {
  if (!bootstrapPromise) {
    bootstrapPromise = (async () => {
      await ensureMysqlSchemaReady();
      const [{ value: pricingCount }] = await db.select({ value: count() }).from(pricingSettings2);
      if (Number(pricingCount) === 0) {
        await db.insert(pricingSettings2).values({
          oneWayRatePerKm: "3.00",
          returnRatePerKm: "1.50",
          defaultDowntimeFee: "400.00",
          downtimePricingMode: "fixed",
          valenciaHalfDayDurationHours: 5,
          valenciaHalfDayPrice: "500.00",
          valenciaFullDayDurationHours: 10,
          valenciaFullDayPrice: "1000.00",
          depotEnabled: true,
          depotAddress: "Parking - Valencia",
          depotLat: "39.4408610",
          depotLng: "-0.4245050",
          oneWayDeadheadOutbound: true,
          oneWayDeadheadReturn: false,
          returnDeadheadOutbound: true,
          returnDeadheadReturn: false
        });
      }
      const [{ value: vehicleCount }] = await db.select({ value: count() }).from(vehicles2);
      if (Number(vehicleCount) === 0) {
        await db.insert(vehicles2).values(INITIAL_FLEET);
      }
      const initialEmail = process.env["OWNER_INITIAL_EMAIL"]?.trim().toLowerCase() || "";
      const initialPassword = process.env["OWNER_INITIAL_PASSWORD"] || "";
      if (initialEmail && initialPassword) {
        const [{ value: ownerCount }] = await db.select({ value: count() }).from(users2).where(eq(users2.role, "owner"));
        if (Number(ownerCount) === 0) {
          const existing = await db.select().from(users2).where(eq(users2.email, initialEmail)).limit(1);
          if (existing.length === 0) {
            await db.insert(users2).values({
              email: initialEmail,
              name: "Owner",
              passwordHash: hashPassword(initialPassword),
              role: "owner",
              mustChangePassword: true
            });
            console.log(`[seed] Provisioned initial owner account: ${initialEmail}`);
          }
        }
      }
    })().catch((err) => {
      bootstrapPromise = null;
      throw err;
    });
  }
  return bootstrapPromise;
}

// src/middleware/auth.ts
import crypto2 from "node:crypto";
import { eq as eq2 } from "drizzle-orm";
function resolveSessionSecret() {
  const configured = process.env["SESSION_SECRET"]?.trim();
  if (configured && configured.length >= 32) {
    return configured;
  }
  if (configured && configured.length > 0) {
    console.warn(
      "[auth] SESSION_SECRET is shorter than 32 characters. Use a long random value in production."
    );
    return configured;
  }
  console.warn(
    "[auth] SESSION_SECRET is not set. Using an ephemeral runtime secret \u2014 owner sessions will reset on restart. Set SESSION_SECRET in production."
  );
  return crypto2.randomBytes(32).toString("hex");
}
var SESSION_SECRET = resolveSessionSecret();
var SESSION_TTL_MS = 12 * 60 * 60 * 1e3;
function base64UrlEncode(input) {
  return Buffer.from(input).toString("base64url");
}
function base64UrlDecode(input) {
  return Buffer.from(input, "base64url").toString("utf8");
}
function createOwnerToken(payload) {
  const fullPayload = {
    ...payload,
    exp: Date.now() + SESSION_TTL_MS
  };
  const header = base64UrlEncode(JSON.stringify({ alg: "HS256", typ: "JWT" }));
  const body = base64UrlEncode(JSON.stringify(fullPayload));
  const sig = crypto2.createHmac("sha256", SESSION_SECRET).update(`${header}.${body}`).digest("base64url");
  return `${header}.${body}.${sig}`;
}
function verifyOwnerToken(token) {
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  const [header, body, sig] = parts;
  const expected = crypto2.createHmac("sha256", SESSION_SECRET).update(`${header}.${body}`).digest("base64url");
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !crypto2.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const parsed = JSON.parse(base64UrlDecode(body));
    if (!parsed.exp || Date.now() > parsed.exp) return null;
    if (!Number.isInteger(parsed.userId) || parsed.userId <= 0) return null;
    return parsed;
  } catch {
    return null;
  }
}
async function requireOwnerAuth(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    res.status(401).json({ error: "Unauthorized: Missing authentication token" });
    return;
  }
  const token = authHeader.slice("Bearer ".length).trim();
  if (!token) {
    res.status(401).json({ error: "Unauthorized: Empty authentication token" });
    return;
  }
  const localSession = verifyOwnerToken(token);
  if (!localSession) {
    res.status(401).json({ error: "Unauthorized: Invalid or expired token" });
    return;
  }
  try {
    const [dbUser] = await db.select().from(users2).where(eq2(users2.id, localSession.userId)).limit(1);
    if (!dbUser || dbUser.role !== "owner") {
      res.status(403).json({ error: "Forbidden: Owner account not found" });
      return;
    }
    req.owner = {
      userId: dbUser.id,
      email: dbUser.email,
      role: "owner",
      mustChangePassword: Boolean(dbUser.mustChangePassword),
      authMethod: localSession.authMethod,
      exp: localSession.exp
    };
    next();
  } catch (err) {
    console.error("Owner token DB check failed:", err);
    res.status(503).json({ error: "Authentication verification temporarily unavailable" });
  }
}

// src/server/pdfGenerator.ts
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import PDFDocument from "pdfkit";
var __moduleDir = path.dirname(fileURLToPath(import.meta.url));
function resolveAssetDir(subPath) {
  const candidates = [
    path.resolve(process.cwd(), subPath),
    path.resolve(__moduleDir, "../../", subPath),
    path.resolve(__moduleDir, subPath),
    path.resolve(__moduleDir, "..", subPath)
  ];
  for (const dir of candidates) {
    if (fs.existsSync(dir)) return dir;
  }
  return null;
}
function normalizeLanguage(raw) {
  const code = String(raw ?? "es").trim().toLowerCase().slice(0, 2);
  if (code === "en") return "en";
  if (code === "fr") return "fr";
  return "es";
}
var PDF_LABELS = {
  en: {
    metaTitle: (ref) => `AUTOCARES REHENE Quotation ${ref}`,
    metaSubject: (ref) => `Bus Rental Commercial Quotation ${ref}`,
    proposalTitle: "COMMERCIAL QUOTATION",
    reference: "Quotation Reference",
    date: "Issue Date",
    validFor: "Validity: 14 days from issue date",
    customerSection: "CUSTOMER DETAILS",
    journeySection: "JOURNEY & COACH SPECIFICATION",
    tripType: "Service Type",
    departure: "Departure Location",
    destination: "Destination",
    stops: "Intermediate Stops",
    outboundDate: "Outbound Date & Time",
    returnDate: "Return Date & Time",
    totalDistanceLabel: "Estimated Distance",
    vehicle: "Selected Coach",
    seatsUnit: "seats",
    passengers: "Passengers",
    luggage: "Luggage",
    comments: "Additional Notes",
    pricingSection: "QUOTATION BREAKDOWN (EUR)",
    description: "Description",
    quantity: "Detail / Qty",
    unitPrice: "Rate",
    amount: "Amount (EUR)",
    oneWayTransport: "Base Coach Transportation (One-Way)",
    returnTransport: "Base Coach Transportation (Outbound + Return)",
    mixedTimeComponent: "Mixed Rate \u2014 Time Component",
    mixedDistComponent: "Mixed Rate \u2014 Distance Component",
    deadheadLine: "Positioning from Parking / Depot",
    downtimeCharge: "Bus Downtime / Vehicle Idle Charge",
    valenciaHalfDay: "Valencia City Tour \u2014 Half-Day Package",
    valenciaFullDay: "Valencia City Tour \u2014 Full-Day Package",
    wheelchairLine: (pct) => `Wheelchair Access Surcharge (+${pct}% flat)`,
    extraSuitcaseLine: (unit) => `Extra Suitcase (${unit} each)`,
    tollsLine: "Tolls & Parking",
    subtotalExVatLine: "Subtotal (Excl. VAT)",
    vatLine: (pct) => `VAT (${pct}%)`,
    totalAmountInclVat: "TOTAL QUOTATION AMOUNT (VAT / IVA Included)",
    totalAmountExVat: "TOTAL QUOTATION AMOUNT (VAT / IVA Included)",
    tripTypeNames: {
      one_way: "One-Way Private Coach Transfer",
      return: "Return Private Coach Charter",
      valencia_tour: "Valencia City Tour"
    },
    footerNoteInclVat: "All prices are expressed in Euros (EUR) and include private coach hire with a professional licensed driver (VAT included). Confirmation is subject to fleet availability at booking confirmation.",
    footerNoteExVat: "All prices are expressed in Euros (EUR) and include private coach hire with a professional licensed driver (VAT included). Confirmation is subject to fleet availability at booking confirmation.",
    contactLine: "AUTOCARES REHENE  |  WhatsApp: +34 692 38 01 85  |  Tel: +34 692 38 01 85  |  info@autocaresrehene.com",
    idleDaysSuffix: "idle day(s)",
    kmUnit: "km",
    hoursUnit: "hours",
    perDaySuffix: "/day",
    fixedUnit: "Fixed package",
    flatLabel: (pct) => `${pct}% flat`,
    usersSuffix: "user(s)",
    piecesSuffix: "pc(s)",
    cancellationTitle: "CANCELLATION CONDITIONS",
    cancellationBullets: [
      "\u2022 Cancellation free of charge if notified in writing 72 hours or more in advance of the scheduled departure date and time.",
      "\u2022 With less than 72 hours notice, or in case of client no-show, 100% of the service amount will be invoiced.",
      "\u2022 Changes to date, time, or itinerary are subject to availability and may result in a revised quotation.",
      "\u2022 If Autocares Rehene is unable to provide the service due to force majeure, an alternative service or a full refund of amounts paid will be offered."
    ],
    privacyTitle: "DATA PROTECTION (GDPR)",
    privacyParagraphs: [
      "In accordance with Regulation (EU) 2016/679 (GDPR) and Organic Law 3/2018 (LOPDGDD), the client is informed that personal data will be processed by AUTOCARES REHENE (info@autocaresrehene.com) as data controller for managing this quotation, booking, transport service, and billing.",
      "The legal basis is pre-contractual measures and contract execution (Art. 6.1.b GDPR) and legal obligations. Data is retained for the commercial relationship and statutory periods, and is not disclosed to third parties except for service execution or legal requirements."
    ]
  },
  fr: {
    metaTitle: (ref) => `Devis AUTOCARES REHENE ${ref}`,
    metaSubject: (ref) => `Devis Commercial Location Autocar ${ref}`,
    proposalTitle: "DEVIS COMMERCIAL",
    reference: "R\xE9f\xE9rence du Devis",
    date: "Date d\u2019\xE9mission",
    validFor: "Validit\xE9 : 14 jours \xE0 compter de l\u2019\xE9mission",
    customerSection: "COORDONN\xC9ES CLIENT",
    journeySection: "ITIN\xC9RAIRE & AUTOCAR S\xC9LECTIONN\xC9",
    tripType: "Type de Service",
    departure: "Lieu de d\xE9part",
    destination: "Destination",
    stops: "Arr\xEAts interm\xE9diaires",
    outboundDate: "Date et heure aller",
    returnDate: "Date et heure retour",
    totalDistanceLabel: "Distance estim\xE9e",
    vehicle: "Autocar s\xE9lectionn\xE9",
    seatsUnit: "places",
    passengers: "Passagers",
    luggage: "Bagages",
    comments: "Remarques",
    pricingSection: "D\xC9TAIL TARIFAIRE (EUR)",
    description: "Prestation",
    quantity: "D\xE9tail / Qt\xE9",
    unitPrice: "Tarif",
    amount: "Montant (EUR)",
    oneWayTransport: "Transport en Autocar Priv\xE9 (Aller Simple)",
    returnTransport: "Transport en Autocar Priv\xE9 (Aller + Retour)",
    mixedTimeComponent: "Tarif Mixte \u2014 Part Horaire",
    mixedDistComponent: "Tarif Mixte \u2014 Part Kilom\xE9trique",
    deadheadLine: "Mise en place depuis le Parking",
    downtimeCharge: "Frais d\u2019Immobilisation du V\xE9hicule",
    valenciaHalfDay: "Visite de Valence \u2014 Forfait Demi-Journ\xE9e",
    valenciaFullDay: "Visite de Valence \u2014 Forfait Journ\xE9e Compl\xE8te",
    wheelchairLine: (pct) => `Suppl\xE9ment Fauteuil Roulant (+${pct}% forfait)`,
    extraSuitcaseLine: (unit) => `Bagages Suppl\xE9mentaires (${unit}/u.)`,
    tollsLine: "P\xE9ages et Stationnement",
    subtotalExVatLine: "Sous-total (HT)",
    vatLine: (pct) => `TVA (${pct}%)`,
    totalAmountInclVat: "MONTANT TOTAL DU DEVIS (IVA incluido)",
    totalAmountExVat: "MONTANT TOTAL DU DEVIS (IVA incluido)",
    tripTypeNames: {
      one_way: "Transfert Priv\xE9 Aller Simple",
      return: "Location d\u2019Autocar Aller-Retour",
      valencia_tour: "Visite de Valence"
    },
    footerNoteInclVat: "Tous les tarifs sont exprim\xE9s en Euros (EUR) et incluent l\u2019autocar priv\xE9 avec chauffeur professionnel (IVA incluido). Confirmation sous r\xE9serve de disponibilit\xE9 lors de la validation.",
    footerNoteExVat: "Tous les tarifs sont exprim\xE9s en Euros (EUR) et incluent l\u2019autocar priv\xE9 avec chauffeur professionnel (IVA incluido). Confirmation sous r\xE9serve de disponibilit\xE9 lors de la validation.",
    contactLine: "AUTOCARES REHENE  |  WhatsApp : +34 692 38 01 85  |  T\xE9l : +34 692 38 01 85  |  info@autocaresrehene.com",
    idleDaysSuffix: "jour(s) immo.",
    kmUnit: "km",
    hoursUnit: "heures",
    perDaySuffix: "/jour",
    fixedUnit: "Forfait fixe",
    flatLabel: (pct) => `${pct}% forfait`,
    usersSuffix: "pers.",
    piecesSuffix: "u.",
    cancellationTitle: "CONDITIONS D\u2019ANNULATION",
    cancellationBullets: [
      "\u2022 Annulation sans frais si notifi\xE9e par \xE9crit 72 heures ou plus avant la date et l\u2019heure de d\xE9part.",
      "\u2022 Avec moins de 72 heures de pr\xE9avis, ou en cas de non-pr\xE9sentation, 100 % du montant sera factur\xE9.",
      "\u2022 Les modifications de date, d\u2019horaire ou d\u2019itin\xE9raire sont sujettes \xE0 disponibilit\xE9 et nouveau devis.",
      "\u2022 Si Autocares Rehene ne peut ex\xE9cuter le service par force majeure, un service alternatif ou un remboursement int\xE9gral sera offert."
    ],
    privacyTitle: "PROTECTION DES DONN\xC9ES (RGPD)",
    privacyParagraphs: [
      "Conform\xE9ment au RGPD, vos donn\xE9es personnelles sont trait\xE9es par AUTOCARES REHENE (info@autocaresrehene.com) pour la gestion de ce devis, de la r\xE9servation et de la facturation du transport.",
      "La base l\xE9gale est l\u2019ex\xE9cution du contrat et les obligations l\xE9gales. Les donn\xE9es sont conserv\xE9es pendant la dur\xE9e de la relation commerciale."
    ]
  },
  es: {
    metaTitle: (ref) => `Presupuesto AUTOCARES REHENE ${ref}`,
    metaSubject: (ref) => `Presupuesto Comercial Alquiler Autocar ${ref}`,
    proposalTitle: "PRESUPUESTO COMERCIAL",
    reference: "Referencia",
    date: "Fecha de emisi\xF3n",
    validFor: "Validez: 14 d\xEDas desde la fecha de emisi\xF3n",
    customerSection: "DATOS DEL CLIENTE",
    journeySection: "ITINERARIO Y AUTOCAR SELECCIONADO",
    tripType: "Tipo de Servicio",
    departure: "Lugar de salida",
    destination: "Destino",
    stops: "Paradas intermedias",
    outboundDate: "Fecha y hora de salida",
    returnDate: "Fecha y hora de regreso",
    totalDistanceLabel: "Distancia estimada",
    vehicle: "Autocar seleccionado",
    seatsUnit: "plazas",
    passengers: "Pasajeros",
    luggage: "Equipaje",
    comments: "Observaciones",
    pricingSection: "DESGLOSE ECON\xD3MICO (EUR)",
    description: "Concepto",
    quantity: "Detalle / Cant.",
    unitPrice: "Tarifa",
    amount: "Importe (EUR)",
    oneWayTransport: "Transporte Privado en Autocar (Solo Ida)",
    returnTransport: "Transporte Privado en Autocar (Ida + Vuelta)",
    mixedTimeComponent: "Tarifa Mixta \u2014 Componente Hora",
    mixedDistComponent: "Tarifa Mixta \u2014 Componente Distancia",
    deadheadLine: "Desplazamiento desde Parking",
    downtimeCharge: "Cargo por Inactividad / Estancia del Bus",
    valenciaHalfDay: "Tour por Valencia \u2014 Paquete Medio D\xEDa",
    valenciaFullDay: "Tour por Valencia \u2014 Paquete D\xEDa Completo",
    wheelchairLine: (pct) => `Recargo Silla de Ruedas (+${pct}% fijo)`,
    extraSuitcaseLine: (unit) => `Maletas Extra (${unit}/u.)`,
    tollsLine: "Peajes y Aparcamiento",
    subtotalExVatLine: "Subtotal (sin IVA)",
    vatLine: (pct) => `IVA (${pct}%)`,
    totalAmountInclVat: "IMPORTE TOTAL DEL PRESUPUESTO (IVA incluido)",
    totalAmountExVat: "IMPORTE TOTAL DEL PRESUPUESTO (IVA incluido)",
    tripTypeNames: {
      one_way: "Traslado Privado Solo Ida",
      return: "Servicio Privado Ida y Vuelta",
      valencia_tour: "Tour por Valencia"
    },
    footerNoteInclVat: "Todos los importes est\xE1n expresados en Euros (EUR) e incluyen autocar privado con conductor profesional (IVA incluido). Confirmaci\xF3n sujeta a disponibilidad de flota.",
    footerNoteExVat: "Todos los importes est\xE1n expresados en Euros (EUR) e incluyen autocar privado con conductor profesional (IVA incluido). Confirmaci\xF3n sujeta a disponibilidad de flota.",
    contactLine: "AUTOCARES REHENE  |  WhatsApp: +34 692 38 01 85  |  Tel: +34 692 38 01 85  |  info@autocaresrehene.com",
    idleDaysSuffix: "d\xEDa(s) de estancia",
    kmUnit: "km",
    hoursUnit: "horas",
    perDaySuffix: "/d\xEDa",
    fixedUnit: "Tarifa fija",
    flatLabel: (pct) => `${pct}% fijo`,
    usersSuffix: "usuario(s)",
    piecesSuffix: "ud(s).",
    cancellationTitle: "CONDICIONES DE CANCELACI\xD3N",
    cancellationBullets: [
      "\u2022 Cancelaci\xF3n sin coste si se comunica por escrito con 72 horas o m\xE1s de antelaci\xF3n a la fecha y hora de salida.",
      "\u2022 Con menos de 72 horas de antelaci\xF3n, o en caso de no presentaci\xF3n del cliente, se facturar\xE1 el 100 % del importe.",
      "\u2022 Los cambios de fecha, horario o itinerario quedan sujetos a disponibilidad y nuevo presupuesto.",
      "\u2022 Si Autocares Rehene no pudiera prestar el servicio por fuerza mayor, ofrecer\xE1 alternativa o reembolso \xEDntegro."
    ],
    privacyTitle: "PROTECCI\xD3N DE DATOS",
    privacyParagraphs: [
      "De conformidad con el RGPD y LOPDGDD, sus datos personales ser\xE1n tratados por AUTOCARES REHENE (info@autocaresrehene.com) para gestionar este presupuesto, la reserva y la facturaci\xF3n.",
      "La base legal es la ejecuci\xF3n del contrato y obligaciones legales. Los datos se conservan durante la relaci\xF3n comercial y plazos legales."
    ]
  }
};
function fmtEur(n) {
  return `\u20AC${Number(n).toLocaleString("en-IE", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  })}`;
}
function formatDateDDMMYYYY(dateStr) {
  if (!dateStr) return "";
  const parts = dateStr.split("-");
  if (parts.length === 3) {
    const [year, month, day] = parts;
    return `${day}-${month}-${year}`;
  }
  return dateStr;
}
async function generateQuotationPdfBuffer(snapshot, payment) {
  const lang = normalizeLanguage(snapshot.language);
  const L = PDF_LABELS[lang];
  const hasVatBreakdown = Number(snapshot.vatPercent || 0) > 0;
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({
      size: "A4",
      margins: { top: 28, left: 32, right: 32, bottom: 16 },
      info: {
        Title: L.metaTitle(snapshot.reference),
        Author: "AUTOCARES REHENE",
        Subject: L.metaSubject(snapshot.reference)
      }
    });
    const chunks = [];
    doc.on("data", (chunk) => chunks.push(chunk));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);
    const fontsDir = resolveAssetDir("public/assets/fonts") || path.resolve(process.cwd(), "public/assets/fonts");
    const poppinsRegularPath = path.join(fontsDir, "Poppins-Regular.ttf");
    const poppinsMediumPath = path.join(fontsDir, "Poppins-Medium.ttf");
    const poppinsSemiBoldPath = path.join(fontsDir, "Poppins-SemiBold.ttf");
    const poppinsBoldPath = path.join(fontsDir, "Poppins-Bold.ttf");
    const hasPoppins = fs.existsSync(poppinsRegularPath) && fs.existsSync(poppinsSemiBoldPath) && fs.existsSync(poppinsBoldPath);
    if (hasPoppins) {
      doc.registerFont("Poppins", poppinsRegularPath);
      doc.registerFont(
        "Poppins-Medium",
        fs.existsSync(poppinsMediumPath) ? poppinsMediumPath : poppinsRegularPath
      );
      doc.registerFont("Poppins-SemiBold", poppinsSemiBoldPath);
      doc.registerFont("Poppins-Bold", poppinsBoldPath);
    }
    const fontRegular = hasPoppins ? "Poppins" : "Helvetica";
    const fontMedium = hasPoppins ? "Poppins-Medium" : "Helvetica";
    const fontSemiBold = hasPoppins ? "Poppins-SemiBold" : "Helvetica-Bold";
    const fontBold = hasPoppins ? "Poppins-Bold" : "Helvetica-Bold";
    const pageWidth = doc.page.width;
    const contentWidth = pageWidth - 64;
    const orange = "#FF5C00";
    const black = "#0D0D0F";
    const charcoal = "#4B5563";
    const border = "#E5E7EB";
    const lightBg = "#F8F9FB";
    doc.rect(0, 0, pageWidth, 5).fill(orange);
    const logoPath = resolveAssetDir("public/assets/aistudio/autocares_rehene_png_1483a4bb.png");
    if (logoPath) {
      doc.image(logoPath, 32, 22, { width: 160 });
    } else {
      doc.font(fontBold).fontSize(17).fillColor(black).text("AUTOCARES REHENE", 32, 26);
    }
    doc.font(fontBold).fontSize(13).fillColor(black).text(L.proposalTitle, 32, 20, { width: contentWidth, align: "right" });
    doc.font(fontSemiBold).fontSize(9.5).fillColor(orange).text(`${L.reference}: ${snapshot.reference}`, 32, 38, {
      width: contentWidth,
      align: "right"
    });
    doc.font(fontRegular).fontSize(8).fillColor(charcoal).text(`${L.date}: ${formatDateDDMMYYYY(snapshot.quotationDate)}`, 32, 52, {
      width: contentWidth,
      align: "right"
    }).text(L.validFor, 32, 64, { width: contentWidth, align: "right" });
    doc.moveTo(32, 82).lineTo(pageWidth - 32, 82).lineWidth(1).strokeColor(border).stroke();
    let y = 92;
    const colGap = 16;
    const colW = (contentWidth - colGap) / 2;
    doc.roundedRect(32, y, colW, 95, 5).fillAndStroke(lightBg, border);
    doc.font(fontSemiBold).fontSize(7.5).fillColor(orange).text(L.customerSection, 42, y + 9);
    doc.font(fontBold).fontSize(10).fillColor(black).text(snapshot.customer.fullName, 42, y + 22, { width: colW - 20 });
    let cy = y + 38;
    doc.font(fontRegular).fontSize(8.2).fillColor(charcoal);
    if (snapshot.customer.companyName) {
      doc.text(snapshot.customer.companyName, 42, cy, { width: colW - 20 });
      cy += 12;
    }
    doc.text(snapshot.customer.email, 42, cy, { width: colW - 20 });
    cy += 12;
    doc.text(snapshot.customer.phone, 42, cy, { width: colW - 20 });
    const rightX = 32 + colW + colGap;
    doc.roundedRect(rightX, y, colW, 95, 5).fillAndStroke(lightBg, border);
    doc.font(fontSemiBold).fontSize(7.5).fillColor(orange).text(L.vehicle.toUpperCase(), rightX + 10, y + 9);
    doc.font(fontBold).fontSize(10).fillColor(black).text(snapshot.vehicleName, rightX + 10, y + 22, { width: colW - 20 });
    doc.font(fontRegular).fontSize(8.2).fillColor(charcoal).text(
      `${snapshot.vehicleCategory} \xB7 ${snapshot.vehicleSeats} ${L.seatsUnit}`,
      rightX + 10,
      y + 38,
      { width: colW - 20 }
    ).text(
      `${L.passengers}: ${snapshot.passengers}`,
      rightX + 10,
      y + 53,
      { width: colW - 20 }
    ).text(
      `${L.tripType}: ${L.tripTypeNames[snapshot.tripType] || snapshot.tripType}`,
      rightX + 10,
      y + 68,
      { width: colW - 20 }
    );
    y = 200;
    doc.font(fontSemiBold).fontSize(8).fillColor(orange).text(L.journeySection, 32, y);
    y += 14;
    const rows = [
      [L.departure, snapshot.departureLocation]
    ];
    if (snapshot.destination && snapshot.destination.trim()) {
      rows.push([L.destination, snapshot.destination]);
    }
    if (snapshot.intermediateStops && snapshot.intermediateStops.length > 0) {
      rows.push([L.stops, snapshot.intermediateStops.join(" -> ")]);
    }
    rows.push([L.outboundDate, `${formatDateDDMMYYYY(snapshot.outboundDate)}  ${snapshot.outboundTime}`]);
    if (snapshot.tripType === "return" && snapshot.returnDate) {
      rows.push([
        L.returnDate,
        `${formatDateDDMMYYYY(snapshot.returnDate)}${snapshot.returnTime ? `  ${snapshot.returnTime}` : ""}`
      ]);
    }
    if (snapshot.tripType !== "valencia_tour") {
      const distDetail = snapshot.tripType === "return" ? `${snapshot.totalDistanceKm.toFixed(1)} ${L.kmUnit} (${snapshot.outboundDistanceKm.toFixed(1)} + ${snapshot.returnDistanceKm.toFixed(1)} ${L.kmUnit})` : `${snapshot.totalDistanceKm.toFixed(1)} ${L.kmUnit}`;
      rows.push([L.totalDistanceLabel, distDetail]);
    }
    if (snapshot.comments && snapshot.comments.trim()) {
      rows.push([L.comments, snapshot.comments.trim()]);
    }
    for (const [label, value] of rows) {
      doc.font(fontSemiBold).fontSize(8).fillColor(charcoal).text(label, 32, y, { width: 140 });
      doc.font(fontRegular).fontSize(8.2).fillColor(black).text(value, 180, y, { width: contentWidth - 148 });
      const textHeight = doc.heightOfString(value, { width: contentWidth - 148 });
      y += Math.max(14, Math.min(textHeight + 3, 34));
    }
    y += 8;
    doc.font(fontSemiBold).fontSize(8).fillColor(orange).text(L.pricingSection, 32, y);
    y += 14;
    doc.rect(32, y, contentWidth, 22).fill(black);
    doc.font(fontSemiBold).fontSize(7.8).fillColor("#FFFFFF");
    doc.text(L.description, 40, y + 6, { width: 220, lineBreak: false });
    doc.text(L.quantity, 275, y + 6, { width: 90, lineBreak: false });
    doc.text(L.unitPrice, 375, y + 6, { width: 70, align: "right", lineBreak: false });
    doc.text(L.amount, 455, y + 6, { width: contentWidth - 431, align: "right", lineBreak: false });
    y += 22;
    const lineItems = [];
    if (snapshot.tripType === "valencia_tour") {
      const isFull = snapshot.tourPackage === "full_day";
      lineItems.push({
        desc: isFull ? L.valenciaFullDay : L.valenciaHalfDay,
        qty: `${snapshot.tourDurationHours ?? (isFull ? 10 : 5)} ${L.hoursUnit}`,
        rate: L.fixedUnit,
        amount: snapshot.fixedTourPrice ?? snapshot.basePrice ?? snapshot.totalAmount
      });
    } else if (snapshot.pricingMode === "per_hour" && snapshot.hourlyRate > 0) {
      lineItems.push({
        desc: snapshot.tripType === "return" ? L.returnTransport : L.oneWayTransport,
        qty: `${Number(snapshot.durationHours || 0).toFixed(1)} ${L.hoursUnit}`,
        rate: `${fmtEur(snapshot.hourlyRate)}/h`,
        amount: snapshot.basePrice
      });
    } else if (snapshot.pricingMode === "mixed" && (snapshot.hourlyRate > 0 || snapshot.mixedKmRate > 0)) {
      const hCost = Number(snapshot.durationHours || 0) * Number(snapshot.hourlyRate || 0);
      const kmCost = Number(snapshot.totalDistanceKm || 0) * Number(snapshot.mixedKmRate || 0);
      lineItems.push({
        desc: L.mixedTimeComponent,
        qty: `${Number(snapshot.durationHours || 0).toFixed(1)} ${L.hoursUnit}`,
        rate: `${fmtEur(snapshot.hourlyRate)}/h`,
        amount: hCost
      });
      lineItems.push({
        desc: L.mixedDistComponent,
        qty: `${snapshot.totalDistanceKm.toFixed(1)} ${L.kmUnit}`,
        rate: `\u20AC${Number(snapshot.mixedKmRate).toFixed(4)}/${L.kmUnit}`,
        amount: kmCost
      });
    } else if (snapshot.tripType === "one_way") {
      lineItems.push({
        desc: L.oneWayTransport,
        qty: `${snapshot.totalDistanceKm.toFixed(1)} ${L.kmUnit}`,
        rate: `${fmtEur(snapshot.ratePerKm)}/${L.kmUnit}`,
        amount: snapshot.basePrice
      });
    } else {
      lineItems.push({
        desc: L.returnTransport,
        qty: `${snapshot.totalDistanceKm.toFixed(1)} ${L.kmUnit}`,
        rate: `${fmtEur(snapshot.ratePerKm)}/${L.kmUnit}`,
        amount: snapshot.basePrice
      });
    }
    if (Number(snapshot.deadheadKm || 0) > 0 && Number(snapshot.deadheadCharge || 0) > 0) {
      const dhRate = snapshot.pricingMode === "per_hour" && snapshot.hourlyRate > 0 ? `${fmtEur(snapshot.hourlyRate)}/h` : snapshot.pricingMode === "mixed" ? L.fixedUnit : `${fmtEur(snapshot.ratePerKm)}/${L.kmUnit}`;
      lineItems.push({
        desc: L.deadheadLine,
        qty: `${Number(snapshot.deadheadKm).toFixed(1)} ${L.kmUnit}`,
        rate: dhRate,
        amount: Number(snapshot.deadheadCharge)
      });
    }
    if (snapshot.tripType === "return" && (snapshot.downtimeCharge > 0 || snapshot.idleDays > 0)) {
      const dtDetail = snapshot.idleDays > 0 ? `${snapshot.idleDays} ${L.idleDaysSuffix}` : L.fixedUnit;
      lineItems.push({
        desc: L.downtimeCharge,
        qty: dtDetail,
        rate: snapshot.downtimePricingMode === "per_idle_day" && snapshot.idleDays > 0 ? `${fmtEur(snapshot.downtimeCharge / snapshot.idleDays)}${L.perDaySuffix}` : L.fixedUnit,
        amount: snapshot.downtimeCharge
      });
    }
    if (snapshot.wheelchairCount > 0 && (snapshot.wheelchairSurcharge > 0 || (snapshot.wheelchairSurchargePercent ?? 30) > 0)) {
      const wcPct = Number(snapshot.wheelchairSurchargePercent ?? 30);
      const wcTarget = snapshot.wheelchairSurchargeBase === "total" ? snapshot.basePrice + snapshot.downtimeCharge : snapshot.basePrice;
      const flatWcAmount = snapshot.wheelchairSurcharge > 0 ? snapshot.wheelchairSurcharge : Math.round(wcTarget * (wcPct / 100) * 100) / 100;
      lineItems.push({
        desc: L.wheelchairLine(wcPct),
        qty: `${snapshot.wheelchairCount} ${L.usersSuffix}`,
        rate: L.flatLabel(wcPct),
        amount: flatWcAmount
      });
    }
    if (snapshot.extraSuitcaseCount > 0) {
      const scUnit = Number(snapshot.extraSuitcaseFee ?? 5);
      lineItems.push({
        desc: L.extraSuitcaseLine(fmtEur(scUnit)),
        qty: `${snapshot.extraSuitcaseCount} ${L.piecesSuffix}`,
        rate: `${fmtEur(scUnit)}/${lang === "en" ? "pc" : L.piecesSuffix}`,
        amount: snapshot.extraSuitcaseCharge || snapshot.extraSuitcaseCount * scUnit
      });
    }
    if (Number(snapshot.tollsAndParking || 0) > 0) {
      lineItems.push({
        desc: L.tollsLine,
        qty: L.fixedUnit,
        rate: L.fixedUnit,
        amount: Number(snapshot.tollsAndParking)
      });
    }
    if (hasVatBreakdown) {
      lineItems.push({
        desc: L.subtotalExVatLine,
        qty: "\u2014",
        rate: "\u2014",
        amount: Number(snapshot.subtotalExVat || 0)
      });
      lineItems.push({
        desc: L.vatLine(Number(snapshot.vatPercent)),
        qty: `${snapshot.vatPercent}%`,
        rate: `${snapshot.vatPercent}%`,
        amount: Number(snapshot.vatAmount || 0)
      });
    }
    const rowH = lineItems.length >= 6 ? 16 : lineItems.length >= 4 ? 18 : lineItems.length > 2 ? 20 : 24;
    const cellFontSize = lineItems.length >= 6 ? 7.4 : 8.1;
    const cellOffsetY = rowH <= 16 ? 4 : rowH <= 18 ? 4.5 : rowH <= 20 ? 5 : 7;
    lineItems.forEach((item, idx) => {
      if (idx % 2 === 1) {
        doc.rect(32, y, contentWidth, rowH).fill(lightBg);
      }
      doc.font(fontMedium).fontSize(cellFontSize).fillColor(black);
      doc.text(item.desc, 40, y + cellOffsetY, { width: 225, lineBreak: false });
      doc.font(fontRegular).fillColor(charcoal).text(item.qty, 275, y + cellOffsetY, { width: 90, lineBreak: false });
      doc.text(item.rate, 375, y + cellOffsetY, { width: 70, align: "right", lineBreak: false });
      doc.font(fontBold).fillColor(black).text(fmtEur(item.amount), 455, y + cellOffsetY, {
        width: contentWidth - 431,
        align: "right",
        lineBreak: false
      });
      doc.moveTo(32, y + rowH).lineTo(pageWidth - 32, y + rowH).lineWidth(0.4).strokeColor(border).stroke();
      y += rowH;
    });
    y += 10;
    const totalBarY = y;
    const isPaidPdf = Boolean(
      payment && (payment.status === "paid" || payment.status === "partially_refunded" || payment.status === "refunded")
    );
    doc.roundedRect(32, totalBarY, contentWidth, 34, 5).fill(isPaidPdf ? "#065F46" : black);
    doc.font(fontSemiBold).fontSize(9.2).fillColor("#FFFFFF").text(
      isPaidPdf ? lang === "es" ? `PAGADO \xB7 ${payment?.transactionId || snapshot.reference}` : lang === "fr" ? `PAY\xC9 \xB7 ${payment?.transactionId || snapshot.reference}` : `PAID \xB7 ${payment?.transactionId || snapshot.reference}` : hasVatBreakdown ? L.totalAmountInclVat : L.totalAmountExVat,
      44,
      totalBarY + 11,
      {
        width: 340,
        lineBreak: false
      }
    );
    doc.font(fontBold).fontSize(12.5).fillColor(isPaidPdf ? "#A7F3D0" : orange).text(fmtEur(snapshot.totalAmount), 385, totalBarY + 9, {
      width: contentWidth - 361,
      align: "right",
      lineBreak: false
    });
    if (isPaidPdf && payment) {
      const paidLine = [
        payment.paymentMethodLabel || null,
        payment.paidAt ? formatDateDDMMYYYY(payment.paidAt.slice(0, 10)) : null,
        payment.refundedAmount > 0 ? `Refunded: ${fmtEur(payment.refundedAmount)}` : null
      ].filter(Boolean).join("  \xB7  ");
      if (paidLine) {
        doc.font(fontSemiBold).fontSize(7.2).fillColor("#047857").text(paidLine, 32, totalBarY + 37, {
          width: contentWidth,
          align: "right",
          lineBreak: false
        });
      }
    }
    const footerTopLimit = doc.page.height - 56;
    y = Math.min(totalBarY + (isPaidPdf ? 52 : 46), footerTopLimit - 135);
    const availableLegalH = Math.max(60, footerTopLimit - 10 - y);
    const isTight = availableLegalH < 120;
    const legalTitleSize = isTight ? 6.5 : 7.2;
    const cancelTextSize = isTight ? 5.6 : 6.2;
    const privacyTextSize = isTight ? 5.2 : 5.7;
    doc.font(fontBold).fontSize(legalTitleSize).fillColor(orange).text(L.cancellationTitle, 32, y, {
      width: contentWidth,
      lineBreak: false
    });
    y += legalTitleSize + 3;
    doc.font(fontRegular).fontSize(cancelTextSize).fillColor(charcoal);
    for (const bullet of L.cancellationBullets) {
      const h = doc.heightOfString(bullet, { width: contentWidth, lineGap: 0.4 });
      if (y + h > footerTopLimit - 40) break;
      doc.text(bullet, 32, y, { width: contentWidth, lineGap: 0.4 });
      y += h + (isTight ? 1.5 : 2.5);
    }
    y += isTight ? 3 : 6;
    if (y + legalTitleSize + 18 < footerTopLimit - 8) {
      doc.font(fontBold).fontSize(legalTitleSize).fillColor(orange).text(L.privacyTitle, 32, y, {
        width: contentWidth,
        lineBreak: false
      });
      y += legalTitleSize + 3;
      doc.font(fontRegular).fontSize(privacyTextSize).fillColor(charcoal);
      for (const para of L.privacyParagraphs) {
        const h = doc.heightOfString(para, { width: contentWidth, lineGap: 0.3 });
        if (y + h > footerTopLimit - 6) break;
        doc.text(para, 32, y, { width: contentWidth, lineGap: 0.3 });
        y += h + (isTight ? 1.5 : 2.5);
      }
    }
    const singleFooterY = doc.page.height - 52;
    doc.moveTo(32, singleFooterY - 6).lineTo(pageWidth - 32, singleFooterY - 6).lineWidth(0.5).strokeColor(border).stroke();
    doc.font(fontRegular).fontSize(6.2).fillColor(charcoal).text(hasVatBreakdown ? L.footerNoteInclVat : L.footerNoteExVat, 32, singleFooterY, {
      width: contentWidth,
      height: 22,
      ellipsis: true,
      align: "left"
    });
    doc.font(fontSemiBold).fontSize(6.8).fillColor(black).text(L.contactLine, 32, singleFooterY + 24, {
      width: contentWidth,
      align: "center",
      lineBreak: false
    });
    doc.end();
  });
}

// src/server/emailService.ts
import nodemailer from "nodemailer";

// src/utils/pricing.ts
function roundCurrency(value) {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}
function roundDistance(km) {
  return Math.round((Math.max(0, km) + Number.EPSILON) * 100) / 100;
}
function roundRate(rate) {
  return Math.round((Math.max(0, rate) + Number.EPSILON) * 1e4) / 1e4;
}
function parseIsoDateUtc(dateStr) {
  if (!dateStr || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return null;
  const [y, m, d] = dateStr.split("-").map(Number);
  const utc = Date.UTC(y, m - 1, d);
  const check = new Date(utc);
  if (check.getUTCFullYear() !== y || check.getUTCMonth() !== m - 1 || check.getUTCDate() !== d) {
    return null;
  }
  return utc;
}
function calculateIdleDays(outboundDate, returnDate) {
  const startMs = parseIsoDateUtc(outboundDate);
  const endMs = parseIsoDateUtc(returnDate);
  if (startMs === null || endMs === null) return 0;
  const diffDays = Math.round((endMs - startMs) / (24 * 60 * 60 * 1e3));
  if (diffDays <= 1) return 0;
  return diffDays - 1;
}
function calculateQuotationPrice(input) {
  const { tripType, pricing, vehicle } = input;
  const wcCount = Math.max(0, Number(input.wheelchairCount || 0));
  const scCount = Math.max(0, Number(input.extraSuitcaseCount || 0));
  const pricingMode = vehicle?.pricingMode === "mixed" || vehicle?.pricingMode === "per_hour" ? vehicle.pricingMode : "per_km";
  const downtimePricingMode = vehicle?.downtimePricingMode === "per_idle_day" || vehicle?.downtimePricingMode === "fixed" ? vehicle.downtimePricingMode : pricing.downtimePricingMode === "per_idle_day" ? "per_idle_day" : "fixed";
  const wcPercent = vehicle?.wheelchairSurchargePercent !== void 0 && vehicle?.wheelchairSurchargePercent !== null ? Math.max(0, Number(vehicle.wheelchairSurchargePercent)) : 30;
  const wcBase = vehicle?.wheelchairSurchargeBase === "total" ? "total" : "base_only";
  const extraSuitcaseFee = vehicle?.extraSuitcaseFee !== void 0 && vehicle?.extraSuitcaseFee !== null ? roundCurrency(Math.max(0, Number(vehicle.extraSuitcaseFee))) : 5;
  const marginPercent = vehicle?.marginPercent !== void 0 && vehicle?.marginPercent !== null ? Math.max(0, Number(vehicle.marginPercent)) : 0;
  const vatPercent = vehicle?.vatPercent !== void 0 && vehicle?.vatPercent !== null ? Math.max(0, Number(vehicle.vatPercent)) : 0;
  const tollsAndParking = input.tollsAndParkingOverride !== void 0 && input.tollsAndParkingOverride !== null ? roundCurrency(Math.max(0, Number(input.tollsAndParkingOverride))) : vehicle?.tollsAndParking !== void 0 && vehicle?.tollsAndParking !== null ? roundCurrency(Math.max(0, Number(vehicle.tollsAndParking))) : 0;
  const finalizeTotals = (basePrice2, downtimeCharge2, extra) => {
    const wcTarget = wcBase === "total" ? basePrice2 + downtimeCharge2 : basePrice2;
    const wheelchairSurcharge = wcCount > 0 && wcPercent > 0 ? roundCurrency(wcTarget * (wcPercent / 100)) : 0;
    const extraSuitcaseCharge = roundCurrency(scCount * extraSuitcaseFee);
    const preMarginSubtotal = roundCurrency(
      basePrice2 + extra.deadheadCharge + downtimeCharge2 + wheelchairSurcharge + extraSuitcaseCharge + tollsAndParking
    );
    const marginAmount = marginPercent > 0 ? roundCurrency(preMarginSubtotal * (marginPercent / 100)) : 0;
    const subtotalExVat = roundCurrency(preMarginSubtotal + marginAmount);
    const vatAmount = vatPercent > 0 ? roundCurrency(subtotalExVat * (vatPercent / 100)) : 0;
    const totalAmount = roundCurrency(subtotalExVat + vatAmount);
    return {
      ...extra,
      basePrice: roundCurrency(basePrice2),
      downtimeCharge: roundCurrency(downtimeCharge2),
      downtimePricingMode,
      wheelchairSurchargePercent: wcPercent,
      wheelchairSurchargeBase: wcBase,
      wheelchairSurcharge,
      extraSuitcaseFee,
      extraSuitcaseCharge,
      tollsAndParking,
      marginPercent,
      marginAmount,
      subtotalExVat,
      vatPercent,
      vatAmount,
      totalAmount
    };
  };
  if (tripType === "valencia_tour") {
    const pkg = input.tourPackage === "full_day" ? "full_day" : "half_day";
    const fixedTourPrice = roundCurrency(
      pkg === "full_day" ? pricing.valenciaFullDayPrice : pricing.valenciaHalfDayPrice
    );
    const tourDurationHours = pkg === "full_day" ? pricing.valenciaFullDayDurationHours : pricing.valenciaHalfDayDurationHours;
    return finalizeTotals(fixedTourPrice, 0, {
      outboundDistanceKm: 0,
      returnDistanceKm: 0,
      totalDistanceKm: 0,
      deadheadOutboundKm: 0,
      deadheadReturnKm: 0,
      deadheadKm: 0,
      deadheadDurationHours: 0,
      deadheadCharge: 0,
      durationHours: tourDurationHours,
      idleDays: 0,
      pricingMode: "per_km",
      ratePerKm: 0,
      hourlyRate: 0,
      mixedKmRate: 0,
      fixedTourPrice,
      tourDurationHours
    });
  }
  const outboundKm = roundDistance(input.outboundDistanceKm);
  const returnKm = tripType === "return" ? roundDistance(input.returnDistanceKm !== void 0 ? input.returnDistanceKm : outboundKm) : 0;
  const totalDistanceKm = roundDistance(outboundKm + returnKm);
  const durationHours = input.durationHours !== void 0 && input.durationHours !== null && Number(input.durationHours) > 0 ? roundCurrency(Number(input.durationHours)) : totalDistanceKm > 0 ? roundCurrency(totalDistanceKm / 75) : 0;
  const effectiveOneWayRate = vehicle?.oneWayRatePerKm !== void 0 && vehicle?.oneWayRatePerKm !== null && Number(vehicle.oneWayRatePerKm) > 0 ? roundRate(Number(vehicle.oneWayRatePerKm)) : roundRate(Number(pricing.oneWayRatePerKm));
  const effectiveReturnRate = vehicle?.returnRatePerKm !== void 0 && vehicle?.returnRatePerKm !== null && Number(vehicle.returnRatePerKm) > 0 ? roundRate(Number(vehicle.returnRatePerKm)) : roundRate(Number(pricing.returnRatePerKm));
  const effectiveKmRate = tripType === "return" ? effectiveReturnRate : effectiveOneWayRate;
  const effectiveHourlyRate = vehicle?.hourlyRate !== void 0 && vehicle?.hourlyRate !== null && Number(vehicle.hourlyRate) > 0 ? roundRate(Number(vehicle.hourlyRate)) : 0;
  const effectiveMixedHourlyRate = vehicle?.mixedHourlyRate !== void 0 && vehicle?.mixedHourlyRate !== null && Number(vehicle.mixedHourlyRate) > 0 ? roundRate(Number(vehicle.mixedHourlyRate)) : effectiveHourlyRate;
  const effectiveMixedKmRate = vehicle?.mixedKmRate !== void 0 && vehicle?.mixedKmRate !== null && Number(vehicle.mixedKmRate) >= 0 ? roundRate(Number(vehicle.mixedKmRate)) : 0;
  let basePrice = 0;
  let deadheadCharge = 0;
  let usedRatePerKm = effectiveKmRate;
  let usedHourlyRate = 0;
  let usedMixedKmRate = 0;
  const deadheadOutboundKm = roundDistance(input.deadheadOutboundKm || 0);
  const deadheadReturnKm = roundDistance(input.deadheadReturnKm || 0);
  const deadheadKm = roundDistance(deadheadOutboundKm + deadheadReturnKm);
  const deadheadDurationHours = input.deadheadDurationHours !== void 0 && input.deadheadDurationHours !== null && Number(input.deadheadDurationHours) > 0 ? roundCurrency(Number(input.deadheadDurationHours)) : deadheadKm > 0 ? roundCurrency(deadheadKm / 75) : 0;
  if (pricingMode === "per_hour" && effectiveHourlyRate > 0) {
    basePrice = roundCurrency(durationHours * effectiveHourlyRate);
    deadheadCharge = deadheadDurationHours > 0 ? roundCurrency(deadheadDurationHours * effectiveHourlyRate) : 0;
    usedRatePerKm = 0;
    usedHourlyRate = effectiveHourlyRate;
  } else if (pricingMode === "mixed" && (effectiveMixedHourlyRate > 0 || effectiveMixedKmRate > 0)) {
    basePrice = roundCurrency(
      durationHours * effectiveMixedHourlyRate + totalDistanceKm * effectiveMixedKmRate
    );
    deadheadCharge = deadheadKm > 0 || deadheadDurationHours > 0 ? roundCurrency(
      deadheadDurationHours * effectiveMixedHourlyRate + deadheadKm * effectiveMixedKmRate
    ) : 0;
    usedRatePerKm = 0;
    usedHourlyRate = effectiveMixedHourlyRate;
    usedMixedKmRate = effectiveMixedKmRate;
  } else {
    basePrice = roundCurrency(totalDistanceKm * effectiveKmRate);
    deadheadCharge = deadheadKm > 0 ? roundCurrency(deadheadKm * effectiveKmRate) : 0;
    usedRatePerKm = effectiveKmRate;
  }
  let idleDays = 0;
  let downtimeCharge = 0;
  if (tripType === "return") {
    idleDays = calculateIdleDays(input.outboundDate, input.returnDate);
    const effectiveVehicleFee = vehicle?.downtimeFee !== void 0 && vehicle?.downtimeFee !== null ? Number(vehicle.downtimeFee) : input.vehicleDowntimeFee !== void 0 && input.vehicleDowntimeFee !== null ? Number(input.vehicleDowntimeFee) : Number(pricing.defaultDowntimeFee);
    if (input.downtimeOverride !== void 0 && input.downtimeOverride !== null) {
      downtimeCharge = roundCurrency(Math.max(0, Number(input.downtimeOverride)));
    } else if (idleDays > 0) {
      downtimeCharge = downtimePricingMode === "per_idle_day" ? roundCurrency(effectiveVehicleFee * idleDays) : roundCurrency(effectiveVehicleFee);
    }
  }
  return finalizeTotals(basePrice, downtimeCharge, {
    outboundDistanceKm: outboundKm,
    returnDistanceKm: returnKm,
    totalDistanceKm,
    deadheadOutboundKm,
    deadheadReturnKm,
    deadheadKm,
    deadheadDurationHours,
    deadheadCharge,
    durationHours,
    idleDays,
    pricingMode: pricingMode === "per_hour" && effectiveHourlyRate > 0 ? "per_hour" : pricingMode === "mixed" && (effectiveMixedHourlyRate > 0 || effectiveMixedKmRate > 0) ? "mixed" : "per_km",
    ratePerKm: usedRatePerKm,
    hourlyRate: usedHourlyRate,
    mixedKmRate: usedMixedKmRate,
    fixedTourPrice: null,
    tourDurationHours: null
  });
}
function hasDateRangeOverlap(startA, endA, startB, endB) {
  const a1 = parseIsoDateUtc(startA);
  const a2 = parseIsoDateUtc(endA || startA);
  const b1 = parseIsoDateUtc(startB);
  const b2 = parseIsoDateUtc(endB || startB);
  if (a1 === null || a2 === null || b1 === null || b2 === null) return false;
  return a1 <= b2 && b1 <= a2;
}
function generateQuotationReference(date = /* @__PURE__ */ new Date()) {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, "0");
  const day = String(date.getUTCDate()).padStart(2, "0");
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let suffix = "";
  if (typeof globalThis.crypto !== "undefined" && globalThis.crypto.getRandomValues) {
    const bytes = new Uint8Array(6);
    globalThis.crypto.getRandomValues(bytes);
    for (let i = 0; i < bytes.length; i += 1) {
      suffix += alphabet[bytes[i] % alphabet.length];
    }
  } else {
    for (let i = 0; i < 6; i += 1) {
      suffix += alphabet[Math.floor(Math.random() * alphabet.length)];
    }
  }
  return `AR-${year}${month}${day}-${suffix}`;
}
function buildWhatsAppUrl(params) {
  const phone = "34692380185";
  const lang = params.language === "en" || params.language === "fr" ? params.language : "es";
  let message = params.customMessage;
  if (!message) {
    if (params.reference) {
      const parts = lang === "en" ? [`Hello AUTOCARES REHENE, I have generated quotation ${params.reference}. I would like to discuss my bus rental booking.`] : lang === "fr" ? [`Bonjour AUTOCARES REHENE, j'ai g\xE9n\xE9r\xE9 le devis ${params.reference}. Je souhaite discuter de ma r\xE9servation d'autocar.`] : [`Hola AUTOCARES REHENE, he generado el presupuesto ${params.reference}. Me gustar\xEDa consultar mi reserva de autocar.`];
      if (params.departure && params.destination) {
        parts.push(
          lang === "en" ? `Route: ${params.departure} -> ${params.destination}` : lang === "fr" ? `Itin\xE9raire : ${params.departure} -> ${params.destination}` : `Ruta: ${params.departure} -> ${params.destination}`
        );
      } else if (params.departure) {
        parts.push(
          lang === "en" ? `Location: ${params.departure}` : lang === "fr" ? `Lieu : ${params.departure}` : `Salida: ${params.departure}`
        );
      }
      if (params.date) {
        parts.push(
          lang === "en" ? `Date: ${params.date}` : lang === "fr" ? `Date : ${params.date}` : `Fecha: ${params.date}`
        );
      }
      if (params.passengers) {
        parts.push(
          lang === "en" ? `Passengers: ${params.passengers}` : lang === "fr" ? `Passagers : ${params.passengers}` : `Pasajeros: ${params.passengers}`
        );
      }
      message = parts.join("\n");
    } else {
      message = lang === "en" ? "Hello AUTOCARES REHENE, I would like to enquire about renting a bus or coach." : lang === "fr" ? "Bonjour AUTOCARES REHENE, je souhaite obtenir un devis pour la location d'un autocar." : "Hola AUTOCARES REHENE, me gustar\xEDa pedir informaci\xF3n para alquilar un autocar.";
    }
  }
  return `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
}

// src/server/emailService.ts
function normalizeLanguage2(raw) {
  const code = String(raw ?? "es").trim().toLowerCase().slice(0, 2);
  if (code === "en") return "en";
  if (code === "fr") return "fr";
  return "es";
}
function escapeHtml(value) {
  return String(value ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}
function fmtEur2(n) {
  return `\u20AC${Number(n || 0).toLocaleString("en-IE", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  })}`;
}
function formatDateDDMMYYYY2(dateStr) {
  if (!dateStr) return "";
  const parts = dateStr.split("-");
  if (parts.length === 3) {
    const [year, month, day] = parts;
    return `${day}-${month}-${year}`;
  }
  return dateStr;
}
function sanitizeRefForFilename(ref) {
  return ref.replace(/[^A-Za-z0-9_-]/g, "") || "quotation";
}
var EMAIL_COPY = {
  es: {
    subject: (ref) => `AUTOCARES REHENE \u2014 Presupuesto de Alquiler de Autocar ${ref}`,
    filePrefix: "AUTOCARES-REHENE-Presupuesto",
    badge: "PRESUPUESTO OFICIAL",
    greeting: (name) => `Hola ${name},`,
    intro: (ref) => `Adjuntamos su presupuesto oficial de alquiler de autocar (<strong>${escapeHtml(ref)}</strong>) de AUTOCARES REHENE en formato PDF.`,
    customerHeading: "Datos del cliente",
    nameLabel: "Cliente",
    emailLabel: "Correo electr\xF3nico",
    phoneLabel: "Tel\xE9fono",
    tripHeading: "Detalles del viaje",
    routeLabel: "Itinerario",
    outboundLabel: "Salida",
    returnLabel: "Regreso",
    atWord: "a las",
    coachLabel: "Autocar",
    seatsUnit: "plazas",
    passengersLabel: "Pasajeros",
    luggageLabel: "Equipaje",
    commentsLabel: "Observaciones",
    deadheadLabel: (km) => `Desplazamiento desde parking (${km} km)`,
    wheelchairLabel: (pct, count3) => `Recargo silla de ruedas (+${pct}% fijo \xB7 ${count3} usuario(s))`,
    extraSuitcaseLabel: (count3) => `Maletas extra (${count3})`,
    tollsLabel: "Peajes y aparcamiento",
    subtotalExVatLabel: "Subtotal (sin IVA)",
    vatLabel: (pct) => `IVA (${pct}%)`,
    totalLabel: "Importe total",
    vatIncludedNote: "IVA incluido \xB7 Sujeto a disponibilidad de flota",
    ctaHeading: "\xBFDesea confirmar o ajustar su reserva? Responda a este correo o cont\xE1ctenos por WhatsApp:",
    ctaButton: "Contactar por WhatsApp",
    validityNote: "Validez del presupuesto: 14 d\xEDas desde la fecha de emisi\xF3n.",
    footerContact: "AUTOCARES REHENE \xB7 WhatsApp / Tel: +34 692 38 01 85 \xB7 info@autocaresrehene.com"
  },
  en: {
    subject: (ref) => `AUTOCARES REHENE \u2014 Bus Rental Quotation ${ref}`,
    filePrefix: "AUTOCARES-REHENE-Quotation",
    badge: "OFFICIAL QUOTATION",
    greeting: (name) => `Hello ${name},`,
    intro: (ref) => `Please find attached your official bus rental quotation (<strong>${escapeHtml(ref)}</strong>) from AUTOCARES REHENE in PDF format.`,
    customerHeading: "Customer details",
    nameLabel: "Customer",
    emailLabel: "Email",
    phoneLabel: "Phone",
    tripHeading: "Journey details",
    routeLabel: "Route",
    outboundLabel: "Outbound",
    returnLabel: "Return",
    atWord: "at",
    coachLabel: "Coach",
    seatsUnit: "seats",
    passengersLabel: "Passengers",
    luggageLabel: "Luggage",
    commentsLabel: "Notes",
    deadheadLabel: (km) => `Positioning from parking (${km} km)`,
    wheelchairLabel: (pct, count3) => `Wheelchair access (+${pct}% flat \xB7 ${count3} user(s))`,
    extraSuitcaseLabel: (count3) => `Extra suitcases (${count3})`,
    tollsLabel: "Tolls & parking",
    subtotalExVatLabel: "Subtotal (excl. VAT)",
    vatLabel: (pct) => `VAT (${pct}%)`,
    totalLabel: "Total amount",
    vatIncludedNote: "VAT included \xB7 Subject to fleet availability",
    ctaHeading: "To confirm or adjust your booking, reply to this email or message us on WhatsApp:",
    ctaButton: "Chat on WhatsApp",
    validityNote: "Quotation validity: 14 days from issue date.",
    footerContact: "AUTOCARES REHENE \xB7 WhatsApp / Tel: +34 692 38 01 85 \xB7 info@autocaresrehene.com"
  },
  fr: {
    subject: (ref) => `AUTOCARES REHENE \u2014 Devis de Location d'Autocar ${ref}`,
    filePrefix: "AUTOCARES-REHENE-Devis",
    badge: "DEVIS OFFICIEL",
    greeting: (name) => `Bonjour ${name},`,
    intro: (ref) => `Veuillez trouver ci-joint votre devis officiel de location d'autocar (<strong>${escapeHtml(ref)}</strong>) de AUTOCARES REHENE au format PDF.`,
    customerHeading: "Coordonn\xE9es client",
    nameLabel: "Client",
    emailLabel: "Email",
    phoneLabel: "T\xE9l\xE9phone",
    tripHeading: "D\xE9tails du trajet",
    routeLabel: "Itin\xE9raire",
    outboundLabel: "Aller",
    returnLabel: "Retour",
    atWord: "\xE0",
    coachLabel: "Autocar",
    seatsUnit: "places",
    passengersLabel: "Passagers",
    luggageLabel: "Bagages",
    commentsLabel: "Remarques",
    deadheadLabel: (km) => `Mise en place depuis le parking (${km} km)`,
    wheelchairLabel: (pct, count3) => `Suppl\xE9ment fauteuil roulant (+${pct}% forfait \xB7 ${count3} pers.)`,
    extraSuitcaseLabel: (count3) => `Bagages suppl\xE9mentaires (${count3})`,
    tollsLabel: "P\xE9ages et stationnement",
    subtotalExVatLabel: "Sous-total (HT)",
    vatLabel: (pct) => `TVA (${pct}%)`,
    totalLabel: "Montant total",
    vatIncludedNote: "IVA incluido \xB7 Sous r\xE9serve de disponibilit\xE9",
    ctaHeading: "Pour confirmer ou modifier votre r\xE9servation, r\xE9pondez \xE0 cet email ou contactez-nous sur WhatsApp :",
    ctaButton: "Contacter sur WhatsApp",
    validityNote: "Validit\xE9 du devis : 14 jours \xE0 compter de la date d\u2019\xE9mission.",
    footerContact: "AUTOCARES REHENE \xB7 WhatsApp / T\xE9l : +34 692 38 01 85 \xB7 info@autocaresrehene.com"
  }
};
function buildEmailText(lang, snapshot, routeLine) {
  const C = EMAIL_COPY[lang];
  const scheduleLines = [
    `${C.outboundLabel}: ${formatDateDDMMYYYY2(snapshot.outboundDate)} ${C.atWord} ${snapshot.outboundTime}`,
    ...snapshot.returnDate ? [`${C.returnLabel}: ${formatDateDDMMYYYY2(snapshot.returnDate)}${snapshot.returnTime ? ` ${C.atWord} ${snapshot.returnTime}` : ""}`] : []
  ];
  const introPlain = lang === "fr" ? `Veuillez trouver ci-joint votre devis officiel de location d'autocar (${snapshot.reference}) de AUTOCARES REHENE.` : lang === "en" ? `Please find attached your official bus rental quotation (${snapshot.reference}) from AUTOCARES REHENE.` : `Adjuntamos su presupuesto oficial de alquiler de autocar (${snapshot.reference}) de AUTOCARES REHENE.`;
  return [
    C.greeting(snapshot.customer.fullName),
    "",
    introPlain,
    "",
    `${C.nameLabel}: ${snapshot.customer.fullName}${snapshot.customer.companyName ? ` (${snapshot.customer.companyName})` : ""}`,
    `${C.emailLabel}: ${snapshot.customer.email}`,
    `${C.phoneLabel}: ${snapshot.customer.phone}`,
    `${C.routeLabel}: ${routeLine}`,
    ...scheduleLines,
    `${C.passengersLabel}: ${snapshot.passengers} | ${C.luggageLabel}: ${snapshot.luggageCount}`,
    `${C.coachLabel}: ${snapshot.vehicleName} (${snapshot.vehicleSeats} ${C.seatsUnit})`,
    ...Number(snapshot.deadheadKm || 0) > 0 && Number(snapshot.deadheadCharge || 0) > 0 ? [`${C.deadheadLabel(Number(snapshot.deadheadKm).toFixed(1))}: ${fmtEur2(snapshot.deadheadCharge)}`] : [],
    ...Number(snapshot.wheelchairCount || 0) > 0 && Number(snapshot.wheelchairSurcharge || 0) > 0 ? [`${C.wheelchairLabel(Number(snapshot.wheelchairSurchargePercent ?? 30), Number(snapshot.wheelchairCount))}: ${fmtEur2(snapshot.wheelchairSurcharge)}`] : [],
    ...Number(snapshot.extraSuitcaseCount || 0) > 0 && Number(snapshot.extraSuitcaseCharge || 0) > 0 ? [`${C.extraSuitcaseLabel(Number(snapshot.extraSuitcaseCount))}: ${fmtEur2(snapshot.extraSuitcaseCharge)}`] : [],
    ...Number(snapshot.tollsAndParking || 0) > 0 ? [`${C.tollsLabel}: ${fmtEur2(snapshot.tollsAndParking)}`] : [],
    ...Number(snapshot.vatPercent || 0) > 0 ? [
      `${C.subtotalExVatLabel}: ${fmtEur2(snapshot.subtotalExVat)}`,
      `${C.vatLabel(Number(snapshot.vatPercent))}: ${fmtEur2(snapshot.vatAmount)}`
    ] : [],
    `${C.totalLabel}: ${fmtEur2(snapshot.totalAmount)}`,
    ...snapshot.comments ? [`${C.commentsLabel}: ${snapshot.comments}`] : [],
    "",
    C.validityNote,
    C.ctaHeading,
    "+34 692 38 01 85",
    "",
    "AUTOCARES REHENE"
  ].join("\n");
}
function buildQuotationEmailHtml(lang, snapshot, routeLine) {
  const C = EMAIL_COPY[lang];
  const fontStack = `'Poppins', -apple-system, BlinkMacSystemFont, 'Segoe UI', Arial, sans-serif`;
  const waUrl = buildWhatsAppUrl({
    reference: snapshot.reference,
    departure: snapshot.departureLocation,
    destination: snapshot.destination,
    date: snapshot.outboundDate,
    passengers: snapshot.passengers,
    language: lang
  });
  const detailRow = (label, value) => `
    <tr>
      <td style="padding:7px 0;font-family:${fontStack};font-size:13px;color:#6B7280;vertical-align:top;width:38%;">${escapeHtml(label)}</td>
      <td style="padding:7px 0;font-family:${fontStack};font-size:13px;font-weight:500;color:#111827;vertical-align:top;text-align:right;">${value}</td>
    </tr>
  `;
  const extraLines = [];
  if (Number(snapshot.deadheadKm || 0) > 0 && Number(snapshot.deadheadCharge || 0) > 0) {
    extraLines.push(
      detailRow(
        C.deadheadLabel(Number(snapshot.deadheadKm).toFixed(1)),
        escapeHtml(fmtEur2(snapshot.deadheadCharge))
      )
    );
  }
  if (Number(snapshot.wheelchairCount || 0) > 0 && Number(snapshot.wheelchairSurcharge || 0) > 0) {
    extraLines.push(
      detailRow(
        C.wheelchairLabel(Number(snapshot.wheelchairSurchargePercent ?? 30), Number(snapshot.wheelchairCount)),
        escapeHtml(fmtEur2(snapshot.wheelchairSurcharge))
      )
    );
  }
  if (Number(snapshot.extraSuitcaseCount || 0) > 0 && Number(snapshot.extraSuitcaseCharge || 0) > 0) {
    extraLines.push(
      detailRow(
        C.extraSuitcaseLabel(Number(snapshot.extraSuitcaseCount)),
        escapeHtml(fmtEur2(snapshot.extraSuitcaseCharge))
      )
    );
  }
  if (Number(snapshot.tollsAndParking || 0) > 0) {
    extraLines.push(detailRow(C.tollsLabel, escapeHtml(fmtEur2(snapshot.tollsAndParking))));
  }
  if (Number(snapshot.vatPercent || 0) > 0) {
    extraLines.push(detailRow(C.subtotalExVatLabel, escapeHtml(fmtEur2(snapshot.subtotalExVat))));
    extraLines.push(detailRow(C.vatLabel(Number(snapshot.vatPercent)), escapeHtml(fmtEur2(snapshot.vatAmount))));
  }
  return `<!doctype html>
<html lang="${lang}">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(C.subject(snapshot.reference))}</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600;700;800&display=swap" rel="stylesheet" />
  <style>
    @import url('https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600;700;800&display=swap');
    body, table, td, p, a, span, h1, h2, h3 {
      font-family: ${fontStack} !important;
    }
  </style>
</head>
<body style="margin:0;padding:0;background-color:#F4F5F7;font-family:${fontStack};color:#111827;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#F4F5F7;padding:28px 14px;">
    <tr>
      <td align="center">
        <table role="presentation" width="600" cellspacing="0" cellpadding="0" border="0" style="max-width:600px;width:100%;background-color:#FFFFFF;border-radius:16px;overflow:hidden;border:1px solid #E5E7EB;font-family:${fontStack};">
          <tr>
            <td style="height:5px;background-color:#FF5C00;font-size:0;line-height:0;">&nbsp;</td>
          </tr>
          <tr>
            <td style="background-color:#0D0D0F;padding:26px 28px;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
                <tr>
                  <td style="font-family:${fontStack};font-size:20px;font-weight:800;letter-spacing:0.5px;color:#FFFFFF;">
                    AUTOCARES <span style="color:#FF5C00;">REHENE</span>
                  </td>
                  <td align="right" style="font-family:${fontStack};font-size:11px;font-weight:700;letter-spacing:1px;color:#FF8A47;">
                    ${escapeHtml(C.badge)}
                  </td>
                </tr>
                <tr>
                  <td colspan="2" style="padding-top:8px;font-family:${fontStack};font-size:13px;font-weight:600;color:#D1D5DB;">
                    ${escapeHtml(snapshot.reference)}
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <tr>
            <td style="padding:28px 28px 12px 28px;font-family:${fontStack};">
              <p style="margin:0 0 12px 0;font-family:${fontStack};font-size:16px;font-weight:700;color:#0D0D0F;">
                ${escapeHtml(C.greeting(snapshot.customer.fullName))}
              </p>
              <p style="margin:0 0 22px 0;font-family:${fontStack};font-size:14px;line-height:1.6;color:#374151;">
                ${C.intro(snapshot.reference)}
              </p>

              <!-- Customer Box -->
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#F8F9FB;border:1px solid #E5E7EB;border-radius:12px;margin-bottom:16px;">
                <tr>
                  <td style="padding:16px 18px;">
                    <p style="margin:0 0 8px 0;font-family:${fontStack};font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.8px;color:#FF5C00;">
                      ${escapeHtml(C.customerHeading)}
                    </p>
                    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
                      ${detailRow(C.nameLabel, escapeHtml(snapshot.customer.fullName) + (snapshot.customer.companyName ? ` (${escapeHtml(snapshot.customer.companyName)})` : ""))}
                      ${detailRow(C.emailLabel, escapeHtml(snapshot.customer.email))}
                      ${detailRow(C.phoneLabel, escapeHtml(snapshot.customer.phone))}
                    </table>
                  </td>
                </tr>
              </table>

              <!-- Trip Box -->
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#F8F9FB;border:1px solid #E5E7EB;border-radius:12px;margin-bottom:18px;">
                <tr>
                  <td style="padding:16px 18px;">
                    <p style="margin:0 0 8px 0;font-family:${fontStack};font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.8px;color:#FF5C00;">
                      ${escapeHtml(C.tripHeading)}
                    </p>
                    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
                      ${detailRow(C.routeLabel, escapeHtml(routeLine))}
                      ${detailRow(C.outboundLabel, escapeHtml(`${formatDateDDMMYYYY2(snapshot.outboundDate)} ${C.atWord} ${snapshot.outboundTime}`))}
                      ${snapshot.returnDate ? detailRow(C.returnLabel, escapeHtml(`${formatDateDDMMYYYY2(snapshot.returnDate)}${snapshot.returnTime ? ` ${C.atWord} ${snapshot.returnTime}` : ""}`)) : ""}
                      ${detailRow(C.coachLabel, escapeHtml(`${snapshot.vehicleName} (${snapshot.vehicleSeats} ${C.seatsUnit})`))}
                      ${detailRow(`${C.passengersLabel} / ${C.luggageLabel}`, escapeHtml(`${snapshot.passengers} / ${snapshot.luggageCount}`))}
                      ${snapshot.comments ? detailRow(C.commentsLabel, escapeHtml(snapshot.comments)) : ""}
                      ${extraLines.join("")}
                    </table>
                  </td>
                </tr>
              </table>

              <!-- Total Highlight Bar -->
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#0D0D0F;border-radius:12px;margin-bottom:22px;">
                <tr>
                  <td style="padding:16px 20px;font-family:${fontStack};">
                    <div style="font-size:12px;font-weight:600;color:#FFFFFF;text-transform:uppercase;letter-spacing:0.5px;">
                      ${escapeHtml(C.totalLabel)}
                    </div>
                    <div style="font-size:11px;color:#9CA3AF;margin-top:2px;">
                      ${escapeHtml(C.vatIncludedNote)}
                    </div>
                  </td>
                  <td align="right" style="padding:16px 20px;font-family:${fontStack};font-size:22px;font-weight:800;color:#FF6B1A;white-space:nowrap;">
                    ${escapeHtml(fmtEur2(snapshot.totalAmount))}
                  </td>
                </tr>
              </table>

              <!-- CTA -->
              <p style="margin:0 0 14px 0;font-family:${fontStack};font-size:13px;line-height:1.55;color:#4B5563;text-align:center;">
                ${escapeHtml(C.ctaHeading)}
              </p>
              <table role="presentation" cellspacing="0" cellpadding="0" border="0" align="center" style="margin:0 auto 18px auto;">
                <tr>
                  <td align="center" style="border-radius:10px;background-color:#25D366;">
                    <a href="${escapeHtml(waUrl)}" target="_blank" style="display:inline-block;padding:12px 24px;font-family:${fontStack};font-size:14px;font-weight:700;color:#FFFFFF;text-decoration:none;border-radius:10px;">
                      ${escapeHtml(C.ctaButton)}
                    </a>
                  </td>
                </tr>
              </table>

              <p style="margin:0 0 10px 0;font-family:${fontStack};font-size:11px;color:#6B7280;text-align:center;">
                ${escapeHtml(C.validityNote)}
              </p>
            </td>
          </tr>

          <tr>
            <td style="padding:16px 24px;background-color:#F8F9FB;border-top:1px solid #E5E7EB;text-align:center;font-family:${fontStack};font-size:11px;font-weight:500;color:#4B5563;">
              ${escapeHtml(C.footerContact)}
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}
async function sendQuotationEmail(recipientEmail, snapshot, pdfBuffer, options) {
  const host = process.env["SMTP_HOST"]?.trim();
  const user = process.env["SMTP_USER"]?.trim();
  const pass = process.env["SMTP_PASS"];
  const port = Number(process.env["SMTP_PORT"] || 587);
  const secure = process.env["SMTP_SECURE"] === "true";
  const from = process.env["SMTP_FROM"]?.trim() || "AUTOCARES REHENE <info@autocaresrehene.com>";
  const normalizedRecipient = recipientEmail.trim().toLowerCase();
  const rawOwnerCopy = options?.ownerCopyEmail?.trim().toLowerCase() || null;
  const ccRecipient = rawOwnerCopy && rawOwnerCopy !== normalizedRecipient ? rawOwnerCopy : void 0;
  const lang = normalizeLanguage2(snapshot.language);
  const copy = EMAIL_COPY[lang];
  const subject = copy.subject(snapshot.reference);
  if (!host || !user || !pass) {
    return {
      status: "queued_no_smtp",
      ownerCopyEmail: rawOwnerCopy,
      errorMessage: "SMTP_HOST, SMTP_USER, and SMTP_PASS environment variables are not configured yet."
    };
  }
  try {
    const transporter = nodemailer.createTransport({
      host,
      port,
      secure,
      auth: { user, pass },
      connectionTimeout: 1e4,
      greetingTimeout: 1e4,
      socketTimeout: 15e3
    });
    const routeLine = snapshot.destination && snapshot.destination.trim() ? `${snapshot.departureLocation} -> ${snapshot.destination}` : snapshot.departureLocation;
    const safeFileRef = sanitizeRefForFilename(snapshot.reference);
    await transporter.sendMail({
      from,
      to: normalizedRecipient,
      cc: ccRecipient,
      replyTo: rawOwnerCopy || void 0,
      subject,
      text: buildEmailText(lang, snapshot, routeLine),
      html: buildQuotationEmailHtml(lang, snapshot, routeLine),
      attachments: [
        {
          filename: `${copy.filePrefix}-${safeFileRef}.pdf`,
          content: pdfBuffer,
          contentType: "application/pdf"
        }
      ]
    });
    return { status: "sent", ownerCopyEmail: rawOwnerCopy };
  } catch (err) {
    console.error("SMTP email send failed:", err);
    return {
      status: "failed",
      ownerCopyEmail: rawOwnerCopy,
      errorMessage: err instanceof Error ? err.message : "SMTP delivery failed"
    };
  }
}
function createSmtpTransport() {
  const host = process.env["SMTP_HOST"]?.trim();
  const user = process.env["SMTP_USER"]?.trim();
  const pass = process.env["SMTP_PASS"];
  const port = Number(process.env["SMTP_PORT"] || 587);
  const secure = process.env["SMTP_SECURE"] === "true";
  const from = process.env["SMTP_FROM"]?.trim() || "AUTOCARES REHENE <info@autocaresrehene.com>";
  if (!host || !user || !pass) {
    return null;
  }
  return {
    from,
    transporter: nodemailer.createTransport({
      host,
      port,
      secure,
      auth: { user, pass },
      connectionTimeout: 1e4,
      greetingTimeout: 1e4,
      socketTimeout: 15e3
    })
  };
}
function wrapBrandedEmail(lang, badge, title, accentHex, bodyHtml) {
  const fontStack = `'Poppins', -apple-system, BlinkMacSystemFont, 'Segoe UI', Arial, sans-serif`;
  const footerContact = lang === "fr" ? "AUTOCARES REHENE \xB7 WhatsApp / T\xE9l : +34 692 38 01 85 \xB7 info@autocaresrehene.com" : "AUTOCARES REHENE \xB7 WhatsApp / Tel: +34 692 38 01 85 \xB7 info@autocaresrehene.com";
  return `<!doctype html>
<html lang="${lang}">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <link href="https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600;700;800&display=swap" rel="stylesheet" />
</head>
<body style="margin:0;padding:0;background-color:#F4F5F7;font-family:${fontStack};color:#111827;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#F4F5F7;padding:28px 14px;">
    <tr>
      <td align="center">
        <table role="presentation" width="600" cellspacing="0" cellpadding="0" border="0" style="max-width:600px;width:100%;background-color:#FFFFFF;border-radius:16px;overflow:hidden;border:1px solid #E5E7EB;font-family:${fontStack};">
          <tr><td style="height:5px;background-color:${accentHex};font-size:0;line-height:0;">&nbsp;</td></tr>
          <tr>
            <td style="background-color:#0D0D0F;padding:24px 28px;">
              <div style="font-size:20px;font-weight:800;color:#FFFFFF;letter-spacing:0.5px;">AUTOCARES <span style="color:#FF5C00;">REHENE</span></div>
              <div style="margin-top:6px;font-size:11px;font-weight:700;letter-spacing:1px;color:${accentHex};text-transform:uppercase;">${escapeHtml(badge)}</div>
              <div style="margin-top:4px;font-size:16px;font-weight:700;color:#F9FAFB;">${escapeHtml(title)}</div>
            </td>
          </tr>
          <tr><td style="padding:26px 28px;font-family:${fontStack};">${bodyHtml}</td></tr>
          <tr>
            <td style="padding:14px 24px;background-color:#F8F9FB;border-top:1px solid #E5E7EB;text-align:center;font-size:11px;color:#4B5563;">
              ${escapeHtml(footerContact)}
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}
async function sendPaymentReceiptEmail(recipientEmail, snapshot, pdfBuffer, options) {
  const smtp = createSmtpTransport();
  const normalizedRecipient = recipientEmail.trim().toLowerCase();
  const rawOwnerCopy = options.ownerCopyEmail?.trim().toLowerCase() || null;
  const ccRecipient = rawOwnerCopy && rawOwnerCopy !== normalizedRecipient ? rawOwnerCopy : void 0;
  const lang = normalizeLanguage2(snapshot.language);
  if (!smtp) {
    return {
      status: "queued_no_smtp",
      ownerCopyEmail: rawOwnerCopy,
      errorMessage: "SMTP not configured."
    };
  }
  const subject = lang === "en" ? `Payment Received & Booking Confirmed \u2014 ${snapshot.reference}` : lang === "fr" ? `Paiement re\xE7u et r\xE9servation confirm\xE9e \u2014 ${snapshot.reference}` : `Pago recibido y reserva confirmada \u2014 ${snapshot.reference}`;
  const msg = lang === "en" ? `Thank you for booking with AUTOCARES REHENE. Your payment has been successfully received and your booking is confirmed.` : lang === "fr" ? `Merci d\u2019avoir r\xE9serv\xE9 avec AUTOCARES REHENE. Votre paiement a bien \xE9t\xE9 re\xE7u et votre r\xE9servation est confirm\xE9e.` : `Gracias por reservar con AUTOCARES REHENE. Su pago se ha recibido correctamente y su reserva est\xE1 confirmada.`;
  const bodyHtml = `
    <p style="margin:0 0 12px 0;font-size:15px;font-weight:700;color:#0D0D0F;">${escapeHtml(EMAIL_COPY[lang].greeting(snapshot.customer.fullName))}</p>
    <p style="margin:0 0 18px 0;font-size:14px;line-height:1.6;color:#374151;">${escapeHtml(msg)}</p>
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background:#ECFDF5;border:1px solid #A7F3D0;border-radius:12px;margin-bottom:18px;">
      <tr>
        <td style="padding:16px 18px;font-size:13px;color:#065F46;">
          <div><strong>${escapeHtml(snapshot.reference)}</strong> \xB7 ${escapeHtml(options.transactionId)}</div>
          <div style="margin-top:6px;font-size:20px;font-weight:800;color:#047857;">${escapeHtml(fmtEur2(options.amountPaid))}</div>
          ${options.paymentMethodLabel ? `<div style="margin-top:4px;font-size:12px;">${escapeHtml(options.paymentMethodLabel)}</div>` : ""}
          <div style="margin-top:4px;font-size:11px;">${escapeHtml(formatDateDDMMYYYY2(options.paidAtIso.slice(0, 10)))}</div>
        </td>
      </tr>
    </table>
    <p style="margin:0;font-size:13px;color:#4B5563;">${escapeHtml(snapshot.departureLocation)}${snapshot.destination ? ` \u2192 ${escapeHtml(snapshot.destination)}` : ""}<br/>${escapeHtml(formatDateDDMMYYYY2(snapshot.outboundDate))} ${escapeHtml(snapshot.outboundTime)} \xB7 ${escapeHtml(snapshot.vehicleName)}</p>
  `;
  try {
    await smtp.transporter.sendMail({
      from: smtp.from,
      to: normalizedRecipient,
      cc: ccRecipient,
      replyTo: rawOwnerCopy || void 0,
      subject,
      text: `${msg}

Ref: ${snapshot.reference}
Transaction: ${options.transactionId}
Amount Paid: ${fmtEur2(options.amountPaid)}
Route: ${snapshot.departureLocation} -> ${snapshot.destination}
Date: ${snapshot.outboundDate} ${snapshot.outboundTime}`,
      html: wrapBrandedEmail(lang, lang === "es" ? "PAGO CONFIRMADO" : lang === "fr" ? "PAIEMENT CONFIRM\xC9" : "PAYMENT CONFIRMED", snapshot.reference, "#10B981", bodyHtml),
      attachments: [
        {
          filename: `AUTOCARES-REHENE-Confirmation-${sanitizeRefForFilename(snapshot.reference)}.pdf`,
          content: pdfBuffer,
          contentType: "application/pdf"
        }
      ]
    });
    return { status: "sent", ownerCopyEmail: rawOwnerCopy };
  } catch (err) {
    console.error("[email] Receipt send failed:", err);
    return { status: "failed", ownerCopyEmail: rawOwnerCopy, errorMessage: err instanceof Error ? err.message : "SMTP error" };
  }
}
async function sendPaymentFailedEmail(recipientEmail, snapshot, options) {
  const smtp = createSmtpTransport();
  const normalizedRecipient = recipientEmail.trim().toLowerCase();
  const rawOwnerCopy = options.ownerCopyEmail?.trim().toLowerCase() || null;
  const lang = normalizeLanguage2(snapshot.language);
  if (!smtp) return { status: "queued_no_smtp", ownerCopyEmail: rawOwnerCopy };
  const subject = lang === "en" ? `Payment Failed \u2014 Retry Booking ${snapshot.reference}` : lang === "fr" ? `\xC9chec du paiement \u2014 R\xE9essayer ${snapshot.reference}` : `Pago no completado \u2014 Reintentar reserva ${snapshot.reference}`;
  const retryLabel = lang === "en" ? "Retry Payment" : lang === "fr" ? "R\xE9essayer le paiement" : "Reintentar pago";
  const desc3 = lang === "en" ? `We could not complete your payment of ${fmtEur2(options.amount)} for booking ${snapshot.reference}. Your quotation is still saved \u2014 click below to retry securely without creating a new booking.` : lang === "fr" ? `Votre paiement de ${fmtEur2(options.amount)} pour la r\xE9servation ${snapshot.reference} n'a pas abouti. Votre devis reste enregistr\xE9 \u2014 cliquez ci-dessous pour r\xE9essayer.` : `No se pudo completar su pago de ${fmtEur2(options.amount)} para la reserva ${snapshot.reference}. Su presupuesto sigue guardado \u2014 puede reintentar el pago de forma segura sin crear una nueva reserva.`;
  const bodyHtml = `
    <p style="margin:0 0 12px 0;font-size:15px;font-weight:700;color:#0D0D0F;">${escapeHtml(EMAIL_COPY[lang].greeting(snapshot.customer.fullName))}</p>
    <p style="margin:0 0 14px 0;font-size:14px;line-height:1.6;color:#374151;">${escapeHtml(desc3)}</p>
    ${options.failureReason ? `<p style="margin:0 0 18px 0;padding:12px 14px;background:#FEF2F2;border:1px solid #FECACA;border-radius:10px;font-size:12px;color:#991B1B;">${escapeHtml(options.failureReason)}</p>` : ""}
    <table role="presentation" cellspacing="0" cellpadding="0" border="0" align="center" style="margin:18px auto 0 auto;">
      <tr><td style="border-radius:10px;background-color:#FF5C00;"><a href="${escapeHtml(options.retryUrl)}" style="display:inline-block;padding:12px 24px;font-size:14px;font-weight:700;color:#FFFFFF;text-decoration:none;">${escapeHtml(retryLabel)}</a></td></tr>
    </table>
  `;
  try {
    await smtp.transporter.sendMail({
      from: smtp.from,
      to: normalizedRecipient,
      cc: rawOwnerCopy && rawOwnerCopy !== normalizedRecipient ? rawOwnerCopy : void 0,
      subject,
      text: `${desc3}

Retry: ${options.retryUrl}`,
      html: wrapBrandedEmail(lang, lang === "es" ? "PAGO NO COMPLETADO" : lang === "fr" ? "PAIEMENT \xC9CHOU\xC9" : "PAYMENT FAILED", snapshot.reference, "#EF4444", bodyHtml)
    });
    return { status: "sent", ownerCopyEmail: rawOwnerCopy };
  } catch (err) {
    console.error("[email] Failure notice error:", err);
    return { status: "failed", ownerCopyEmail: rawOwnerCopy, errorMessage: err instanceof Error ? err.message : "SMTP error" };
  }
}
async function sendRefundConfirmationEmail(recipientEmail, snapshot, options) {
  const smtp = createSmtpTransport();
  const normalizedRecipient = recipientEmail.trim().toLowerCase();
  const rawOwnerCopy = options.ownerCopyEmail?.trim().toLowerCase() || null;
  const lang = normalizeLanguage2(snapshot.language);
  if (!smtp) return { status: "queued_no_smtp", ownerCopyEmail: rawOwnerCopy };
  const subject = lang === "en" ? `Refund Processed \u2014 ${snapshot.reference}` : lang === "fr" ? `Remboursement effectu\xE9 \u2014 ${snapshot.reference}` : `Reembolso procesado \u2014 ${snapshot.reference}`;
  const desc3 = lang === "en" ? `A ${options.isFullRefund ? "full" : "partial"} refund of ${fmtEur2(options.refundAmount)} has been issued for booking ${snapshot.reference} (Refund ID: ${options.refundId}). Funds usually appear within 5\u201310 business days.` : lang === "fr" ? `Un remboursement ${options.isFullRefund ? "int\xE9gral" : "partiel"} de ${fmtEur2(options.refundAmount)} a \xE9t\xE9 effectu\xE9 pour la r\xE9servation ${snapshot.reference} (ID : ${options.refundId}).` : `Se ha emitido un reembolso ${options.isFullRefund ? "total" : "parcial"} de ${fmtEur2(options.refundAmount)} para la reserva ${snapshot.reference} (ID: ${options.refundId}). El importe suele reflejarse en 5\u201310 d\xEDas laborables.`;
  const bodyHtml = `
    <p style="margin:0 0 12px 0;font-size:15px;font-weight:700;color:#0D0D0F;">${escapeHtml(EMAIL_COPY[lang].greeting(snapshot.customer.fullName))}</p>
    <p style="margin:0 0 16px 0;font-size:14px;line-height:1.6;color:#374151;">${escapeHtml(desc3)}</p>
    ${options.reason ? `<p style="margin:0;font-size:12px;color:#6B7280;">${escapeHtml(options.reason)}</p>` : ""}
  `;
  try {
    await smtp.transporter.sendMail({
      from: smtp.from,
      to: normalizedRecipient,
      cc: rawOwnerCopy && rawOwnerCopy !== normalizedRecipient ? rawOwnerCopy : void 0,
      subject,
      text: desc3,
      html: wrapBrandedEmail(lang, lang === "es" ? "REEMBOLSO CONFIRMADO" : lang === "fr" ? "REMBOURSEMENT" : "REFUND PROCESSED", snapshot.reference, "#3B82F6", bodyHtml)
    });
    return { status: "sent", ownerCopyEmail: rawOwnerCopy };
  } catch (err) {
    console.error("[email] Refund notice error:", err);
    return { status: "failed", ownerCopyEmail: rawOwnerCopy, errorMessage: err instanceof Error ? err.message : "SMTP error" };
  }
}

// src/server/stripeService.ts
import crypto3 from "node:crypto";
import Stripe from "stripe";
import { and, desc, eq as eq3, inArray } from "drizzle-orm";
var stripeInstance = null;
var lastKeyFingerprint = "";
function isStripeConfigured() {
  const secret = process.env["STRIPE_SECRET_KEY"]?.trim() || "";
  return secret.startsWith("sk_");
}
function getStripeMode() {
  const secret = process.env["STRIPE_SECRET_KEY"]?.trim() || "";
  if (secret.startsWith("sk_test_")) return "test";
  if (secret.startsWith("sk_live_")) return "live";
  return null;
}
function getStripePublicConfig() {
  const publishableKey = process.env["STRIPE_PUBLISHABLE_KEY"]?.trim() || "";
  const configured = isStripeConfigured() && publishableKey.startsWith("pk_");
  return {
    configured,
    publishableKey: configured ? publishableKey : null,
    currency: "EUR",
    mode: getStripeMode(),
    hostedCheckoutAvailable: isStripeConfigured()
  };
}
function getStripeClient() {
  const secret = process.env["STRIPE_SECRET_KEY"]?.trim();
  if (!secret || !secret.startsWith("sk_")) {
    throw new Error(
      "Stripe is not configured. Set STRIPE_SECRET_KEY and STRIPE_PUBLISHABLE_KEY in your environment variables."
    );
  }
  const fp = secret.slice(0, 14);
  if (!stripeInstance || lastKeyFingerprint !== fp) {
    stripeInstance = new Stripe(secret, {
      maxNetworkRetries: 2,
      timeout: 15e3
    });
    lastKeyFingerprint = fp;
  }
  return stripeInstance;
}
function euroToCents(amountEur) {
  const safe = Number(amountEur);
  if (!Number.isFinite(safe) || safe <= 0) return 0;
  return Math.round((safe + Number.EPSILON) * 100);
}
function formatPaymentMethodLabel(methodType, brand, last4) {
  const cleanBrand = brand ? brand.charAt(0).toUpperCase() + brand.slice(1) : null;
  if (cleanBrand && last4) return `${cleanBrand} \u2022\u2022\u2022\u2022 ${last4}`;
  if (methodType === "apple_pay") return "Apple Pay";
  if (methodType === "google_pay") return "Google Pay";
  if (methodType === "link") return "Link";
  if (methodType) return methodType.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
  return null;
}
function safeToIso(val) {
  if (!val) return (/* @__PURE__ */ new Date()).toISOString();
  if (val instanceof Date) return val.toISOString();
  try {
    const d = new Date(String(val));
    if (!Number.isNaN(d.getTime())) return d.toISOString();
  } catch {
  }
  return (/* @__PURE__ */ new Date()).toISOString();
}
function mapPaymentRow(row, customer, refundRows) {
  const mappedRefunds = refundRows?.map((r) => ({
    id: r.id,
    paymentId: r.paymentId,
    bookingId: r.bookingId,
    stripeRefundId: r.stripeRefundId,
    amount: Number(r.amount),
    currency: r.currency,
    reason: r.reason ?? null,
    status: r.status,
    createdByEmail: r.createdByEmail ?? null,
    createdAt: safeToIso(r.createdAt)
  }));
  return {
    id: row.id,
    bookingId: row.bookingId,
    customerId: row.customerId,
    bookingReference: row.bookingReference,
    stripeCustomerId: row.stripeCustomerId ?? null,
    stripeSessionId: row.stripeSessionId ?? null,
    stripePaymentIntentId: row.stripePaymentIntentId ?? null,
    transactionId: row.transactionId ?? null,
    amount: Number(row.amount),
    refundedAmount: Number(row.refundedAmount || 0),
    currency: row.currency || "EUR",
    status: row.status || "pending",
    paymentMethodType: row.paymentMethodType ?? null,
    cardBrand: row.cardBrand ?? null,
    cardLast4: row.cardLast4 ?? null,
    failureReason: row.failureReason ?? null,
    receiptUrl: row.receiptUrl ?? null,
    billingName: row.billingName ?? null,
    billingEmail: row.billingEmail ?? null,
    billingAddress: row.billingAddress ?? null,
    createdAt: safeToIso(row.createdAt),
    completedAt: row.completedAt ? safeToIso(row.completedAt) : null,
    updatedAt: safeToIso(row.updatedAt),
    customerName: customer?.fullName ?? row.billingName ?? null,
    customerEmail: customer?.email ?? row.billingEmail ?? null,
    customerPhone: customer?.phone ?? null,
    ...mappedRefunds ? { refunds: mappedRefunds } : {}
  };
}
function resolveNextPaymentStatus(current, incoming) {
  if (current === "refunded") return "refunded";
  if (current === "partially_refunded" && incoming !== "refunded") {
    return current;
  }
  if (current === "paid" && (incoming === "pending" || incoming === "processing" || incoming === "cancelled" || incoming === "failed")) {
    return "paid";
  }
  return incoming;
}
async function getLatestPaymentForBooking(bookingId) {
  const rows = await db.select().from(payments2).where(eq3(payments2.bookingId, bookingId)).orderBy(desc(payments2.id)).limit(5);
  if (rows.length === 0) return null;
  const authoritative = rows.find((r) => r.status === "paid" || r.status === "partially_refunded" || r.status === "refunded") || rows[0];
  const refunds = await db.select().from(paymentRefunds2).where(eq3(paymentRefunds2.paymentId, authoritative.id)).orderBy(desc(paymentRefunds2.id));
  return mapPaymentRow(authoritative, null, refunds);
}
async function blockVehicleForConfirmedBooking(bookingId) {
  const [booking] = await db.select().from(bookings2).where(eq3(bookings2.id, bookingId)).limit(1);
  if (!booking) return;
  const spanEnd = booking.tripType === "return" && booking.returnDate ? booking.returnDate : booking.outboundDate;
  await db.delete(vehicleAvailability2).where(eq3(vehicleAvailability2.bookingId, booking.id));
  await db.insert(vehicleAvailability2).values({
    vehicleId: booking.vehicleId,
    startDate: booking.outboundDate,
    endDate: spanEnd,
    reason: "booking",
    bookingId: booking.id,
    notes: `Paid & confirmed booking ${booking.reference}`
  });
}
async function extractChargeDetails(stripe, paymentIntentId) {
  if (!paymentIntentId) {
    return {
      transactionId: null,
      paymentMethodType: null,
      cardBrand: null,
      cardLast4: null,
      receiptUrl: null,
      failureReason: null
    };
  }
  try {
    const pi = await stripe.paymentIntents.retrieve(paymentIntentId, {
      expand: ["latest_charge"]
    });
    const charge = pi.latest_charge && typeof pi.latest_charge === "object" ? pi.latest_charge : null;
    const pmDetails = charge?.payment_method_details;
    const walletType = pmDetails?.card?.wallet?.type || null;
    const methodType = walletType || pmDetails?.type || pi.payment_method_types?.[0] || null;
    return {
      transactionId: charge?.id || pi.id,
      paymentMethodType: methodType,
      cardBrand: pmDetails?.card?.brand || null,
      cardLast4: pmDetails?.card?.last4 || null,
      receiptUrl: charge?.receipt_url || null,
      failureReason: pi.last_payment_error?.message || null
    };
  } catch (err) {
    console.warn("[stripe] Failed to expand PaymentIntent details:", err);
    return {
      transactionId: paymentIntentId,
      paymentMethodType: null,
      cardBrand: null,
      cardLast4: null,
      receiptUrl: null,
      failureReason: null
    };
  }
}
async function finalizePaidPayment(params) {
  const [existing] = await db.select().from(payments2).where(eq3(payments2.id, params.paymentRowId)).limit(1);
  if (!existing) return null;
  const alreadyPaid = existing.status === "paid" || existing.status === "partially_refunded" || existing.status === "refunded";
  const piId = params.stripePaymentIntentId || existing.stripePaymentIntentId || null;
  const details = isStripeConfigured() ? await extractChargeDetails(getStripeClient(), piId) : {
    transactionId: piId || existing.transactionId,
    paymentMethodType: existing.paymentMethodType,
    cardBrand: existing.cardBrand,
    cardLast4: existing.cardLast4,
    receiptUrl: existing.receiptUrl,
    failureReason: null
  };
  const nextStatus = resolveNextPaymentStatus(existing.status, "paid");
  const completedAt = existing.completedAt || /* @__PURE__ */ new Date();
  await db.update(payments2).set({
    status: nextStatus,
    stripePaymentIntentId: piId,
    stripeCustomerId: params.stripeCustomerId || existing.stripeCustomerId,
    transactionId: details.transactionId || existing.transactionId,
    paymentMethodType: details.paymentMethodType || existing.paymentMethodType,
    cardBrand: details.cardBrand || existing.cardBrand,
    cardLast4: details.cardLast4 || existing.cardLast4,
    receiptUrl: details.receiptUrl || existing.receiptUrl,
    failureReason: null,
    completedAt,
    lastWebhookEventId: params.eventId || existing.lastWebhookEventId,
    updatedAt: /* @__PURE__ */ new Date()
  }).where(eq3(payments2.id, existing.id));
  await db.update(bookings2).set({
    paymentStatus: nextStatus,
    status: "confirmed",
    updatedAt: /* @__PURE__ */ new Date()
  }).where(eq3(bookings2.id, existing.bookingId));
  try {
    await blockVehicleForConfirmedBooking(existing.bookingId);
  } catch (blkErr) {
    console.error("[stripe] Failed to create availability block:", blkErr);
  }
  if (!alreadyPaid) {
    try {
      const resolved = await params.resolveSnapshot(existing.bookingReference);
      const ownerCopyEmail = await params.resolveOwnerEmail();
      if (resolved) {
        const methodLabel = formatPaymentMethodLabel(
          details.paymentMethodType,
          details.cardBrand,
          details.cardLast4
        );
        const pdfBuffer = await generateQuotationPdfBuffer(resolved.snapshot, {
          status: nextStatus,
          transactionId: details.transactionId || piId,
          paymentMethodLabel: methodLabel,
          paidAt: completedAt.toISOString(),
          amountPaid: Number(existing.amount),
          refundedAmount: Number(existing.refundedAmount || 0)
        });
        const emailResult = await sendPaymentReceiptEmail(
          resolved.snapshot.customer.email,
          resolved.snapshot,
          pdfBuffer,
          {
            ownerCopyEmail,
            transactionId: details.transactionId || piId || existing.bookingReference,
            amountPaid: Number(existing.amount),
            paidAtIso: completedAt.toISOString(),
            paymentMethodLabel: methodLabel,
            receiptUrl: details.receiptUrl
          }
        );
        await db.insert(emailLogs2).values({
          bookingId: existing.bookingId,
          quotationReference: existing.bookingReference,
          recipientEmail: ownerCopyEmail && ownerCopyEmail !== resolved.snapshot.customer.email.toLowerCase() ? `${resolved.snapshot.customer.email} (CC: ${ownerCopyEmail})` : resolved.snapshot.customer.email,
          subject: `Payment Receipt & Booking Confirmation ${existing.bookingReference}`,
          status: emailResult.status,
          errorMessage: emailResult.errorMessage ?? null
        });
      }
    } catch (mailErr) {
      console.error("[stripe] Payment receipt email failed:", mailErr);
    }
  }
  return getLatestPaymentForBooking(existing.bookingId);
}
async function markPaymentFailed(params) {
  const [existing] = await db.select().from(payments2).where(eq3(payments2.id, params.paymentRowId)).limit(1);
  if (!existing) return null;
  const nextStatus = resolveNextPaymentStatus(existing.status, "failed");
  if (nextStatus !== "failed") {
    return getLatestPaymentForBooking(existing.bookingId);
  }
  const alreadyFailed = existing.status === "failed";
  await db.update(payments2).set({
    status: "failed",
    failureReason: params.failureReason || existing.failureReason || "Payment declined",
    lastWebhookEventId: params.eventId || existing.lastWebhookEventId,
    updatedAt: /* @__PURE__ */ new Date()
  }).where(eq3(payments2.id, existing.id));
  await db.update(bookings2).set({ paymentStatus: "failed", updatedAt: /* @__PURE__ */ new Date() }).where(eq3(bookings2.id, existing.bookingId));
  if (!alreadyFailed) {
    try {
      const resolved = await params.resolveSnapshot(existing.bookingReference);
      const ownerCopyEmail = await params.resolveOwnerEmail();
      if (resolved) {
        const retryUrl = `${params.siteOrigin}/checkout?ref=${encodeURIComponent(existing.bookingReference)}`;
        await sendPaymentFailedEmail(resolved.snapshot.customer.email, resolved.snapshot, {
          ownerCopyEmail,
          amount: Number(existing.amount),
          failureReason: params.failureReason || null,
          retryUrl
        });
      }
    } catch (mailErr) {
      console.error("[stripe] Payment failed notification error:", mailErr);
    }
  }
  return getLatestPaymentForBooking(existing.bookingId);
}
async function createOrReuseCheckoutSession(params) {
  const stripe = getStripeClient();
  const [booking] = await db.select().from(bookings2).where(eq3(bookings2.reference, params.reference)).limit(1);
  if (!booking) {
    throw Object.assign(new Error("Booking not found."), { statusCode: 404 });
  }
  const existingPaid = await db.select().from(payments2).where(
    and(
      eq3(payments2.bookingId, booking.id),
      inArray(payments2.status, ["paid", "partially_refunded", "refunded"])
    )
  ).limit(1);
  if (existingPaid.length > 0) {
    throw Object.assign(new Error("This booking has already been paid."), { statusCode: 409 });
  }
  const [customer] = await db.select().from(customers2).where(eq3(customers2.id, booking.customerId)).limit(1);
  const [vehicle] = await db.select().from(vehicles2).where(eq3(vehicles2.id, booking.vehicleId)).limit(1);
  const amountEur = Number(booking.totalAmount);
  const amountCents = euroToCents(amountEur);
  if (amountCents < 50) {
    throw Object.assign(new Error("Invalid booking amount for online payment."), { statusCode: 400 });
  }
  const recentSessions = await db.select().from(payments2).where(and(eq3(payments2.bookingId, booking.id), eq3(payments2.status, "pending"))).orderBy(desc(payments2.id)).limit(3);
  for (const prev of recentSessions) {
    if (prev.stripeSessionId && prev.amountCents === amountCents) {
      try {
        const s = await stripe.checkout.sessions.retrieve(prev.stripeSessionId);
        if (s.status === "open" && s.url) {
          return {
            sessionId: s.id,
            url: s.url,
            paymentId: prev.id,
            amount: amountEur,
            currency: "EUR"
          };
        }
      } catch {
      }
    }
  }
  const idempotencyKey = `ar-cs-${booking.reference}-${amountCents}-${crypto3.randomUUID().slice(0, 8)}`;
  const customerEmail = (params.billingEmail || customer?.email || "").trim().toLowerCase() || void 0;
  const routeText = booking.destination ? `${booking.departureLocation} \u2192 ${booking.destination}` : booking.departureLocation;
  const session = await stripe.checkout.sessions.create(
    {
      mode: "payment",
      currency: "eur",
      customer_email: customerEmail,
      client_reference_id: booking.reference,
      billing_address_collection: "auto",
      phone_number_collection: { enabled: true },
      payment_intent_data: {
        description: `AUTOCARES REHENE \u2014 ${booking.reference}`,
        metadata: {
          booking_id: String(booking.id),
          booking_reference: booking.reference,
          customer_id: String(booking.customerId)
        }
      },
      line_items: [
        {
          price_data: {
            currency: "eur",
            unit_amount: amountCents,
            product_data: {
              name: `AUTOCARES REHENE \u2014 ${booking.reference}`,
              description: `${vehicle?.name || "Private Coach"} | ${routeText} | ${booking.outboundDate}`.slice(0, 480)
            }
          },
          quantity: 1
        }
      ],
      metadata: {
        booking_id: String(booking.id),
        booking_reference: booking.reference,
        customer_id: String(booking.customerId)
      },
      success_url: `${params.siteOrigin}/payment-success?ref=${encodeURIComponent(booking.reference)}&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${params.siteOrigin}/payment-cancelled?ref=${encodeURIComponent(booking.reference)}&session_id={CHECKOUT_SESSION_ID}`
    },
    { idempotencyKey }
  );
  if (!session.url) {
    throw new Error("Stripe did not return a checkout URL.");
  }
  const [ins] = await db.insert(payments2).values({
    bookingId: booking.id,
    customerId: booking.customerId,
    bookingReference: booking.reference,
    stripeCustomerId: typeof session.customer === "string" ? session.customer : null,
    stripeSessionId: session.id,
    stripePaymentIntentId: typeof session.payment_intent === "string" ? session.payment_intent : null,
    amountCents,
    amount: amountEur.toFixed(2),
    refundedAmount: "0.00",
    currency: "EUR",
    status: "pending",
    billingName: params.billingName || customer?.fullName || null,
    billingEmail: customerEmail || null,
    billingAddress: params.billingAddress || null,
    idempotencyKey
  });
  await db.update(bookings2).set({ paymentStatus: "pending", updatedAt: /* @__PURE__ */ new Date() }).where(eq3(bookings2.id, booking.id));
  return {
    sessionId: session.id,
    url: session.url,
    paymentId: Number(ins.insertId),
    amount: amountEur,
    currency: "EUR"
  };
}
async function createOrReusePaymentIntent(params) {
  const stripe = getStripeClient();
  const [booking] = await db.select().from(bookings2).where(eq3(bookings2.reference, params.reference)).limit(1);
  if (!booking) {
    throw Object.assign(new Error("Booking not found."), { statusCode: 404 });
  }
  const existingPaid = await db.select().from(payments2).where(
    and(
      eq3(payments2.bookingId, booking.id),
      inArray(payments2.status, ["paid", "partially_refunded", "refunded"])
    )
  ).limit(1);
  if (existingPaid.length > 0) {
    throw Object.assign(new Error("This booking has already been paid."), { statusCode: 409 });
  }
  const [customer] = await db.select().from(customers2).where(eq3(customers2.id, booking.customerId)).limit(1);
  const amountEur = Number(booking.totalAmount);
  const amountCents = euroToCents(amountEur);
  if (amountCents < 50) {
    throw Object.assign(new Error("Invalid booking amount for online payment."), { statusCode: 400 });
  }
  const recentIntents = await db.select().from(payments2).where(and(eq3(payments2.bookingId, booking.id), eq3(payments2.status, "pending"))).orderBy(desc(payments2.id)).limit(3);
  for (const prev of recentIntents) {
    if (prev.stripePaymentIntentId && !prev.stripeSessionId && prev.amountCents === amountCents) {
      try {
        const pi2 = await stripe.paymentIntents.retrieve(prev.stripePaymentIntentId);
        if (pi2.client_secret && (pi2.status === "requires_payment_method" || pi2.status === "requires_confirmation" || pi2.status === "requires_action")) {
          return {
            clientSecret: pi2.client_secret,
            paymentIntentId: pi2.id,
            paymentId: prev.id,
            amount: amountEur,
            currency: "EUR"
          };
        }
      } catch {
      }
    }
  }
  const email = (params.billingEmail || customer?.email || "").trim().toLowerCase() || void 0;
  const idempotencyKey = `ar-pi-${booking.reference}-${amountCents}-${crypto3.randomUUID().slice(0, 8)}`;
  const pi = await stripe.paymentIntents.create(
    {
      amount: amountCents,
      currency: "eur",
      automatic_payment_methods: { enabled: true },
      receipt_email: email,
      description: `AUTOCARES REHENE \u2014 ${booking.reference}`,
      metadata: {
        booking_id: String(booking.id),
        booking_reference: booking.reference,
        customer_id: String(booking.customerId)
      }
    },
    { idempotencyKey }
  );
  if (!pi.client_secret) {
    throw new Error("Stripe did not return a PaymentIntent client secret.");
  }
  const [ins] = await db.insert(payments2).values({
    bookingId: booking.id,
    customerId: booking.customerId,
    bookingReference: booking.reference,
    stripePaymentIntentId: pi.id,
    transactionId: pi.id,
    amountCents,
    amount: amountEur.toFixed(2),
    refundedAmount: "0.00",
    currency: "EUR",
    status: "pending",
    billingName: params.billingName || customer?.fullName || null,
    billingEmail: email || null,
    billingAddress: params.billingAddress || null,
    idempotencyKey
  });
  await db.update(bookings2).set({ paymentStatus: "pending", updatedAt: /* @__PURE__ */ new Date() }).where(eq3(bookings2.id, booking.id));
  return {
    clientSecret: pi.client_secret,
    paymentIntentId: pi.id,
    paymentId: Number(ins.insertId),
    amount: amountEur,
    currency: "EUR"
  };
}
async function verifyAuthoritativePaymentStatus(params) {
  const [booking] = await db.select().from(bookings2).where(eq3(bookings2.reference, params.reference)).limit(1);
  if (!booking) {
    throw Object.assign(new Error("Booking not found."), { statusCode: 404 });
  }
  let targetRow;
  if (params.sessionId) {
    const [bySession] = await db.select().from(payments2).where(and(eq3(payments2.bookingId, booking.id), eq3(payments2.stripeSessionId, params.sessionId))).limit(1);
    targetRow = bySession;
  } else if (params.paymentIntentId) {
    const [byPi] = await db.select().from(payments2).where(
      and(
        eq3(payments2.bookingId, booking.id),
        eq3(payments2.stripePaymentIntentId, params.paymentIntentId)
      )
    ).limit(1);
    targetRow = byPi;
  }
  if (!targetRow) {
    const latest = await getLatestPaymentForBooking(booking.id);
    if (latest) {
      return {
        payment: latest,
        bookingPaymentStatus: booking.paymentStatus || latest.status
      };
    }
    return {
      payment: null,
      bookingPaymentStatus: booking.paymentStatus || "unpaid"
    };
  }
  if (isStripeConfigured() && targetRow.status !== "paid" && targetRow.status !== "refunded" && targetRow.status !== "partially_refunded") {
    const stripe = getStripeClient();
    try {
      if (targetRow.stripeSessionId) {
        const session = await stripe.checkout.sessions.retrieve(targetRow.stripeSessionId);
        if (session.payment_status === "paid") {
          const updated = await finalizePaidPayment({
            paymentRowId: targetRow.id,
            stripePaymentIntentId: typeof session.payment_intent === "string" ? session.payment_intent : null,
            stripeCustomerId: typeof session.customer === "string" ? session.customer : null,
            resolveSnapshot: params.resolveSnapshot,
            resolveOwnerEmail: params.resolveOwnerEmail
          });
          return { payment: updated, bookingPaymentStatus: updated?.status || "paid" };
        }
        if (session.status === "expired") {
          await db.update(payments2).set({ status: "cancelled", updatedAt: /* @__PURE__ */ new Date() }).where(eq3(payments2.id, targetRow.id));
          await db.update(bookings2).set({ paymentStatus: "cancelled", updatedAt: /* @__PURE__ */ new Date() }).where(eq3(bookings2.id, booking.id));
        }
      } else if (targetRow.stripePaymentIntentId) {
        const pi = await stripe.paymentIntents.retrieve(targetRow.stripePaymentIntentId);
        if (pi.status === "succeeded") {
          const updated = await finalizePaidPayment({
            paymentRowId: targetRow.id,
            stripePaymentIntentId: pi.id,
            stripeCustomerId: typeof pi.customer === "string" ? pi.customer : null,
            resolveSnapshot: params.resolveSnapshot,
            resolveOwnerEmail: params.resolveOwnerEmail
          });
          return { payment: updated, bookingPaymentStatus: updated?.status || "paid" };
        }
        if (pi.status === "processing") {
          await db.update(payments2).set({ status: "processing", updatedAt: /* @__PURE__ */ new Date() }).where(eq3(payments2.id, targetRow.id));
          await db.update(bookings2).set({ paymentStatus: "processing", updatedAt: /* @__PURE__ */ new Date() }).where(eq3(bookings2.id, booking.id));
        } else if (pi.status === "canceled") {
          await db.update(payments2).set({ status: "cancelled", updatedAt: /* @__PURE__ */ new Date() }).where(eq3(payments2.id, targetRow.id));
          await db.update(bookings2).set({ paymentStatus: "cancelled", updatedAt: /* @__PURE__ */ new Date() }).where(eq3(bookings2.id, booking.id));
        } else if (pi.status === "requires_payment_method" && pi.last_payment_error) {
          const updated = await markPaymentFailed({
            paymentRowId: targetRow.id,
            failureReason: pi.last_payment_error.message || "Payment declined",
            siteOrigin: params.siteOrigin,
            resolveSnapshot: params.resolveSnapshot,
            resolveOwnerEmail: params.resolveOwnerEmail
          });
          return { payment: updated, bookingPaymentStatus: updated?.status || "failed" };
        }
      }
    } catch (err) {
      console.warn("[stripe] Live status verification warning:", err);
    }
  }
  const fresh = await getLatestPaymentForBooking(booking.id);
  const [freshBooking] = await db.select({ paymentStatus: bookings2.paymentStatus }).from(bookings2).where(eq3(bookings2.id, booking.id)).limit(1);
  return {
    payment: fresh,
    bookingPaymentStatus: freshBooking?.paymentStatus || fresh?.status || "unpaid"
  };
}
async function processStripeWebhookEvent(params) {
  const webhookSecret = process.env["STRIPE_WEBHOOK_SECRET"]?.trim();
  if (!webhookSecret) {
    throw Object.assign(new Error("STRIPE_WEBHOOK_SECRET is not configured."), { statusCode: 503 });
  }
  if (!params.signature) {
    throw Object.assign(new Error("Missing Stripe-Signature header."), { statusCode: 400 });
  }
  const stripe = getStripeClient();
  const event = stripe.webhooks.constructEvent(params.rawBody, params.signature, webhookSecret);
  const [seen] = await db.select().from(stripeWebhookEvents2).where(eq3(stripeWebhookEvents2.eventId, event.id)).limit(1);
  if (seen) {
    return { received: true, duplicate: true, eventType: event.type };
  }
  const findPaymentRow = async (opts) => {
    if (opts.sessionId) {
      const [row] = await db.select().from(payments2).where(eq3(payments2.stripeSessionId, opts.sessionId)).limit(1);
      if (row) return row;
    }
    if (opts.paymentIntentId) {
      const [row] = await db.select().from(payments2).where(eq3(payments2.stripePaymentIntentId, opts.paymentIntentId)).limit(1);
      if (row) return row;
    }
    if (opts.reference) {
      const [row] = await db.select().from(payments2).where(eq3(payments2.bookingReference, opts.reference)).orderBy(desc(payments2.id)).limit(1);
      if (row) return row;
    }
    return null;
  };
  switch (event.type) {
    case "checkout.session.completed":
    case "checkout.session.async_payment_succeeded": {
      const session = event.data.object;
      const row = await findPaymentRow({
        sessionId: session.id,
        paymentIntentId: typeof session.payment_intent === "string" ? session.payment_intent : null,
        reference: session.metadata?.["booking_reference"] || session.client_reference_id
      });
      if (row && session.payment_status === "paid") {
        await finalizePaidPayment({
          paymentRowId: row.id,
          stripePaymentIntentId: typeof session.payment_intent === "string" ? session.payment_intent : null,
          stripeCustomerId: typeof session.customer === "string" ? session.customer : null,
          eventId: event.id,
          resolveSnapshot: params.resolveSnapshot,
          resolveOwnerEmail: params.resolveOwnerEmail
        });
      }
      break;
    }
    case "checkout.session.async_payment_failed": {
      const session = event.data.object;
      const row = await findPaymentRow({
        sessionId: session.id,
        reference: session.metadata?.["booking_reference"] || session.client_reference_id
      });
      if (row) {
        await markPaymentFailed({
          paymentRowId: row.id,
          failureReason: "Asynchronous payment failed.",
          eventId: event.id,
          siteOrigin: params.siteOrigin,
          resolveSnapshot: params.resolveSnapshot,
          resolveOwnerEmail: params.resolveOwnerEmail
        });
      }
      break;
    }
    case "checkout.session.expired": {
      const session = event.data.object;
      const row = await findPaymentRow({
        sessionId: session.id,
        reference: session.metadata?.["booking_reference"] || session.client_reference_id
      });
      if (row) {
        const nextStatus = resolveNextPaymentStatus(row.status, "cancelled");
        if (nextStatus === "cancelled") {
          await db.update(payments2).set({ status: "cancelled", lastWebhookEventId: event.id, updatedAt: /* @__PURE__ */ new Date() }).where(eq3(payments2.id, row.id));
          await db.update(bookings2).set({ paymentStatus: "cancelled", updatedAt: /* @__PURE__ */ new Date() }).where(eq3(bookings2.id, row.bookingId));
        }
      }
      break;
    }
    case "payment_intent.succeeded": {
      const pi = event.data.object;
      const row = await findPaymentRow({
        paymentIntentId: pi.id,
        reference: pi.metadata?.["booking_reference"] || null
      });
      if (row) {
        await finalizePaidPayment({
          paymentRowId: row.id,
          stripePaymentIntentId: pi.id,
          stripeCustomerId: typeof pi.customer === "string" ? pi.customer : null,
          eventId: event.id,
          resolveSnapshot: params.resolveSnapshot,
          resolveOwnerEmail: params.resolveOwnerEmail
        });
      }
      break;
    }
    case "payment_intent.processing": {
      const pi = event.data.object;
      const row = await findPaymentRow({
        paymentIntentId: pi.id,
        reference: pi.metadata?.["booking_reference"] || null
      });
      if (row) {
        const nextStatus = resolveNextPaymentStatus(row.status, "processing");
        if (nextStatus === "processing") {
          await db.update(payments2).set({ status: "processing", lastWebhookEventId: event.id, updatedAt: /* @__PURE__ */ new Date() }).where(eq3(payments2.id, row.id));
          await db.update(bookings2).set({ paymentStatus: "processing", updatedAt: /* @__PURE__ */ new Date() }).where(eq3(bookings2.id, row.bookingId));
        }
      }
      break;
    }
    case "payment_intent.payment_failed": {
      const pi = event.data.object;
      const row = await findPaymentRow({
        paymentIntentId: pi.id,
        reference: pi.metadata?.["booking_reference"] || null
      });
      if (row) {
        await markPaymentFailed({
          paymentRowId: row.id,
          failureReason: pi.last_payment_error?.message || "Payment declined",
          eventId: event.id,
          siteOrigin: params.siteOrigin,
          resolveSnapshot: params.resolveSnapshot,
          resolveOwnerEmail: params.resolveOwnerEmail
        });
      }
      break;
    }
    case "charge.refunded": {
      const charge = event.data.object;
      const piId = typeof charge.payment_intent === "string" ? charge.payment_intent : null;
      const row = await findPaymentRow({ paymentIntentId: piId });
      if (row) {
        const refundedEur = Math.round((charge.amount_refunded || 0) / 100 * 100) / 100;
        const totalEur = Number(row.amount);
        const nextStatus = refundedEur >= totalEur - 0.01 ? "refunded" : refundedEur > 0 ? "partially_refunded" : row.status;
        await db.update(payments2).set({
          refundedAmount: refundedEur.toFixed(2),
          status: nextStatus,
          lastWebhookEventId: event.id,
          updatedAt: /* @__PURE__ */ new Date()
        }).where(eq3(payments2.id, row.id));
        await db.update(bookings2).set({ paymentStatus: nextStatus, updatedAt: /* @__PURE__ */ new Date() }).where(eq3(bookings2.id, row.bookingId));
      }
      break;
    }
    default:
      break;
  }
  await db.insert(stripeWebhookEvents2).values({
    eventId: event.id,
    eventType: event.type
  });
  return { received: true, eventType: event.type };
}
async function issueAdminRefund(params) {
  const stripe = getStripeClient();
  const [row] = await db.select().from(payments2).where(eq3(payments2.id, params.paymentId)).limit(1);
  if (!row) {
    throw Object.assign(new Error("Payment record not found."), { statusCode: 404 });
  }
  if (row.status !== "paid" && row.status !== "partially_refunded") {
    throw Object.assign(new Error("Only paid or partially refunded transactions can be refunded."), {
      statusCode: 400
    });
  }
  if (!row.stripePaymentIntentId) {
    throw Object.assign(new Error("Missing Stripe PaymentIntent ID for this payment."), {
      statusCode: 400
    });
  }
  const totalAmount = Number(row.amount);
  const alreadyRefunded = Number(row.refundedAmount || 0);
  const remaining = Math.round((totalAmount - alreadyRefunded) * 100) / 100;
  if (remaining <= 0) {
    throw Object.assign(new Error("This payment has already been fully refunded."), {
      statusCode: 400
    });
  }
  const refundEur = params.amountEur !== void 0 && params.amountEur !== null ? Math.round(Number(params.amountEur) * 100) / 100 : remaining;
  if (!Number.isFinite(refundEur) || refundEur <= 0 || refundEur > remaining + 1e-3) {
    throw Object.assign(
      new Error(`Refund amount must be between \u20AC0.01 and \u20AC${remaining.toFixed(2)}.`),
      { statusCode: 400 }
    );
  }
  const refundCents = euroToCents(Math.min(refundEur, remaining));
  const stripeRefund = await stripe.refunds.create(
    {
      payment_intent: row.stripePaymentIntentId,
      amount: refundCents,
      reason: "requested_by_customer",
      metadata: {
        booking_reference: row.bookingReference,
        admin_email: params.adminEmail,
        note: (params.reason || "").slice(0, 200)
      }
    },
    { idempotencyKey: `ar-refund-${row.id}-${refundCents}-${alreadyRefunded.toFixed(2)}` }
  );
  const actualRefundEur = Math.round(stripeRefund.amount / 100 * 100) / 100;
  const newRefundedTotal = Math.round((alreadyRefunded + actualRefundEur) * 100) / 100;
  const nextStatus = newRefundedTotal >= totalAmount - 0.01 ? "refunded" : "partially_refunded";
  const [ins] = await db.insert(paymentRefunds2).values({
    paymentId: row.id,
    bookingId: row.bookingId,
    stripeRefundId: stripeRefund.id,
    amount: actualRefundEur.toFixed(2),
    currency: "EUR",
    reason: params.reason || null,
    status: stripeRefund.status || "succeeded",
    createdByEmail: params.adminEmail
  });
  await db.update(payments2).set({
    refundedAmount: newRefundedTotal.toFixed(2),
    status: nextStatus,
    updatedAt: /* @__PURE__ */ new Date()
  }).where(eq3(payments2.id, row.id));
  await db.update(bookings2).set({
    paymentStatus: nextStatus,
    ...nextStatus === "refunded" ? { status: "cancelled" } : {},
    updatedAt: /* @__PURE__ */ new Date()
  }).where(eq3(bookings2.id, row.bookingId));
  try {
    const resolved = await params.resolveSnapshot(row.bookingReference);
    const ownerCopyEmail = await params.resolveOwnerEmail();
    if (resolved) {
      await sendRefundConfirmationEmail(resolved.snapshot.customer.email, resolved.snapshot, {
        ownerCopyEmail,
        refundId: stripeRefund.id,
        refundAmount: actualRefundEur,
        totalPaid: totalAmount,
        isFullRefund: nextStatus === "refunded",
        reason: params.reason || null
      });
    }
  } catch (mailErr) {
    console.error("[stripe] Refund email failed:", mailErr);
  }
  const [createdRefund] = await db.select().from(paymentRefunds2).where(eq3(paymentRefunds2.id, Number(ins.insertId))).limit(1);
  const updatedPayment = await getLatestPaymentForBooking(row.bookingId);
  return {
    payment: updatedPayment,
    refund: {
      id: createdRefund.id,
      paymentId: createdRefund.paymentId,
      bookingId: createdRefund.bookingId,
      stripeRefundId: createdRefund.stripeRefundId,
      amount: Number(createdRefund.amount),
      currency: createdRefund.currency,
      reason: createdRefund.reason ?? null,
      status: createdRefund.status,
      createdByEmail: createdRefund.createdByEmail ?? null,
      createdAt: safeToIso(createdRefund.createdAt)
    }
  };
}

// src/utils/seo.ts
function isSafeAssetUrl(raw) {
  const trimmed = raw.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith("/")) {
    return !trimmed.startsWith("//") && !trimmed.includes("\\");
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}
function normalizeBaseUrl(rawUrl) {
  const fallback = "https://autocaresrehene.com";
  if (!rawUrl) return fallback;
  const trimmed = rawUrl.trim().replace(/\/+$/, "");
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "http:" || parsed.protocol === "https:") {
      return `${parsed.protocol}//${parsed.host}`;
    }
  } catch {
  }
  return fallback;
}
function buildRobotsTxt(baseUrl) {
  const origin = normalizeBaseUrl(baseUrl);
  return [
    "User-agent: *",
    "Allow: /",
    "Disallow: /owner",
    "Disallow: /owner/",
    "Disallow: /api/",
    "Disallow: /checkout",
    "Disallow: /payment-",
    "Disallow: /booking-confirmation",
    "",
    `Sitemap: ${origin}/sitemap.xml`,
    ""
  ].join("\n");
}
function buildSitemapXml(baseUrl, lastModDate) {
  const origin = normalizeBaseUrl(baseUrl);
  const lastmod = (lastModDate || (/* @__PURE__ */ new Date()).toISOString()).slice(0, 10);
  const urls = [
    { loc: `${origin}/`, changefreq: "weekly", priority: "1.0" }
  ];
  const entries = urls.map(
    (u) => `  <url>
    <loc>${u.loc}</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>${u.changefreq}</changefreq>
    <priority>${u.priority}</priority>
  </url>`
  ).join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries}
</urlset>
`;
}

// server.ts
var PORT = Number(process.env["PORT"] || 3e3);
var PUBLIC_ASSETS_DIR = path2.resolve(process.cwd(), "public", "assets");
var UPLOADS_DIR = path2.resolve(process.cwd(), "public", "uploads");
function createRateLimiter(windowMs, maxRequests) {
  const hits = /* @__PURE__ */ new Map();
  return (req, res, next) => {
    const now = Date.now();
    if (hits.size > 2e3) {
      for (const [key, entry] of hits) {
        if (now >= entry.resetAt) hits.delete(key);
      }
    }
    const clientIp = req.ip || req.socket.remoteAddress || "unknown";
    const record = hits.get(clientIp);
    if (record && now < record.resetAt) {
      if (record.count >= maxRequests) {
        res.status(429).json({
          error: "Too many requests. Please wait a moment and try again."
        });
        return;
      }
      record.count += 1;
    } else {
      hits.set(clientIp, { count: 1, resetAt: now + windowMs });
    }
    next();
  };
}
function resolveSiteOrigin(req) {
  const configured = process.env["APP_URL"]?.trim();
  if (configured) return normalizeBaseUrl(configured);
  const proto = req.headers["x-forwarded-proto"]?.toString().split(",")[0]?.trim() || req.protocol || "https";
  const host = req.headers["x-forwarded-host"]?.toString().split(",")[0]?.trim() || req.get("host") || "autocaresrehene.com";
  return normalizeBaseUrl(`${proto}://${host}`);
}
var COMPRESSIBLE_CONTENT_TYPE = /^(?:text\/|application\/(?:json|javascript|xml|xhtml\+xml)|image\/svg\+xml)/i;
function compressionMiddleware(req, res, next) {
  const acceptEncoding = String(req.headers["accept-encoding"] || "");
  const encoding = acceptEncoding.includes("br") ? "br" : acceptEncoding.includes("gzip") ? "gzip" : null;
  if (!encoding || req.method === "HEAD") {
    next();
    return;
  }
  const originalSend = res.send.bind(res);
  res.send = function patchedSend(body) {
    if (res.headersSent || res.getHeader("Content-Encoding")) {
      return originalSend(body);
    }
    const contentType = String(res.getHeader("Content-Type") || "");
    const buffer = Buffer.isBuffer(body) ? body : typeof body === "string" ? Buffer.from(body, "utf8") : null;
    if (!buffer || buffer.length < 1024 || !COMPRESSIBLE_CONTENT_TYPE.test(contentType)) {
      return originalSend(body);
    }
    try {
      const compressed = encoding === "br" ? zlib.brotliCompressSync(buffer, {
        params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 4 }
      }) : zlib.gzipSync(buffer, { level: 6 });
      res.setHeader("Content-Encoding", encoding);
      res.setHeader("Vary", "Accept-Encoding");
      res.setHeader("Content-Length", String(compressed.length));
      return originalSend(compressed);
    } catch {
      return originalSend(body);
    }
  };
  next();
}
function mapVehicle(row) {
  const parsedPhotos = parseJsonStringArray(row.photos);
  const pricingMode = row.pricingMode === "mixed" || row.pricingMode === "per_hour" ? row.pricingMode : "per_km";
  const downtimePricingMode = row.downtimePricingMode === "fixed" || row.downtimePricingMode === "per_idle_day" ? row.downtimePricingMode : null;
  const wheelchairSurchargeBase = row.wheelchairSurchargeBase === "total" ? "total" : "base_only";
  return {
    id: row.id,
    name: row.name,
    category: row.category,
    seats: row.seats,
    luggageCapacity: row.luggageCapacity ?? null,
    transmission: row.transmission ?? null,
    doors: row.doors ?? null,
    description: row.description ?? null,
    features: parseJsonStringArray(row.features),
    mainPhoto: row.mainPhoto,
    photos: parsedPhotos.length > 0 ? parsedPhotos : [row.mainPhoto],
    downtimeFee: Number(row.downtimeFee),
    pricingMode,
    oneWayRatePerKm: row.oneWayRatePerKm !== null && row.oneWayRatePerKm !== void 0 ? Number(row.oneWayRatePerKm) : null,
    returnRatePerKm: row.returnRatePerKm !== null && row.returnRatePerKm !== void 0 ? Number(row.returnRatePerKm) : null,
    hourlyRate: row.hourlyRate !== null && row.hourlyRate !== void 0 ? Number(row.hourlyRate) : null,
    mixedHourlyRate: row.mixedHourlyRate !== null && row.mixedHourlyRate !== void 0 ? Number(row.mixedHourlyRate) : null,
    mixedKmRate: row.mixedKmRate !== null && row.mixedKmRate !== void 0 ? Number(row.mixedKmRate) : null,
    downtimePricingMode,
    wheelchairSurchargePercent: row.wheelchairSurchargePercent !== null && row.wheelchairSurchargePercent !== void 0 ? Number(row.wheelchairSurchargePercent) : 30,
    wheelchairSurchargeBase,
    extraSuitcaseFee: row.extraSuitcaseFee !== null && row.extraSuitcaseFee !== void 0 ? Number(row.extraSuitcaseFee) : 5,
    marginPercent: row.marginPercent !== null && row.marginPercent !== void 0 ? Number(row.marginPercent) : 0,
    vatPercent: row.vatPercent !== null && row.vatPercent !== void 0 ? Number(row.vatPercent) : 0,
    tollsAndParking: row.tollsAndParking !== null && row.tollsAndParking !== void 0 ? Number(row.tollsAndParking) : 0,
    observatorioTier: row.observatorioTier ?? null,
    observatorioScenario: row.observatorioScenario ?? null,
    enabled: Boolean(row.enabled),
    sortOrder: row.sortOrder
  };
}
function mapPricing(row) {
  return {
    id: row.id,
    oneWayRatePerKm: Number(row.oneWayRatePerKm),
    returnRatePerKm: Number(row.returnRatePerKm),
    defaultDowntimeFee: Number(row.defaultDowntimeFee),
    downtimePricingMode: row.downtimePricingMode === "per_idle_day" ? "per_idle_day" : "fixed",
    valenciaHalfDayDurationHours: row.valenciaHalfDayDurationHours,
    valenciaHalfDayPrice: Number(row.valenciaHalfDayPrice),
    valenciaFullDayDurationHours: row.valenciaFullDayDurationHours,
    valenciaFullDayPrice: Number(row.valenciaFullDayPrice),
    depotEnabled: row.depotEnabled !== void 0 && row.depotEnabled !== null ? Boolean(row.depotEnabled) : true,
    depotAddress: row.depotAddress || "Parking - Valencia",
    depotLat: row.depotLat !== null && row.depotLat !== void 0 ? Number(row.depotLat) : 39.440861,
    depotLng: row.depotLng !== null && row.depotLng !== void 0 ? Number(row.depotLng) : -0.424505,
    oneWayDeadheadOutbound: row.oneWayDeadheadOutbound !== void 0 && row.oneWayDeadheadOutbound !== null ? Boolean(row.oneWayDeadheadOutbound) : true,
    oneWayDeadheadReturn: Boolean(row.oneWayDeadheadReturn),
    returnDeadheadOutbound: row.returnDeadheadOutbound !== void 0 && row.returnDeadheadOutbound !== null ? Boolean(row.returnDeadheadOutbound) : true,
    returnDeadheadReturn: Boolean(row.returnDeadheadReturn)
  };
}
function safeToIsoString(val) {
  if (!val) return (/* @__PURE__ */ new Date()).toISOString();
  if (val instanceof Date) return val.toISOString();
  try {
    const d = new Date(val);
    if (!isNaN(d.getTime())) return d.toISOString();
  } catch {
  }
  return (/* @__PURE__ */ new Date()).toISOString();
}
function mapBookingRow(b, customer, vehicle, logs) {
  return {
    id: b.id,
    reference: b.reference,
    customerId: b.customerId,
    vehicleId: b.vehicleId,
    tripType: b.tripType,
    tourPackage: b.tourPackage ?? null,
    departureLocation: b.departureLocation,
    destination: b.destination,
    intermediateStops: parseJsonStringArray(b.intermediateStops),
    outboundDate: b.outboundDate,
    outboundTime: b.outboundTime,
    returnDate: b.returnDate ?? null,
    returnTime: b.returnTime ?? null,
    passengers: b.passengers,
    luggageCount: b.luggageCount,
    wheelchairCount: Number(b.wheelchairCount || 0),
    extraSuitcaseCount: Number(b.extraSuitcaseCount || 0),
    outboundDistanceKm: Number(b.outboundDistanceKm),
    returnDistanceKm: Number(b.returnDistanceKm),
    totalDistanceKm: Number(b.totalDistanceKm),
    depotAddress: b.depotAddress ?? null,
    deadheadOutboundKm: Number(b.deadheadOutboundKm || 0),
    deadheadReturnKm: Number(b.deadheadReturnKm || 0),
    deadheadKm: Number(b.deadheadKm || 0),
    deadheadDurationHours: Number(b.deadheadDurationHours || 0),
    deadheadCharge: Number(b.deadheadCharge || 0),
    durationHours: Number(b.durationHours || 0),
    idleDays: b.idleDays,
    pricingMode: b.pricingMode === "mixed" || b.pricingMode === "per_hour" ? b.pricingMode : "per_km",
    ratePerKm: Number(b.ratePerKm),
    hourlyRate: Number(b.hourlyRate || 0),
    mixedKmRate: Number(b.mixedKmRate || 0),
    basePrice: Number(b.basePrice),
    downtimeCharge: Number(b.downtimeCharge),
    downtimeOverride: b.downtimeOverride !== null ? Number(b.downtimeOverride) : null,
    wheelchairSurchargePercent: Number(b.wheelchairSurchargePercent ?? 30),
    wheelchairSurcharge: Number(b.wheelchairSurcharge || 0),
    extraSuitcaseFee: Number(b.extraSuitcaseFee ?? 5),
    extraSuitcaseCharge: Number(b.extraSuitcaseCharge || 0),
    tollsAndParking: Number(b.tollsAndParking || 0),
    marginPercent: Number(b.marginPercent || 0),
    marginAmount: Number(b.marginAmount || 0),
    subtotalExVat: Number(b.subtotalExVat || b.totalAmount),
    vatPercent: Number(b.vatPercent || 0),
    vatAmount: Number(b.vatAmount || 0),
    fixedTourPrice: b.fixedTourPrice !== null ? Number(b.fixedTourPrice) : null,
    tourDurationHours: b.tourDurationHours ?? null,
    totalAmount: Number(b.totalAmount),
    currency: b.currency,
    status: b.status,
    paymentStatus: b.paymentStatus || "unpaid",
    comments: b.comments ?? null,
    language: b.language || "es",
    routePolyline: b.routePolyline ?? null,
    createdAt: safeToIsoString(b.createdAt),
    updatedAt: safeToIsoString(b.updatedAt),
    customer: customer ? {
      id: customer.id,
      fullName: customer.fullName,
      email: customer.email,
      phone: customer.phone,
      companyName: customer.companyName ?? null,
      preferredLanguage: customer.preferredLanguage || "es"
    } : void 0,
    vehicle: vehicle ? mapVehicle(vehicle) : void 0,
    emailLogs: logs?.map((l) => ({
      id: l.id,
      bookingId: l.bookingId,
      quotationReference: l.quotationReference,
      recipientEmail: l.recipientEmail,
      subject: l.subject,
      status: l.status,
      errorMessage: l.errorMessage ?? null,
      sentAt: safeToIsoString(l.sentAt)
    }))
  };
}
function buildSnapshotFromEntities(b, customer, vehicle, pricing) {
  const wcCount = Math.max(0, Number(b.wheelchairCount || 0));
  const scCount = Math.max(0, Number(b.extraSuitcaseCount || 0));
  const wcPercent = Number(b.wheelchairSurchargePercent ?? vehicle.wheelchairSurchargePercent ?? 30);
  const wcBase = vehicle.wheelchairSurchargeBase === "total" ? "total" : "base_only";
  const baseForWc = b.tripType === "valencia_tour" ? Number(b.fixedTourPrice || b.basePrice || 0) : Number(b.basePrice || 0);
  const wcTarget = wcBase === "total" ? baseForWc + Number(b.downtimeCharge || 0) : baseForWc;
  const storedWcSurcharge = Number(b.wheelchairSurcharge || 0);
  const wheelchairSurcharge = wcCount > 0 ? storedWcSurcharge > 0 ? storedWcSurcharge : Math.round(wcTarget * (wcPercent / 100) * 100) / 100 : 0;
  const extraSuitcaseFee = Number(b.extraSuitcaseFee ?? vehicle.extraSuitcaseFee ?? 5);
  const storedScCharge = Number(b.extraSuitcaseCharge || 0);
  const extraSuitcaseCharge = scCount > 0 ? storedScCharge > 0 ? storedScCharge : Math.round(scCount * extraSuitcaseFee * 100) / 100 : 0;
  const pricingMode = b.pricingMode === "mixed" || b.pricingMode === "per_hour" ? b.pricingMode : "per_km";
  const effectiveDowntimeMode = vehicle.downtimePricingMode === "fixed" || vehicle.downtimePricingMode === "per_idle_day" ? vehicle.downtimePricingMode : pricing.downtimePricingMode;
  return {
    reference: b.reference,
    quotationDate: safeToIsoString(b.createdAt).slice(0, 10),
    tripType: b.tripType,
    tourPackage: b.tourPackage ?? null,
    tourDurationHours: b.tourDurationHours ?? null,
    departureLocation: b.departureLocation,
    destination: b.destination,
    intermediateStops: parseJsonStringArray(b.intermediateStops),
    outboundDate: b.outboundDate,
    outboundTime: b.outboundTime,
    returnDate: b.returnDate ?? null,
    returnTime: b.returnTime ?? null,
    passengers: b.passengers,
    luggageCount: b.luggageCount,
    wheelchairCount: wcCount,
    extraSuitcaseCount: scCount,
    wheelchairSurchargePercent: wcPercent,
    wheelchairSurchargeBase: wcBase,
    wheelchairSurcharge,
    extraSuitcaseFee,
    extraSuitcaseCharge,
    vehicleName: vehicle.name,
    vehicleCategory: vehicle.category,
    vehicleSeats: vehicle.seats,
    outboundDistanceKm: Number(b.outboundDistanceKm),
    returnDistanceKm: Number(b.returnDistanceKm),
    totalDistanceKm: Number(b.totalDistanceKm),
    depotAddress: b.depotAddress ?? null,
    deadheadOutboundKm: Number(b.deadheadOutboundKm || 0),
    deadheadReturnKm: Number(b.deadheadReturnKm || 0),
    deadheadKm: Number(b.deadheadKm || 0),
    deadheadDurationHours: Number(b.deadheadDurationHours || 0),
    deadheadCharge: Number(b.deadheadCharge || 0),
    durationHours: Number(b.durationHours || 0),
    idleDays: b.idleDays,
    pricingMode,
    ratePerKm: Number(b.ratePerKm),
    hourlyRate: Number(b.hourlyRate || 0),
    mixedKmRate: Number(b.mixedKmRate || 0),
    basePrice: Number(b.basePrice),
    downtimeCharge: Number(b.downtimeCharge),
    tollsAndParking: Number(b.tollsAndParking || 0),
    marginPercent: Number(b.marginPercent || 0),
    marginAmount: Number(b.marginAmount || 0),
    subtotalExVat: Number(b.subtotalExVat || b.totalAmount),
    vatPercent: Number(b.vatPercent || 0),
    vatAmount: Number(b.vatAmount || 0),
    downtimePricingMode: effectiveDowntimeMode,
    fixedTourPrice: b.fixedTourPrice !== null ? Number(b.fixedTourPrice) : null,
    totalAmount: Number(b.totalAmount),
    currency: b.currency,
    customer: {
      fullName: customer.fullName,
      email: customer.email,
      phone: customer.phone,
      companyName: customer.companyName ?? null
    },
    comments: b.comments ?? null,
    language: b.language || "es"
  };
}
function normalizeQuotationSnapshot(s) {
  const c = s?.customer || {};
  return {
    reference: s?.reference || "AR-GENERAL",
    quotationDate: s?.quotationDate || (/* @__PURE__ */ new Date()).toISOString().slice(0, 10),
    tripType: s?.tripType || "one_way",
    tourPackage: s?.tourPackage || null,
    tourDurationHours: s?.tourDurationHours || null,
    departureLocation: s?.departureLocation || "Departure",
    destination: s?.destination || "Destination",
    intermediateStops: Array.isArray(s?.intermediateStops) ? s.intermediateStops : [],
    outboundDate: s?.outboundDate || (/* @__PURE__ */ new Date()).toISOString().slice(0, 10),
    outboundTime: s?.outboundTime || "09:00",
    returnDate: s?.returnDate || null,
    returnTime: s?.returnTime || null,
    passengers: Number(s?.passengers || 1),
    luggageCount: Number(s?.luggageCount || 0),
    wheelchairCount: Number(s?.wheelchairCount || 0),
    extraSuitcaseCount: Number(s?.extraSuitcaseCount || 0),
    wheelchairSurchargePercent: Number(s?.wheelchairSurchargePercent ?? 30),
    wheelchairSurchargeBase: s?.wheelchairSurchargeBase === "total" ? "total" : "base_only",
    wheelchairSurcharge: Number(s?.wheelchairSurcharge || 0),
    extraSuitcaseFee: Number(s?.extraSuitcaseFee ?? 5),
    extraSuitcaseCharge: Number(s?.extraSuitcaseCharge || 0),
    vehicleName: s?.vehicleName || "Coach",
    vehicleCategory: s?.vehicleCategory || "Touring Coach",
    vehicleSeats: Number(s?.vehicleSeats || 50),
    outboundDistanceKm: Number(s?.outboundDistanceKm || 0),
    returnDistanceKm: Number(s?.returnDistanceKm || 0),
    totalDistanceKm: Number(s?.totalDistanceKm || 0),
    depotAddress: s?.depotAddress || null,
    deadheadOutboundKm: Number(s?.deadheadOutboundKm || 0),
    deadheadReturnKm: Number(s?.deadheadReturnKm || 0),
    deadheadKm: Number(s?.deadheadKm || 0),
    deadheadDurationHours: Number(s?.deadheadDurationHours || 0),
    deadheadCharge: Number(s?.deadheadCharge || 0),
    durationHours: Number(s?.durationHours || 0),
    idleDays: Number(s?.idleDays || 0),
    pricingMode: s?.pricingMode === "mixed" || s?.pricingMode === "per_hour" ? s.pricingMode : "per_km",
    ratePerKm: Number(s?.ratePerKm || 0),
    hourlyRate: Number(s?.hourlyRate || 0),
    mixedKmRate: Number(s?.mixedKmRate || 0),
    basePrice: Number(s?.basePrice || 0),
    downtimeCharge: Number(s?.downtimeCharge || 0),
    tollsAndParking: Number(s?.tollsAndParking || 0),
    marginPercent: Number(s?.marginPercent || 0),
    marginAmount: Number(s?.marginAmount || 0),
    subtotalExVat: Number(s?.subtotalExVat ?? s?.totalAmount ?? 0),
    vatPercent: Number(s?.vatPercent || 0),
    vatAmount: Number(s?.vatAmount || 0),
    downtimePricingMode: s?.downtimePricingMode || "fixed",
    fixedTourPrice: s?.fixedTourPrice !== null && s?.fixedTourPrice !== void 0 ? Number(s.fixedTourPrice) : null,
    totalAmount: Number(s?.totalAmount || 0),
    currency: s?.currency || "EUR",
    customer: {
      fullName: c.fullName || "Valued Client",
      email: c.email || "info@autocaresrehene.com",
      phone: c.phone || "+34692380185",
      companyName: c.companyName || null
    },
    comments: s?.comments || null,
    language: s?.language || "es"
  };
}
async function resolveQuotationSnapshotAndStatus(ref) {
  try {
    const [booking] = await db.select().from(bookings2).where(eq4(bookings2.reference, ref)).limit(1);
    if (!booking) {
      const [quotationRow] = await db.select().from(quotations2).where(eq4(quotations2.reference, ref)).limit(1);
      if (quotationRow && quotationRow.snapshot) {
        const parsed = parseJsonObject(quotationRow.snapshot);
        if (parsed) {
          return { snapshot: normalizeQuotationSnapshot(parsed), status: "new" };
        }
      }
      return null;
    }
    const [customer] = await db.select().from(customers2).where(eq4(customers2.id, booking.customerId)).limit(1);
    let [vehicle] = await db.select().from(vehicles2).where(eq4(vehicles2.id, booking.vehicleId)).limit(1);
    if (!vehicle || Number(vehicle.seats) < Number(booking.passengers)) {
      const allEnabled = await db.select().from(vehicles2).where(eq4(vehicles2.enabled, true));
      const fitting = allEnabled.filter((v) => Number(v.seats) >= Number(booking.passengers)).sort((a, b) => Number(a.seats) - Number(b.seats));
      if (fitting.length > 0) {
        vehicle = fitting[0];
      }
    }
    const [pricingRow] = await db.select().from(pricingSettings2).limit(1);
    const pricing = pricingRow ? mapPricing(pricingRow) : {
      id: 1,
      oneWayRatePerKm: 3,
      returnRatePerKm: 1.5,
      defaultDowntimeFee: 400,
      downtimePricingMode: "fixed",
      valenciaHalfDayDurationHours: 5,
      valenciaHalfDayPrice: 500,
      valenciaFullDayDurationHours: 10,
      valenciaFullDayPrice: 1e3,
      depotEnabled: true,
      depotAddress: "Parking - Valencia",
      depotLat: 39.440861,
      depotLng: -0.424505,
      oneWayDeadheadOutbound: true,
      oneWayDeadheadReturn: false,
      returnDeadheadOutbound: true,
      returnDeadheadReturn: false
    };
    const rawSnap = buildSnapshotFromEntities(
      booking,
      customer || { fullName: "Valued Client", email: "info@autocaresrehene.com", phone: "+34692380185", companyName: null },
      vehicle || { id: booking.vehicleId, name: "Coach", category: "Touring Coach", seats: 50 },
      pricing
    );
    const snapshot = normalizeQuotationSnapshot(rawSnap);
    return { snapshot, status: booking.status };
  } catch (err) {
    console.error("resolveQuotationSnapshotAndStatus error:", err);
    return null;
  }
}
async function resolveOwnerNotificationEmail() {
  const envEmail = process.env["OWNER_NOTIFICATION_EMAIL"]?.trim().toLowerCase();
  if (envEmail && z.string().email().safeParse(envEmail).success) {
    return envEmail;
  }
  const [ownerRow] = await db.select({ email: users2.email }).from(users2).where(eq4(users2.role, "owner")).limit(1);
  return ownerRow?.email?.trim().toLowerCase() || null;
}
var createBookingSchema = z.object({
  tripType: z.enum(["one_way", "return", "valencia_tour"]),
  tourPackage: z.enum(["half_day", "full_day"]).nullable().optional(),
  departureLocation: z.string().trim().min(2).max(300),
  destination: z.string().trim().max(300).optional(),
  intermediateStops: z.array(z.string().trim().min(1).max(300)).max(8).optional().default([]),
  outboundDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  outboundTime: z.string().regex(/^\d{2}:\d{2}$/),
  returnDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional(),
  returnTime: z.string().regex(/^\d{2}:\d{2}$/).nullable().optional(),
  passengers: z.number().int().min(1).max(200),
  luggageCount: z.number().int().min(0).max(500).default(0),
  wheelchairCount: z.number().int().min(0).max(100).default(0),
  extraSuitcaseCount: z.number().int().min(0).max(200).default(0),
  vehicleId: z.number().int().positive(),
  outboundDistanceKm: z.number().min(0).max(2e4).default(0),
  returnDistanceKm: z.number().min(0).max(2e4).optional(),
  durationMinutes: z.number().min(0).max(2e4).optional(),
  deadheadOutboundKm: z.number().min(0).max(1e4).default(0),
  deadheadReturnKm: z.number().min(0).max(1e4).default(0),
  deadheadDurationMinutes: z.number().min(0).max(2e4).optional(),
  routePolyline: z.string().max(1e5).nullable().optional(),
  language: z.enum(["en", "fr", "es"]).default("es"),
  customer: z.object({
    fullName: z.string().trim().min(2).max(150),
    email: z.string().trim().email().max(200),
    phone: z.string().trim().min(6).max(50),
    companyName: z.string().trim().max(150).nullable().optional()
  }),
  comments: z.string().trim().max(2e3).nullable().optional()
});
var pricingUpdateSchema = z.object({
  oneWayRatePerKm: z.number().min(0.1).max(100),
  returnRatePerKm: z.number().min(0.1).max(100),
  defaultDowntimeFee: z.number().min(0).max(5e4),
  downtimePricingMode: z.enum(["fixed", "per_idle_day"]),
  valenciaHalfDayDurationHours: z.number().int().min(1).max(24),
  valenciaHalfDayPrice: z.number().min(1).max(5e4),
  valenciaFullDayDurationHours: z.number().int().min(1).max(24),
  valenciaFullDayPrice: z.number().min(1).max(5e4),
  depotEnabled: z.boolean().default(true),
  depotAddress: z.string().trim().min(2).max(500).default("Parking - Valencia"),
  depotLat: z.number().min(-90).max(90).nullable().optional(),
  depotLng: z.number().min(-180).max(180).nullable().optional(),
  oneWayDeadheadOutbound: z.boolean().default(true),
  oneWayDeadheadReturn: z.boolean().default(false),
  returnDeadheadOutbound: z.boolean().default(true),
  returnDeadheadReturn: z.boolean().default(false)
});
var safeAssetUrlSchema = z.string().trim().min(1).max(500).refine(isSafeAssetUrl, { message: "Image URL must be a valid relative path or https URL." });
var vehicleUpsertSchema = z.object({
  name: z.string().trim().min(2).max(160),
  category: z.string().trim().min(2).max(80),
  seats: z.number().int().min(4).max(150),
  luggageCapacity: z.number().int().min(0).max(300).nullable().optional(),
  transmission: z.string().trim().max(40).nullable().optional(),
  doors: z.number().int().min(1).max(6).nullable().optional(),
  description: z.string().trim().max(1200).nullable().optional(),
  features: z.array(z.string().trim().min(1).max(100)).max(24).default([]),
  mainPhoto: safeAssetUrlSchema,
  photos: z.array(safeAssetUrlSchema).max(20).default([]),
  downtimeFee: z.number().min(0).max(5e4).default(400),
  pricingMode: z.enum(["per_km", "mixed", "per_hour"]).default("per_km"),
  oneWayRatePerKm: z.number().min(0).max(100).nullable().optional(),
  returnRatePerKm: z.number().min(0).max(100).nullable().optional(),
  hourlyRate: z.number().min(0).max(5e3).nullable().optional(),
  mixedHourlyRate: z.number().min(0).max(5e3).nullable().optional(),
  mixedKmRate: z.number().min(0).max(100).nullable().optional(),
  downtimePricingMode: z.enum(["fixed", "per_idle_day"]).nullable().optional(),
  wheelchairSurchargePercent: z.number().min(0).max(200).default(30),
  wheelchairSurchargeBase: z.enum(["base_only", "total"]).default("base_only"),
  extraSuitcaseFee: z.number().min(0).max(500).default(5),
  marginPercent: z.number().min(0).max(200).default(0),
  vatPercent: z.number().min(0).max(50).default(0),
  tollsAndParking: z.number().min(0).max(5e4).default(0),
  observatorioTier: z.enum(["over_55", "39_55", "26_38", "10_25", "custom"]).nullable().optional(),
  observatorioScenario: z.enum(["bajo", "media", "alto", "custom"]).nullable().optional(),
  enabled: z.boolean().default(true),
  sortOrder: z.number().int().min(0).max(1e3).optional()
});
var bookingPatchSchema = z.object({
  status: z.enum(["new", "pending", "quotation_sent", "confirmed", "completed", "cancelled"]).optional(),
  vehicleId: z.number().int().positive().optional(),
  departureLocation: z.string().trim().min(2).max(300).optional(),
  destination: z.string().trim().min(2).max(300).optional(),
  outboundDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  outboundTime: z.string().regex(/^\d{2}:\d{2}$/).optional(),
  returnDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional(),
  returnTime: z.string().regex(/^\d{2}:\d{2}$/).nullable().optional(),
  passengers: z.number().int().min(1).max(200).optional(),
  luggageCount: z.number().int().min(0).max(500).optional(),
  outboundDistanceKm: z.number().min(0).max(2e4).optional(),
  returnDistanceKm: z.number().min(0).max(2e4).optional(),
  downtimeOverride: z.number().min(0).max(5e4).nullable().optional(),
  tollsAndParking: z.number().min(0).max(5e4).nullable().optional(),
  totalAmountOverride: z.number().min(0).max(5e5).nullable().optional(),
  comments: z.string().trim().max(2e3).nullable().optional()
});
var availabilityBlockSchema = z.object({
  vehicleId: z.number().int().positive(),
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  reason: z.enum(["manual_block", "maintenance"]).default("manual_block"),
  notes: z.string().trim().max(500).nullable().optional()
});
async function startServer() {
  const app = express();
  app.disable("x-powered-by");
  app.set("trust proxy", 1);
  app.use((_req, res, next) => {
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
    res.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=(self)");
    res.setHeader("Cross-Origin-Opener-Policy", "same-origin-allow-popups");
    next();
  });
  app.use(compressionMiddleware);
  app.post(
    "/api/stripe/webhook",
    express.raw({ type: "application/json", limit: "2mb" }),
    async (req, res) => {
      try {
        await ensureDatabaseBootstrapped();
        const sig = req.headers["stripe-signature"];
        const rawBody = Buffer.isBuffer(req.body) ? req.body : Buffer.from(typeof req.body === "string" ? req.body : JSON.stringify(req.body || ""));
        const result = await processStripeWebhookEvent({
          rawBody,
          signature: typeof sig === "string" ? sig : void 0,
          siteOrigin: resolveSiteOrigin(req),
          resolveSnapshot: resolveQuotationSnapshotAndStatus,
          resolveOwnerEmail: resolveOwnerNotificationEmail
        });
        res.status(200).json(result);
      } catch (err) {
        const status = err?.statusCode || 400;
        console.error("[stripe/webhook] Rejected event:", err instanceof Error ? err.message : err);
        res.status(status).json({
          error: err instanceof Error ? err.message : "Webhook signature verification failed."
        });
      }
    }
  );
  app.use(express.json({ limit: "15mb" }));
  const bookingRateLimit = createRateLimiter(15 * 60 * 1e3, 20);
  const emailRateLimit = createRateLimiter(15 * 60 * 1e3, 15);
  if (!fs2.existsSync(UPLOADS_DIR)) {
    fs2.mkdirSync(UPLOADS_DIR, { recursive: true });
  }
  app.get("/robots.txt", (req, res) => {
    res.setHeader("Content-Type", "text/plain; charset=utf-8");
    res.setHeader("Cache-Control", "public, max-age=3600");
    res.send(buildRobotsTxt(resolveSiteOrigin(req)));
  });
  app.get("/sitemap.xml", (req, res) => {
    res.setHeader("Content-Type", "application/xml; charset=utf-8");
    res.setHeader("Cache-Control", "public, max-age=3600");
    res.send(buildSitemapXml(resolveSiteOrigin(req)));
  });
  app.use("/assets", (req, res, next) => {
    if ((req.method === "GET" || req.method === "HEAD") && String(req.headers["accept"] || "").includes("image/webp") && /\.(?:jpe?g|png)$/i.test(req.path)) {
      const cleanRel = req.path.replace(/^\/+/, "").replace(/\.(?:jpe?g|png)$/i, ".webp");
      const webpPath = path2.resolve(PUBLIC_ASSETS_DIR, cleanRel);
      if (webpPath.startsWith(PUBLIC_ASSETS_DIR + path2.sep) && fs2.existsSync(webpPath)) {
        res.setHeader("Vary", "Accept");
        res.setHeader("Content-Type", "image/webp");
        res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
        res.sendFile(webpPath);
        return;
      }
    }
    next();
  });
  app.use(
    "/assets",
    express.static(PUBLIC_ASSETS_DIR, {
      maxAge: "365d",
      immutable: true,
      etag: true
    })
  );
  app.use(
    "/uploads",
    express.static(UPLOADS_DIR, {
      maxAge: "365d",
      immutable: true,
      etag: true
    })
  );
  app.get("/api/health", async (_req, res) => {
    const health = await checkMysqlHealth();
    res.status(health.ok ? 200 : 503).json({
      status: health.ok ? "ok" : "degraded",
      database: health.ok ? "mysql_connected" : "mysql_unavailable",
      ...health.code ? { code: health.code } : {},
      ...health.missingEnv ? { missingEnv: health.missingEnv } : {},
      timestamp: (/* @__PURE__ */ new Date()).toISOString()
    });
  });
  app.use("/api", async (_req, res, next) => {
    try {
      await ensureDatabaseBootstrapped();
      next();
    } catch (err) {
      console.error("Database bootstrap failed:", err);
      res.status(503).json({ error: "Database service temporarily unavailable." });
    }
  });
  app.get("/api/bootstrap", async (_req, res) => {
    try {
      const [pricingRow] = await db.select().from(pricingSettings2).limit(1);
      const vehicleRows = await db.select().from(vehicles2).where(eq4(vehicles2.enabled, true));
      const blockRows = await db.select().from(vehicleAvailability2);
      res.setHeader("Cache-Control", "public, max-age=30, stale-while-revalidate=120");
      res.json({
        pricing: mapPricing(pricingRow),
        vehicles: vehicleRows.map(mapVehicle).sort((a, b) => a.seats - b.seats || a.sortOrder - b.sortOrder),
        availabilityBlocks: blockRows.map((b) => ({
          id: b.id,
          vehicleId: b.vehicleId,
          startDate: b.startDate,
          endDate: b.endDate,
          reason: b.reason,
          bookingId: b.bookingId ?? null,
          notes: null
        }))
      });
    } catch (err) {
      console.error("GET /api/bootstrap failed:", err);
      res.status(500).json({ error: "Failed to load fleet and pricing configuration." });
    }
  });
  app.post("/api/bookings", bookingRateLimit, async (req, res) => {
    try {
      const parsed = createBookingSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({
          error: "Invalid booking information.",
          details: parsed.error.flatten().fieldErrors
        });
        return;
      }
      const data = parsed.data;
      if (data.tripType !== "valencia_tour" && (!data.destination || data.destination.length < 2)) {
        res.status(400).json({ error: "Destination is required for point-to-point trips." });
        return;
      }
      if (data.tripType !== "valencia_tour" && data.outboundDistanceKm <= 0) {
        res.status(400).json({
          error: "Valid road driving distance calculated by Google Maps is required."
        });
        return;
      }
      if (data.tripType === "return") {
        if (!data.returnDate) {
          res.status(400).json({ error: "Return date is required for return trips." });
          return;
        }
        if (data.returnDate < data.outboundDate) {
          res.status(400).json({ error: "Return date cannot be earlier than departure date." });
          return;
        }
      }
      let [vehicle] = await db.select().from(vehicles2).where(and2(eq4(vehicles2.id, data.vehicleId), eq4(vehicles2.enabled, true))).limit(1);
      if (!vehicle || Number(vehicle.seats) < Number(data.passengers)) {
        const allEnabledVehicles = await db.select().from(vehicles2).where(eq4(vehicles2.enabled, true));
        const fitting = allEnabledVehicles.filter((v) => Number(v.seats) >= Number(data.passengers)).sort((a, b) => Number(a.seats) - Number(b.seats));
        if (fitting.length > 0) {
          vehicle = fitting[0];
        } else if (!vehicle) {
          res.status(404).json({ error: "Selected coach is not available." });
          return;
        }
      }
      const spanEnd = data.tripType === "return" && data.returnDate ? data.returnDate : data.outboundDate;
      const existingBlocks = await db.select().from(vehicleAvailability2).where(eq4(vehicleAvailability2.vehicleId, vehicle.id));
      const hasConflict = existingBlocks.some(
        (blk) => hasDateRangeOverlap(data.outboundDate, spanEnd, blk.startDate, blk.endDate)
      );
      if (hasConflict) {
        res.status(409).json({
          error: "This coach is already reserved or unavailable for the selected dates. Please choose another coach."
        });
        return;
      }
      const [pricingRow] = await db.select().from(pricingSettings2).limit(1);
      const pricing = pricingRow ? mapPricing(pricingRow) : {
        id: 1,
        oneWayRatePerKm: 3,
        returnRatePerKm: 1.5,
        defaultDowntimeFee: 400,
        downtimePricingMode: "fixed",
        valenciaHalfDayDurationHours: 5,
        valenciaHalfDayPrice: 500,
        valenciaFullDayDurationHours: 10,
        valenciaFullDayPrice: 1e3,
        depotEnabled: true,
        depotAddress: "Parking - Valencia",
        depotLat: 39.440861,
        depotLng: -0.424505,
        oneWayDeadheadOutbound: true,
        oneWayDeadheadReturn: false,
        returnDeadheadOutbound: true,
        returnDeadheadReturn: false
      };
      const mappedVehicle = mapVehicle(vehicle);
      const calcDeadheadOut = pricing.depotEnabled && (data.tripType === "return" ? pricing.returnDeadheadOutbound : pricing.oneWayDeadheadOutbound) ? data.deadheadOutboundKm : 0;
      const calcDeadheadRet = pricing.depotEnabled && (data.tripType === "return" ? pricing.returnDeadheadReturn : pricing.oneWayDeadheadReturn) ? data.deadheadReturnKm : 0;
      const calc = calculateQuotationPrice({
        tripType: data.tripType,
        outboundDistanceKm: data.outboundDistanceKm,
        returnDistanceKm: data.tripType === "return" ? data.returnDistanceKm ?? data.outboundDistanceKm : 0,
        deadheadOutboundKm: calcDeadheadOut,
        deadheadReturnKm: calcDeadheadRet,
        deadheadDurationHours: (calcDeadheadOut > 0 || calcDeadheadRet > 0) && data.deadheadDurationMinutes && data.deadheadDurationMinutes > 0 ? data.deadheadDurationMinutes / 60 : void 0,
        durationHours: data.durationMinutes && data.durationMinutes > 0 ? data.durationMinutes / 60 : void 0,
        outboundDate: data.outboundDate,
        returnDate: data.tripType === "return" ? data.returnDate : null,
        tourPackage: data.tripType === "valencia_tour" ? data.tourPackage ?? "half_day" : null,
        wheelchairCount: data.wheelchairCount,
        extraSuitcaseCount: data.extraSuitcaseCount,
        pricing,
        vehicle: mappedVehicle,
        vehicleDowntimeFee: mappedVehicle.downtimeFee
      });
      const normalizedEmail = data.customer.email.toLowerCase();
      const reference = generateQuotationReference();
      const destinationValue = data.tripType === "valencia_tour" ? data.destination?.trim() || "Valencia City Tour" : data.destination || "";
      const { customer, booking, snapshot } = await db.transaction(async (tx) => {
        const [existingCustomer] = await tx.select().from(customers2).where(eq4(customers2.email, normalizedEmail)).limit(1);
        let customerId;
        if (existingCustomer) {
          customerId = existingCustomer.id;
          await tx.update(customers2).set({
            fullName: data.customer.fullName,
            phone: data.customer.phone,
            companyName: data.customer.companyName || null,
            preferredLanguage: data.language
          }).where(eq4(customers2.id, customerId));
        } else {
          const [custInsert] = await tx.insert(customers2).values({
            fullName: data.customer.fullName,
            email: normalizedEmail,
            phone: data.customer.phone,
            companyName: data.customer.companyName || null,
            preferredLanguage: data.language
          });
          customerId = Number(custInsert.insertId);
        }
        const [savedCustomer] = await tx.select().from(customers2).where(eq4(customers2.id, customerId)).limit(1);
        if (!savedCustomer) {
          throw new Error("Failed to retrieve customer record after save.");
        }
        const [bookingInsert] = await tx.insert(bookings2).values({
          reference,
          customerId: savedCustomer.id,
          vehicleId: vehicle.id,
          tripType: data.tripType,
          tourPackage: data.tripType === "valencia_tour" ? data.tourPackage ?? "half_day" : null,
          departureLocation: data.departureLocation,
          destination: destinationValue,
          intermediateStops: JSON.stringify(data.intermediateStops),
          outboundDate: data.outboundDate,
          outboundTime: data.outboundTime,
          returnDate: data.tripType === "return" ? data.returnDate ?? null : null,
          returnTime: data.tripType === "return" ? data.returnTime ?? null : null,
          passengers: data.passengers,
          luggageCount: data.luggageCount,
          wheelchairCount: data.wheelchairCount,
          extraSuitcaseCount: data.extraSuitcaseCount,
          outboundDistanceKm: calc.outboundDistanceKm.toFixed(2),
          returnDistanceKm: calc.returnDistanceKm.toFixed(2),
          totalDistanceKm: calc.totalDistanceKm.toFixed(2),
          depotAddress: calc.deadheadKm > 0 ? pricing.depotAddress : null,
          deadheadOutboundKm: calc.deadheadOutboundKm.toFixed(2),
          deadheadReturnKm: calc.deadheadReturnKm.toFixed(2),
          deadheadKm: calc.deadheadKm.toFixed(2),
          deadheadDurationHours: calc.deadheadDurationHours.toFixed(2),
          deadheadCharge: calc.deadheadCharge.toFixed(2),
          durationHours: calc.durationHours.toFixed(2),
          idleDays: calc.idleDays,
          pricingMode: calc.pricingMode,
          ratePerKm: calc.ratePerKm.toFixed(4),
          hourlyRate: calc.hourlyRate.toFixed(2),
          mixedKmRate: calc.mixedKmRate.toFixed(4),
          basePrice: calc.basePrice.toFixed(2),
          downtimeCharge: calc.downtimeCharge.toFixed(2),
          downtimeOverride: null,
          wheelchairSurchargePercent: calc.wheelchairSurchargePercent.toFixed(2),
          wheelchairSurcharge: calc.wheelchairSurcharge.toFixed(2),
          extraSuitcaseFee: calc.extraSuitcaseFee.toFixed(2),
          extraSuitcaseCharge: calc.extraSuitcaseCharge.toFixed(2),
          tollsAndParking: calc.tollsAndParking.toFixed(2),
          marginPercent: calc.marginPercent.toFixed(2),
          marginAmount: calc.marginAmount.toFixed(2),
          subtotalExVat: calc.subtotalExVat.toFixed(2),
          vatPercent: calc.vatPercent.toFixed(2),
          vatAmount: calc.vatAmount.toFixed(2),
          fixedTourPrice: calc.fixedTourPrice !== null ? calc.fixedTourPrice.toFixed(2) : null,
          tourDurationHours: calc.tourDurationHours,
          totalAmount: calc.totalAmount.toFixed(2),
          currency: "EUR",
          status: "new",
          comments: data.comments || null,
          language: data.language,
          routePolyline: data.routePolyline || null
        });
        const bookingId = Number(bookingInsert.insertId);
        const [savedBooking] = await tx.select().from(bookings2).where(eq4(bookings2.id, bookingId)).limit(1);
        if (!savedBooking) {
          throw new Error("Failed to retrieve booking record after save.");
        }
        const builtSnapshot = buildSnapshotFromEntities(savedBooking, savedCustomer, vehicle, pricing);
        await tx.insert(quotations2).values({
          bookingId: savedBooking.id,
          reference: savedBooking.reference,
          version: 1,
          snapshot: JSON.stringify(builtSnapshot),
          totalAmount: calc.totalAmount.toFixed(2),
          currency: "EUR",
          language: data.language
        });
        return { customer: savedCustomer, booking: savedBooking, snapshot: builtSnapshot };
      });
      let emailDelivery = null;
      let finalBooking = booking;
      try {
        const ownerCopyEmail = await resolveOwnerNotificationEmail();
        const pdfBuffer = await generateQuotationPdfBuffer(snapshot);
        const result = await sendQuotationEmail(customer.email, snapshot, pdfBuffer, {
          ownerCopyEmail
        });
        const loggedRecipients = ownerCopyEmail && ownerCopyEmail !== customer.email.toLowerCase() ? `${customer.email} (CC: ${ownerCopyEmail})` : customer.email;
        await db.insert(emailLogs2).values({
          bookingId: booking.id,
          quotationReference: booking.reference,
          recipientEmail: loggedRecipients,
          subject: `AUTOCARES REHENE Quotation ${booking.reference}`,
          status: result.status,
          errorMessage: result.errorMessage ?? null
        });
        if (result.status === "sent" && booking.status === "new") {
          await db.update(bookings2).set({ status: "quotation_sent", updatedAt: /* @__PURE__ */ new Date() }).where(eq4(bookings2.id, booking.id));
          const [sentUpdated] = await db.select().from(bookings2).where(eq4(bookings2.id, booking.id)).limit(1);
          if (sentUpdated) finalBooking = sentUpdated;
        }
        emailDelivery = {
          status: result.status,
          recipientEmail: customer.email,
          ownerCopyEmail,
          message: result.errorMessage || (ownerCopyEmail ? `Quotation sent to ${customer.email} and copied to ${ownerCopyEmail}.` : `Quotation sent to ${customer.email}.`)
        };
      } catch (emailErr) {
        console.error("Automatic quotation email dispatch failed:", emailErr);
      }
      res.status(201).json({
        reference: finalBooking.reference,
        booking: mapBookingRow(finalBooking, customer, vehicle),
        quotation: snapshot,
        emailDelivery
      });
    } catch (err) {
      console.error("POST /api/bookings failed:", err);
      res.status(500).json({ error: "Unable to save booking quotation. Please try again." });
    }
  });
  app.get("/api/quotations/:reference", async (req, res) => {
    try {
      const ref = req.params.reference.trim();
      const resolved = await resolveQuotationSnapshotAndStatus(ref);
      if (!resolved) {
        res.status(404).json({ error: "Quotation not found." });
        return;
      }
      res.json({
        quotation: resolved.snapshot,
        status: resolved.status,
        paymentStatus: await (async () => {
          const [bk] = await db.select({ id: bookings2.id, paymentStatus: bookings2.paymentStatus }).from(bookings2).where(eq4(bookings2.reference, ref)).limit(1);
          return bk?.paymentStatus || "unpaid";
        })()
      });
    } catch (err) {
      console.error("GET /api/quotations/:reference failed:", err);
      res.status(500).json({ error: "Failed to load quotation." });
    }
  });
  app.get("/api/quotations/:reference/pdf", async (req, res) => {
    try {
      const ref = req.params.reference.trim();
      const resolved = await resolveQuotationSnapshotAndStatus(ref);
      if (!resolved) {
        res.status(404).json({ error: "Quotation not found." });
        return;
      }
      const snapshot = { ...resolved.snapshot };
      const rawLangParam = String(req.query["lang"] ?? "").trim().toLowerCase().slice(0, 2);
      if (rawLangParam === "en" || rawLangParam === "fr" || rawLangParam === "es") {
        snapshot.language = rawLangParam;
      }
      const pdfBuffer = await generateQuotationPdfBuffer(snapshot);
      const disposition = req.query["download"] === "1" ? "attachment" : "inline";
      const safeFileRef = ref.replace(/[^A-Za-z0-9_-]/g, "");
      res.setHeader("Content-Type", "application/pdf");
      res.setHeader(
        "Content-Disposition",
        `${disposition}; filename="AUTOCARES-REHENE-${safeFileRef}.pdf"`
      );
      res.setHeader("Cache-Control", "no-store");
      res.send(pdfBuffer);
    } catch (err) {
      console.error("GET /api/quotations/:reference/pdf failed:", err);
      res.status(500).json({ error: "Failed to generate quotation PDF." });
    }
  });
  app.post("/api/quotations/:reference/email", emailRateLimit, async (req, res) => {
    try {
      const ref = req.params.reference.trim();
      const resolved = await resolveQuotationSnapshotAndStatus(ref);
      if (!resolved) {
        res.status(404).json({ error: "Quotation not found." });
        return;
      }
      const snapshot = { ...resolved.snapshot };
      const rawLangOverride = String(req.body?.language ?? "").trim().toLowerCase().slice(0, 2);
      if (rawLangOverride === "en" || rawLangOverride === "fr" || rawLangOverride === "es") {
        snapshot.language = rawLangOverride;
      }
      const recipient = typeof req.body?.email === "string" && z.string().email().safeParse(req.body.email).success ? req.body.email.trim().toLowerCase() : snapshot.customer.email;
      const ownerCopyEmail = await resolveOwnerNotificationEmail();
      const pdfBuffer = await generateQuotationPdfBuffer(snapshot);
      const result = await sendQuotationEmail(recipient, snapshot, pdfBuffer, {
        ownerCopyEmail
      });
      const loggedRecipients = ownerCopyEmail && ownerCopyEmail !== recipient.toLowerCase() ? `${recipient} (CC: ${ownerCopyEmail})` : recipient;
      const [booking] = await db.select().from(bookings2).where(eq4(bookings2.reference, ref)).limit(1);
      if (booking) {
        await db.insert(emailLogs2).values({
          bookingId: booking.id,
          quotationReference: booking.reference,
          recipientEmail: loggedRecipients,
          subject: `AUTOCARES REHENE Quotation ${booking.reference}`,
          status: result.status,
          errorMessage: result.errorMessage ?? null
        });
        if (result.status === "sent" && booking.status === "new") {
          await db.update(bookings2).set({ status: "quotation_sent", updatedAt: /* @__PURE__ */ new Date() }).where(eq4(bookings2.id, booking.id));
        }
      }
      res.json({
        status: result.status,
        recipientEmail: recipient,
        ownerCopyEmail,
        message: result.errorMessage || (ownerCopyEmail && ownerCopyEmail !== recipient.toLowerCase() ? `Quotation email sent to ${recipient} (and copied to ${ownerCopyEmail}).` : "Quotation email sent successfully.")
      });
    } catch (err) {
      console.error("POST /api/quotations/:reference/email failed:", err);
      res.status(500).json({ error: "Failed to process quotation email." });
    }
  });
  const paymentRateLimit = createRateLimiter(15 * 60 * 1e3, 40);
  app.get("/api/payments/config", (_req, res) => {
    res.setHeader("Cache-Control", "no-store");
    res.json(getStripePublicConfig());
  });
  app.get("/api/payments/booking/:reference", async (req, res) => {
    try {
      const ref = req.params.reference.trim();
      const resolved = await resolveQuotationSnapshotAndStatus(ref);
      if (!resolved) {
        res.status(404).json({ error: "Booking not found." });
        return;
      }
      const [booking] = await db.select().from(bookings2).where(eq4(bookings2.reference, ref)).limit(1);
      const payment = booking ? await getLatestPaymentForBooking(booking.id) : null;
      const latestEmails = booking ? await db.select().from(emailLogs2).where(eq4(emailLogs2.bookingId, booking.id)).orderBy(desc2(emailLogs2.id)).limit(5) : [];
      res.setHeader("Cache-Control", "no-store");
      res.json({
        booking: resolved.snapshot,
        bookingStatus: resolved.status,
        paymentStatus: booking?.paymentStatus || payment?.status || "unpaid",
        payment,
        emailSent: latestEmails.some((e) => e.status === "sent"),
        stripe: getStripePublicConfig()
      });
    } catch (err) {
      console.error("GET /api/payments/booking/:reference failed:", err);
      res.status(500).json({ error: "Failed to load booking payment details." });
    }
  });
  const paymentInitSchema = z.object({
    reference: z.string().trim().min(4).max(80),
    acceptedTerms: z.boolean().refine((v) => v === true, {
      message: "Please accept the Terms and Conditions before proceeding."
    }),
    billingName: z.string().trim().max(200).nullable().optional(),
    billingEmail: z.string().trim().email().max(200).nullable().optional(),
    billingPhone: z.string().trim().max(60).nullable().optional(),
    billingAddress: z.string().trim().max(500).nullable().optional()
  });
  app.post("/api/payments/create-checkout-session", paymentRateLimit, async (req, res) => {
    try {
      const parsed = paymentInitSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({
          error: parsed.error.issues[0]?.message || "Invalid checkout request."
        });
        return;
      }
      const result = await createOrReuseCheckoutSession({
        reference: parsed.data.reference,
        siteOrigin: resolveSiteOrigin(req),
        billingName: parsed.data.billingName,
        billingEmail: parsed.data.billingEmail,
        billingPhone: parsed.data.billingPhone,
        billingAddress: parsed.data.billingAddress
      });
      res.json(result);
    } catch (err) {
      const status = err?.statusCode || 500;
      console.error("POST /api/payments/create-checkout-session failed:", err);
      res.status(status).json({
        error: err instanceof Error ? err.message : "Unable to start Stripe Checkout."
      });
    }
  });
  app.post("/api/payments/create-intent", paymentRateLimit, async (req, res) => {
    try {
      const parsed = paymentInitSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({
          error: parsed.error.issues[0]?.message || "Invalid payment request."
        });
        return;
      }
      const result = await createOrReusePaymentIntent({
        reference: parsed.data.reference,
        billingName: parsed.data.billingName,
        billingEmail: parsed.data.billingEmail,
        billingPhone: parsed.data.billingPhone,
        billingAddress: parsed.data.billingAddress
      });
      res.json(result);
    } catch (err) {
      const status = err?.statusCode || 500;
      console.error("POST /api/payments/create-intent failed:", err);
      res.status(status).json({
        error: err instanceof Error ? err.message : "Unable to initialize Stripe PaymentElement."
      });
    }
  });
  app.get("/api/payments/verify", async (req, res) => {
    try {
      const ref = String(req.query["ref"] ?? "").trim();
      const sessionId = String(req.query["session_id"] ?? "").trim() || null;
      const paymentIntentId = String(req.query["payment_intent"] ?? "").trim() || null;
      if (!ref) {
        res.status(400).json({ error: "Booking reference is required." });
        return;
      }
      const verified = await verifyAuthoritativePaymentStatus({
        reference: ref,
        sessionId,
        paymentIntentId,
        siteOrigin: resolveSiteOrigin(req),
        resolveSnapshot: resolveQuotationSnapshotAndStatus,
        resolveOwnerEmail: resolveOwnerNotificationEmail
      });
      const resolved = await resolveQuotationSnapshotAndStatus(ref);
      const [booking] = await db.select().from(bookings2).where(eq4(bookings2.reference, ref)).limit(1);
      const latestEmails = booking ? await db.select().from(emailLogs2).where(eq4(emailLogs2.bookingId, booking.id)).orderBy(desc2(emailLogs2.id)).limit(5) : [];
      res.setHeader("Cache-Control", "no-store");
      res.json({
        booking: resolved?.snapshot || null,
        bookingStatus: resolved?.status || null,
        paymentStatus: verified.bookingPaymentStatus,
        payment: verified.payment,
        emailSent: latestEmails.some((e) => e.status === "sent")
      });
    } catch (err) {
      const status = err?.statusCode || 500;
      console.error("GET /api/payments/verify failed:", err);
      res.status(status).json({
        error: err instanceof Error ? err.message : "Failed to verify payment status."
      });
    }
  });
  app.post("/api/payments/cancel", async (req, res) => {
    try {
      const ref = String(req.body?.reference ?? "").trim();
      const sessionId = String(req.body?.sessionId ?? "").trim() || null;
      if (!ref) {
        res.status(400).json({ error: "Booking reference is required." });
        return;
      }
      const [booking] = await db.select().from(bookings2).where(eq4(bookings2.reference, ref)).limit(1);
      if (!booking) {
        res.status(404).json({ error: "Booking not found." });
        return;
      }
      if (booking.paymentStatus !== "paid" && booking.paymentStatus !== "partially_refunded" && booking.paymentStatus !== "refunded") {
        if (sessionId) {
          await db.update(payments2).set({ status: "cancelled", updatedAt: /* @__PURE__ */ new Date() }).where(eq4(payments2.stripeSessionId, sessionId));
        }
        await db.update(bookings2).set({ paymentStatus: "cancelled", updatedAt: /* @__PURE__ */ new Date() }).where(eq4(bookings2.id, booking.id));
      }
      res.json({ ok: true });
    } catch (err) {
      console.error("POST /api/payments/cancel failed:", err);
      res.status(500).json({ error: "Failed to update cancelled payment." });
    }
  });
  app.get("/api/bookings/:reference/confirmation-pdf", async (req, res) => {
    try {
      const ref = req.params.reference.trim();
      const resolved = await resolveQuotationSnapshotAndStatus(ref);
      if (!resolved) {
        res.status(404).json({ error: "Booking not found." });
        return;
      }
      const snapshot = { ...resolved.snapshot };
      const rawLang = String(req.query["lang"] ?? "").trim().toLowerCase().slice(0, 2);
      if (rawLang === "en" || rawLang === "fr" || rawLang === "es") {
        snapshot.language = rawLang;
      }
      const [booking] = await db.select().from(bookings2).where(eq4(bookings2.reference, ref)).limit(1);
      const payment = booking ? await getLatestPaymentForBooking(booking.id) : null;
      const pdfBuffer = await generateQuotationPdfBuffer(
        snapshot,
        payment ? {
          status: payment.status,
          transactionId: payment.transactionId || payment.stripePaymentIntentId,
          paymentMethodLabel: formatPaymentMethodLabel(
            payment.paymentMethodType,
            payment.cardBrand,
            payment.cardLast4
          ),
          paidAt: payment.completedAt || payment.createdAt,
          amountPaid: payment.amount,
          refundedAmount: payment.refundedAmount
        } : null
      );
      const safeFileRef = ref.replace(/[^A-Za-z0-9_-]/g, "");
      res.setHeader("Content-Type", "application/pdf");
      res.setHeader(
        "Content-Disposition",
        `attachment; filename="AUTOCARES-REHENE-Confirmation-${safeFileRef}.pdf"`
      );
      res.setHeader("Cache-Control", "no-store");
      res.send(pdfBuffer);
    } catch (err) {
      console.error("GET /api/bookings/:reference/confirmation-pdf failed:", err);
      res.status(500).json({ error: "Failed to generate confirmation PDF." });
    }
  });
  app.get("/api/owner/payments", requireOwnerAuth, async (_req, res) => {
    try {
      const allPayments = await db.select().from(payments2).orderBy(desc2(payments2.id));
      const allCustomers = await db.select().from(customers2);
      const allRefunds = await db.select().from(paymentRefunds2).orderBy(desc2(paymentRefunds2.id));
      const custMap = new Map(allCustomers.map((c) => [c.id, c]));
      const refundMap = /* @__PURE__ */ new Map();
      for (const r of allRefunds) {
        const list = refundMap.get(r.paymentId) || [];
        list.push(r);
        refundMap.set(r.paymentId, list);
      }
      const mapped = allPayments.map(
        (p) => mapPaymentRow(p, custMap.get(p.customerId) || null, refundMap.get(p.id) || [])
      );
      const totalCollected = mapped.filter((p) => p.status === "paid" || p.status === "partially_refunded" || p.status === "refunded").reduce((sum, p) => sum + p.amount, 0);
      const totalRefunded = mapped.reduce((sum, p) => sum + p.refundedAmount, 0);
      res.json({
        payments: mapped,
        stats: {
          totalTransactions: mapped.length,
          paidCount: mapped.filter((p) => p.status === "paid").length,
          pendingCount: mapped.filter((p) => p.status === "pending" || p.status === "processing").length,
          failedCount: mapped.filter((p) => p.status === "failed").length,
          cancelledCount: mapped.filter((p) => p.status === "cancelled").length,
          refundedCount: mapped.filter((p) => p.status === "refunded" || p.status === "partially_refunded").length,
          totalCollected: Math.round(totalCollected * 100) / 100,
          totalRefunded: Math.round(totalRefunded * 100) / 100,
          netRevenue: Math.round((totalCollected - totalRefunded) * 100) / 100
        },
        stripe: getStripePublicConfig()
      });
    } catch (err) {
      console.error("GET /api/owner/payments failed:", err);
      res.status(500).json({ error: "Failed to load payments." });
    }
  });
  app.post("/api/owner/payments/:id/refund", requireOwnerAuth, async (req, res) => {
    try {
      const paymentId = Number(req.params.id);
      if (!Number.isInteger(paymentId) || paymentId <= 0) {
        res.status(400).json({ error: "Invalid payment ID." });
        return;
      }
      const schema = z.object({
        amount: z.number().positive().max(5e5).nullable().optional(),
        reason: z.string().trim().max(400).nullable().optional()
      });
      const parsed = schema.safeParse(req.body || {});
      if (!parsed.success) {
        res.status(400).json({ error: "Invalid refund request." });
        return;
      }
      const result = await issueAdminRefund({
        paymentId,
        amountEur: parsed.data.amount ?? null,
        reason: parsed.data.reason ?? null,
        adminEmail: req.owner.email,
        resolveSnapshot: resolveQuotationSnapshotAndStatus,
        resolveOwnerEmail: resolveOwnerNotificationEmail
      });
      res.json(result);
    } catch (err) {
      const status = err?.statusCode || 500;
      console.error("POST /api/owner/payments/:id/refund failed:", err);
      res.status(status).json({
        error: err instanceof Error ? err.message : "Refund failed."
      });
    }
  });
  app.get("/api/owner/payments/export.csv", requireOwnerAuth, async (_req, res) => {
    try {
      const allPayments = await db.select().from(payments2).orderBy(desc2(payments2.id));
      const allCustomers = await db.select().from(customers2);
      const custMap = new Map(allCustomers.map((c) => [c.id, c]));
      const csvCell = (val) => {
        const s = String(val ?? "");
        return `"${s.replace(/"/g, '""')}"`;
      };
      const header = [
        "Payment ID",
        "Booking Reference",
        "Customer Name",
        "Customer Email",
        "Status",
        "Amount (EUR)",
        "Refunded (EUR)",
        "Currency",
        "Method",
        "Card Brand",
        "Last4",
        "Transaction ID",
        "PaymentIntent ID",
        "Created At",
        "Completed At"
      ].join(",");
      const lines = allPayments.map((p) => {
        const c = custMap.get(p.customerId);
        return [
          p.id,
          csvCell(p.bookingReference),
          csvCell(c?.fullName || p.billingName || ""),
          csvCell(c?.email || p.billingEmail || ""),
          csvCell(p.status),
          Number(p.amount).toFixed(2),
          Number(p.refundedAmount || 0).toFixed(2),
          csvCell(p.currency),
          csvCell(p.paymentMethodType || ""),
          csvCell(p.cardBrand || ""),
          csvCell(p.cardLast4 || ""),
          csvCell(p.transactionId || ""),
          csvCell(p.stripePaymentIntentId || ""),
          csvCell(safeToIsoString(p.createdAt)),
          csvCell(p.completedAt ? safeToIsoString(p.completedAt) : "")
        ].join(",");
      });
      const csv = "\uFEFF" + [header, ...lines].join("\r\n");
      res.setHeader("Content-Type", "text/csv; charset=utf-8");
      res.setHeader("Content-Disposition", 'attachment; filename="autocares-rehene-payments.csv"');
      res.send(csv);
    } catch (err) {
      console.error("GET /api/owner/payments/export.csv failed:", err);
      res.status(500).json({ error: "Failed to export CSV." });
    }
  });
  app.get("/api/auth/status", async (_req, res) => {
    try {
      const [{ value: ownerCount }] = await db.select({ value: count2() }).from(users2).where(eq4(users2.role, "owner"));
      res.json({
        hasOwners: Number(ownerCount) > 0,
        envConfigured: Boolean(
          process.env["OWNER_INITIAL_EMAIL"] && process.env["OWNER_INITIAL_PASSWORD"]
        )
      });
    } catch (err) {
      console.error("GET /api/auth/status failed:", err);
      res.status(503).json({ error: "Unable to check authentication status." });
    }
  });
  app.post("/api/auth/claim", async (req, res) => {
    try {
      const schema = z.object({
        email: z.string().trim().email().max(200),
        password: z.string().min(8).max(128),
        name: z.string().trim().min(1).max(100).optional()
      });
      const parsed = schema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({
          error: "Please enter a valid email and a password of at least 8 characters."
        });
        return;
      }
      const [{ value: ownerCount }] = await db.select({ value: count2() }).from(users2).where(eq4(users2.role, "owner"));
      if (Number(ownerCount) > 0 || process.env["OWNER_INITIAL_EMAIL"] && process.env["OWNER_INITIAL_PASSWORD"]) {
        res.status(403).json({
          error: "An owner account is already configured. Please sign in instead."
        });
        return;
      }
      const [insertRes] = await db.insert(users2).values({
        email: parsed.data.email.toLowerCase(),
        name: parsed.data.name || "Owner",
        passwordHash: hashPassword(parsed.data.password),
        role: "owner",
        mustChangePassword: false
      });
      const [created] = await db.select().from(users2).where(eq4(users2.id, Number(insertRes.insertId))).limit(1);
      const token = createOwnerToken({
        userId: created.id,
        email: created.email,
        role: created.role,
        mustChangePassword: Boolean(created.mustChangePassword),
        authMethod: "password"
      });
      res.status(201).json({
        token,
        user: {
          id: created.id,
          email: created.email,
          name: created.name,
          mustChangePassword: Boolean(created.mustChangePassword)
        }
      });
    } catch (err) {
      console.error("POST /api/auth/claim failed:", err);
      res.status(500).json({ error: "Failed to create initial owner account." });
    }
  });
  const loginFailures = /* @__PURE__ */ new Map();
  const LOGIN_WINDOW_MS = 15 * 60 * 1e3;
  const MAX_LOGIN_FAILURES = 15;
  app.post("/api/auth/login", async (req, res) => {
    try {
      const clientIp = req.ip || req.socket.remoteAddress || "unknown";
      const now = Date.now();
      const failureRecord = loginFailures.get(clientIp);
      if (failureRecord && now < failureRecord.resetAt && failureRecord.count >= MAX_LOGIN_FAILURES) {
        res.status(429).json({
          error: "Too many failed sign-in attempts. Please wait a few minutes and try again."
        });
        return;
      }
      const schema = z.object({
        email: z.string().trim().email().max(200),
        password: z.string().min(1).max(128)
      });
      const parsed = schema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: "Valid email and password are required." });
        return;
      }
      const email = parsed.data.email.trim().toLowerCase();
      const [user] = await db.select().from(users2).where(eq4(users2.email, email)).limit(1);
      if (!user || user.role !== "owner" || !user.passwordHash || !verifyPassword(parsed.data.password, user.passwordHash)) {
        const nextCount = failureRecord && now < failureRecord.resetAt ? failureRecord.count + 1 : 1;
        loginFailures.set(clientIp, {
          count: nextCount,
          resetAt: failureRecord && now < failureRecord.resetAt ? failureRecord.resetAt : now + LOGIN_WINDOW_MS
        });
        res.status(401).json({ error: "Invalid email or password." });
        return;
      }
      loginFailures.delete(clientIp);
      const token = createOwnerToken({
        userId: user.id,
        email: user.email,
        role: user.role,
        mustChangePassword: Boolean(user.mustChangePassword),
        authMethod: "password"
      });
      res.json({
        token,
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
          mustChangePassword: Boolean(user.mustChangePassword)
        }
      });
    } catch (err) {
      console.error("POST /api/auth/login failed:", err);
      res.status(500).json({ error: "Authentication failed." });
    }
  });
  app.post(
    "/api/auth/change-password",
    requireOwnerAuth,
    async (req, res) => {
      try {
        const schema = z.object({
          newPassword: z.string().min(8).max(128)
        });
        const parsed = schema.safeParse(req.body);
        if (!parsed.success) {
          res.status(400).json({ error: "Password must be at least 8 characters long." });
          return;
        }
        await db.update(users2).set({
          passwordHash: hashPassword(parsed.data.newPassword),
          mustChangePassword: false,
          updatedAt: /* @__PURE__ */ new Date()
        }).where(eq4(users2.id, req.owner.userId));
        const [updated] = await db.select().from(users2).where(eq4(users2.id, req.owner.userId)).limit(1);
        const token = createOwnerToken({
          userId: updated.id,
          email: updated.email,
          role: updated.role,
          mustChangePassword: false,
          authMethod: "password"
        });
        res.json({
          token,
          user: {
            id: updated.id,
            email: updated.email,
            name: updated.name,
            mustChangePassword: false
          }
        });
      } catch (err) {
        console.error("POST /api/auth/change-password failed:", err);
        res.status(500).json({ error: "Failed to update password." });
      }
    }
  );
  app.get("/api/owner/overview", requireOwnerAuth, async (_req, res) => {
    try {
      const allBookings = await db.select().from(bookings2);
      const allVehicles = await db.select().from(vehicles2);
      const vehicleMap = {};
      for (const v of allVehicles) vehicleMap[v.id] = v.name;
      let totalValue = 0;
      let newRequests = 0;
      let confirmed = 0;
      let pending = 0;
      let cancelled = 0;
      const monthlyCounts = {};
      const busCounts = {};
      for (const b of allBookings) {
        const amt = Number(b.totalAmount);
        if (b.status !== "cancelled") totalValue += amt;
        if (b.status === "new") newRequests++;
        if (b.status === "confirmed" || b.status === "completed") confirmed++;
        if (b.status === "pending" || b.status === "quotation_sent") pending++;
        if (b.status === "cancelled") cancelled++;
        const monthKey = b.outboundDate.slice(0, 7);
        if (!monthlyCounts[monthKey]) {
          monthlyCounts[monthKey] = { month: monthKey, count: 0, value: 0 };
        }
        monthlyCounts[monthKey].count += 1;
        if (b.status !== "cancelled") monthlyCounts[monthKey].value += amt;
        if (!busCounts[b.vehicleId]) {
          busCounts[b.vehicleId] = {
            vehicleId: b.vehicleId,
            name: vehicleMap[b.vehicleId] || `Vehicle #${b.vehicleId}`,
            count: 0,
            value: 0
          };
        }
        busCounts[b.vehicleId].count += 1;
        if (b.status !== "cancelled") busCounts[b.vehicleId].value += amt;
      }
      res.json({
        totalBookings: allBookings.length,
        newRequests,
        confirmed,
        pending,
        cancelled,
        totalQuotationValue: Math.round(totalValue * 100) / 100,
        monthlyStats: Object.values(monthlyCounts).sort((a, b) => a.month.localeCompare(b.month)),
        topBuses: Object.values(busCounts).sort((a, b) => b.count - a.count).slice(0, 6)
      });
    } catch (err) {
      console.error("GET /api/owner/overview failed:", err);
      res.status(500).json({ error: "Failed to load dashboard overview." });
    }
  });
  app.get("/api/owner/bookings", requireOwnerAuth, async (_req, res) => {
    try {
      const allBookings = await db.select().from(bookings2).orderBy(desc2(bookings2.createdAt));
      const allCustomers = await db.select().from(customers2);
      const allVehicles = await db.select().from(vehicles2);
      const allLogs = await db.select().from(emailLogs2).orderBy(desc2(emailLogs2.sentAt));
      const custMap = {};
      for (const c of allCustomers) custMap[c.id] = c;
      const vehMap = {};
      for (const v of allVehicles) vehMap[v.id] = v;
      const logMap = {};
      for (const l of allLogs) {
        if (!logMap[l.bookingId]) logMap[l.bookingId] = [];
        logMap[l.bookingId].push(l);
      }
      res.json({
        bookings: allBookings.map(
          (b) => mapBookingRow(b, custMap[b.customerId], vehMap[b.vehicleId], logMap[b.id] || [])
        )
      });
    } catch (err) {
      console.error("GET /api/owner/bookings failed:", err);
      res.status(500).json({ error: "Failed to load bookings." });
    }
  });
  app.patch("/api/owner/bookings/:id", requireOwnerAuth, async (req, res) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        res.status(400).json({ error: "Invalid booking ID." });
        return;
      }
      const parsed = bookingPatchSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({
          error: "Invalid booking update payload.",
          details: parsed.error.flatten().fieldErrors
        });
        return;
      }
      const [existing] = await db.select().from(bookings2).where(eq4(bookings2.id, id)).limit(1);
      if (!existing) {
        res.status(404).json({ error: "Booking not found." });
        return;
      }
      const patch = parsed.data;
      const nextVehicleId = patch.vehicleId ?? existing.vehicleId;
      const [vehicle] = await db.select().from(vehicles2).where(eq4(vehicles2.id, nextVehicleId)).limit(1);
      if (!vehicle) {
        res.status(404).json({ error: "Selected vehicle not found." });
        return;
      }
      const [pricingRow] = await db.select().from(pricingSettings2).limit(1);
      const pricing = mapPricing(pricingRow);
      const nextOutboundDate = patch.outboundDate ?? existing.outboundDate;
      const nextReturnDate = patch.returnDate !== void 0 ? patch.returnDate : existing.returnDate;
      const nextOutboundKm = patch.outboundDistanceKm !== void 0 ? patch.outboundDistanceKm : Number(existing.outboundDistanceKm);
      const nextReturnKm = patch.returnDistanceKm !== void 0 ? patch.returnDistanceKm : Number(existing.returnDistanceKm);
      const nextDowntimeOverride = patch.downtimeOverride !== void 0 ? patch.downtimeOverride : existing.downtimeOverride !== null ? Number(existing.downtimeOverride) : null;
      const nextStatus = patch.status ?? existing.status;
      if (nextStatus === "confirmed") {
        const spanEnd = existing.tripType === "return" && nextReturnDate ? nextReturnDate : nextOutboundDate;
        const blocks = await db.select().from(vehicleAvailability2).where(eq4(vehicleAvailability2.vehicleId, vehicle.id));
        const conflicting = blocks.some(
          (blk) => blk.bookingId !== existing.id && hasDateRangeOverlap(nextOutboundDate, spanEnd, blk.startDate, blk.endDate)
        );
        if (conflicting) {
          res.status(409).json({
            error: "Cannot confirm: this vehicle already has a confirmed booking or block on overlapping dates."
          });
          return;
        }
      }
      const nextTollsAndParking = patch.tollsAndParking !== void 0 ? patch.tollsAndParking ?? 0 : Number(existing.tollsAndParking || 0);
      const mappedEditVehicle = mapVehicle(vehicle);
      const calc = calculateQuotationPrice({
        tripType: existing.tripType,
        outboundDistanceKm: nextOutboundKm,
        returnDistanceKm: nextReturnKm,
        deadheadOutboundKm: Number(existing.deadheadOutboundKm || 0),
        deadheadReturnKm: Number(existing.deadheadReturnKm || 0),
        deadheadDurationHours: Number(existing.deadheadDurationHours || 0) > 0 ? Number(existing.deadheadDurationHours) : void 0,
        durationHours: Number(existing.durationHours || 0) > 0 ? Number(existing.durationHours) : void 0,
        outboundDate: nextOutboundDate,
        returnDate: nextReturnDate,
        tourPackage: existing.tourPackage ?? null,
        wheelchairCount: Number(existing.wheelchairCount || 0),
        extraSuitcaseCount: Number(existing.extraSuitcaseCount || 0),
        pricing,
        vehicle: mappedEditVehicle,
        vehicleDowntimeFee: mappedEditVehicle.downtimeFee,
        downtimeOverride: nextDowntimeOverride,
        tollsAndParkingOverride: nextTollsAndParking
      });
      const finalTotal = patch.totalAmountOverride !== void 0 && patch.totalAmountOverride !== null ? patch.totalAmountOverride : calc.totalAmount;
      await db.update(bookings2).set({
        status: nextStatus,
        vehicleId: nextVehicleId,
        departureLocation: patch.departureLocation ?? existing.departureLocation,
        destination: patch.destination ?? existing.destination,
        outboundDate: nextOutboundDate,
        outboundTime: patch.outboundTime ?? existing.outboundTime,
        returnDate: nextReturnDate,
        returnTime: patch.returnTime !== void 0 ? patch.returnTime : existing.returnTime,
        passengers: patch.passengers ?? existing.passengers,
        luggageCount: patch.luggageCount ?? existing.luggageCount,
        outboundDistanceKm: calc.outboundDistanceKm.toFixed(2),
        returnDistanceKm: calc.returnDistanceKm.toFixed(2),
        totalDistanceKm: calc.totalDistanceKm.toFixed(2),
        depotAddress: calc.deadheadKm > 0 ? pricing.depotAddress : null,
        deadheadOutboundKm: calc.deadheadOutboundKm.toFixed(2),
        deadheadReturnKm: calc.deadheadReturnKm.toFixed(2),
        deadheadKm: calc.deadheadKm.toFixed(2),
        deadheadDurationHours: calc.deadheadDurationHours.toFixed(2),
        deadheadCharge: calc.deadheadCharge.toFixed(2),
        durationHours: calc.durationHours.toFixed(2),
        idleDays: calc.idleDays,
        pricingMode: calc.pricingMode,
        ratePerKm: calc.ratePerKm.toFixed(4),
        hourlyRate: calc.hourlyRate.toFixed(2),
        mixedKmRate: calc.mixedKmRate.toFixed(4),
        basePrice: calc.basePrice.toFixed(2),
        downtimeCharge: calc.downtimeCharge.toFixed(2),
        downtimeOverride: nextDowntimeOverride !== null ? nextDowntimeOverride.toFixed(2) : null,
        wheelchairSurchargePercent: calc.wheelchairSurchargePercent.toFixed(2),
        wheelchairSurcharge: calc.wheelchairSurcharge.toFixed(2),
        extraSuitcaseFee: calc.extraSuitcaseFee.toFixed(2),
        extraSuitcaseCharge: calc.extraSuitcaseCharge.toFixed(2),
        tollsAndParking: calc.tollsAndParking.toFixed(2),
        marginPercent: calc.marginPercent.toFixed(2),
        marginAmount: calc.marginAmount.toFixed(2),
        subtotalExVat: calc.subtotalExVat.toFixed(2),
        vatPercent: calc.vatPercent.toFixed(2),
        vatAmount: calc.vatAmount.toFixed(2),
        totalAmount: finalTotal.toFixed(2),
        comments: patch.comments !== void 0 ? patch.comments : existing.comments,
        updatedAt: /* @__PURE__ */ new Date()
      }).where(eq4(bookings2.id, id));
      const [updated] = await db.select().from(bookings2).where(eq4(bookings2.id, id)).limit(1);
      await db.delete(vehicleAvailability2).where(eq4(vehicleAvailability2.bookingId, id));
      if (nextStatus === "confirmed") {
        const spanEnd = updated.tripType === "return" && updated.returnDate ? updated.returnDate : updated.outboundDate;
        await db.insert(vehicleAvailability2).values({
          vehicleId: updated.vehicleId,
          startDate: updated.outboundDate,
          endDate: spanEnd,
          reason: "booking",
          bookingId: updated.id,
          notes: `Confirmed booking ${updated.reference}`
        });
      }
      const [customer] = await db.select().from(customers2).where(eq4(customers2.id, updated.customerId)).limit(1);
      const snapshot = buildSnapshotFromEntities(updated, customer, vehicle, pricing);
      await db.update(quotations2).set({
        snapshot: JSON.stringify(snapshot),
        totalAmount: finalTotal.toFixed(2),
        updatedAt: /* @__PURE__ */ new Date()
      }).where(eq4(quotations2.bookingId, updated.id));
      res.json({ booking: mapBookingRow(updated, customer, vehicle) });
    } catch (err) {
      console.error("PATCH /api/owner/bookings/:id failed:", err);
      res.status(500).json({ error: "Failed to update booking." });
    }
  });
  app.delete("/api/owner/bookings/:id", requireOwnerAuth, async (req, res) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        res.status(400).json({ error: "Invalid booking ID." });
        return;
      }
      await db.delete(bookings2).where(eq4(bookings2.id, id));
      res.json({ deleted: true });
    } catch (err) {
      console.error("DELETE /api/owner/bookings/:id failed:", err);
      res.status(500).json({ error: "Failed to delete booking." });
    }
  });
  app.get("/api/owner/pricing", requireOwnerAuth, async (_req, res) => {
    try {
      const [row] = await db.select().from(pricingSettings2).limit(1);
      res.json({ pricing: mapPricing(row) });
    } catch (err) {
      console.error("GET /api/owner/pricing failed:", err);
      res.status(500).json({ error: "Failed to load pricing settings." });
    }
  });
  app.put("/api/owner/pricing", requireOwnerAuth, async (req, res) => {
    try {
      const parsed = pricingUpdateSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({
          error: "Invalid pricing values.",
          details: parsed.error.flatten().fieldErrors
        });
        return;
      }
      const d = parsed.data;
      const [existing] = await db.select().from(pricingSettings2).limit(1);
      if (!existing) {
        const [insertRes] = await db.insert(pricingSettings2).values({
          oneWayRatePerKm: d.oneWayRatePerKm.toFixed(2),
          returnRatePerKm: d.returnRatePerKm.toFixed(2),
          defaultDowntimeFee: d.defaultDowntimeFee.toFixed(2),
          downtimePricingMode: d.downtimePricingMode,
          valenciaHalfDayDurationHours: d.valenciaHalfDayDurationHours,
          valenciaHalfDayPrice: d.valenciaHalfDayPrice.toFixed(2),
          valenciaFullDayDurationHours: d.valenciaFullDayDurationHours,
          valenciaFullDayPrice: d.valenciaFullDayPrice.toFixed(2),
          depotEnabled: d.depotEnabled,
          depotAddress: d.depotAddress,
          depotLat: d.depotLat !== void 0 && d.depotLat !== null ? d.depotLat.toFixed(7) : null,
          depotLng: d.depotLng !== void 0 && d.depotLng !== null ? d.depotLng.toFixed(7) : null,
          oneWayDeadheadOutbound: d.oneWayDeadheadOutbound,
          oneWayDeadheadReturn: d.oneWayDeadheadReturn,
          returnDeadheadOutbound: d.returnDeadheadOutbound,
          returnDeadheadReturn: d.returnDeadheadReturn
        });
        const [created] = await db.select().from(pricingSettings2).where(eq4(pricingSettings2.id, Number(insertRes.insertId))).limit(1);
        res.json({ pricing: mapPricing(created) });
        return;
      }
      await db.update(pricingSettings2).set({
        oneWayRatePerKm: d.oneWayRatePerKm.toFixed(2),
        returnRatePerKm: d.returnRatePerKm.toFixed(2),
        defaultDowntimeFee: d.defaultDowntimeFee.toFixed(2),
        downtimePricingMode: d.downtimePricingMode,
        valenciaHalfDayDurationHours: d.valenciaHalfDayDurationHours,
        valenciaHalfDayPrice: d.valenciaHalfDayPrice.toFixed(2),
        valenciaFullDayDurationHours: d.valenciaFullDayDurationHours,
        valenciaFullDayPrice: d.valenciaFullDayPrice.toFixed(2),
        depotEnabled: d.depotEnabled,
        depotAddress: d.depotAddress,
        depotLat: d.depotLat !== void 0 && d.depotLat !== null ? d.depotLat.toFixed(7) : null,
        depotLng: d.depotLng !== void 0 && d.depotLng !== null ? d.depotLng.toFixed(7) : null,
        oneWayDeadheadOutbound: d.oneWayDeadheadOutbound,
        oneWayDeadheadReturn: d.oneWayDeadheadReturn,
        returnDeadheadOutbound: d.returnDeadheadOutbound,
        returnDeadheadReturn: d.returnDeadheadReturn,
        updatedAt: /* @__PURE__ */ new Date()
      }).where(eq4(pricingSettings2.id, existing.id));
      const [updated] = await db.select().from(pricingSettings2).where(eq4(pricingSettings2.id, existing.id)).limit(1);
      res.json({ pricing: mapPricing(updated) });
    } catch (err) {
      console.error("PUT /api/owner/pricing failed:", err);
      res.status(500).json({ error: "Failed to update pricing settings." });
    }
  });
  app.get("/api/owner/vehicles", requireOwnerAuth, async (_req, res) => {
    try {
      const rows = await db.select().from(vehicles2);
      res.json({
        vehicles: rows.map(mapVehicle).sort((a, b) => a.seats - b.seats || a.sortOrder - b.sortOrder)
      });
    } catch (err) {
      console.error("GET /api/owner/vehicles failed:", err);
      res.status(500).json({ error: "Failed to load fleet." });
    }
  });
  app.post("/api/owner/vehicles", requireOwnerAuth, async (req, res) => {
    try {
      const parsed = vehicleUpsertSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({
          error: "Invalid vehicle details.",
          details: parsed.error.flatten().fieldErrors
        });
        return;
      }
      const d = parsed.data;
      const photosList = d.photos.length > 0 ? d.photos : [d.mainPhoto];
      if (!photosList.includes(d.mainPhoto)) photosList.unshift(d.mainPhoto);
      const [insertRes] = await db.insert(vehicles2).values({
        name: d.name,
        category: d.category,
        seats: d.seats,
        luggageCapacity: d.luggageCapacity ?? null,
        transmission: d.transmission ?? null,
        doors: d.doors ?? null,
        description: d.description ?? null,
        features: JSON.stringify(d.features),
        mainPhoto: d.mainPhoto,
        photos: JSON.stringify(photosList),
        downtimeFee: d.downtimeFee.toFixed(2),
        pricingMode: d.pricingMode,
        oneWayRatePerKm: d.oneWayRatePerKm !== void 0 && d.oneWayRatePerKm !== null ? d.oneWayRatePerKm.toFixed(4) : null,
        returnRatePerKm: d.returnRatePerKm !== void 0 && d.returnRatePerKm !== null ? d.returnRatePerKm.toFixed(4) : null,
        hourlyRate: d.hourlyRate !== void 0 && d.hourlyRate !== null ? d.hourlyRate.toFixed(2) : null,
        mixedHourlyRate: d.mixedHourlyRate !== void 0 && d.mixedHourlyRate !== null ? d.mixedHourlyRate.toFixed(2) : null,
        mixedKmRate: d.mixedKmRate !== void 0 && d.mixedKmRate !== null ? d.mixedKmRate.toFixed(4) : null,
        downtimePricingMode: d.downtimePricingMode ?? null,
        wheelchairSurchargePercent: d.wheelchairSurchargePercent.toFixed(2),
        wheelchairSurchargeBase: d.wheelchairSurchargeBase,
        extraSuitcaseFee: d.extraSuitcaseFee.toFixed(2),
        marginPercent: d.marginPercent.toFixed(2),
        vatPercent: d.vatPercent.toFixed(2),
        tollsAndParking: d.tollsAndParking.toFixed(2),
        observatorioTier: d.observatorioTier ?? null,
        observatorioScenario: d.observatorioScenario ?? null,
        enabled: d.enabled,
        sortOrder: d.sortOrder ?? 10
      });
      const [created] = await db.select().from(vehicles2).where(eq4(vehicles2.id, Number(insertRes.insertId))).limit(1);
      res.status(201).json({ vehicle: mapVehicle(created) });
    } catch (err) {
      console.error("POST /api/owner/vehicles failed:", err);
      res.status(500).json({ error: "Failed to add vehicle." });
    }
  });
  app.patch("/api/owner/vehicles/:id", requireOwnerAuth, async (req, res) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        res.status(400).json({ error: "Invalid vehicle ID." });
        return;
      }
      const parsed = vehicleUpsertSchema.partial().safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({
          error: "Invalid vehicle update.",
          details: parsed.error.flatten().fieldErrors
        });
        return;
      }
      const [existing] = await db.select().from(vehicles2).where(eq4(vehicles2.id, id)).limit(1);
      if (!existing) {
        res.status(404).json({ error: "Vehicle not found." });
        return;
      }
      const d = parsed.data;
      const nextMainPhoto = d.mainPhoto ?? existing.mainPhoto;
      let nextPhotos = d.photos ?? parseJsonStringArray(existing.photos);
      if (nextPhotos.length === 0) nextPhotos = [nextMainPhoto];
      if (!nextPhotos.includes(nextMainPhoto)) {
        nextPhotos = [nextMainPhoto, ...nextPhotos];
      }
      await db.update(vehicles2).set({
        name: d.name ?? existing.name,
        category: d.category ?? existing.category,
        seats: d.seats ?? existing.seats,
        luggageCapacity: d.luggageCapacity !== void 0 ? d.luggageCapacity : existing.luggageCapacity,
        transmission: d.transmission !== void 0 ? d.transmission : existing.transmission,
        doors: d.doors !== void 0 ? d.doors : existing.doors,
        description: d.description !== void 0 ? d.description : existing.description,
        features: JSON.stringify(d.features ?? parseJsonStringArray(existing.features)),
        mainPhoto: nextMainPhoto,
        photos: JSON.stringify(nextPhotos),
        downtimeFee: d.downtimeFee !== void 0 ? d.downtimeFee.toFixed(2) : existing.downtimeFee,
        pricingMode: d.pricingMode ?? existing.pricingMode,
        oneWayRatePerKm: d.oneWayRatePerKm !== void 0 ? d.oneWayRatePerKm !== null ? d.oneWayRatePerKm.toFixed(4) : null : existing.oneWayRatePerKm,
        returnRatePerKm: d.returnRatePerKm !== void 0 ? d.returnRatePerKm !== null ? d.returnRatePerKm.toFixed(4) : null : existing.returnRatePerKm,
        hourlyRate: d.hourlyRate !== void 0 ? d.hourlyRate !== null ? d.hourlyRate.toFixed(2) : null : existing.hourlyRate,
        mixedHourlyRate: d.mixedHourlyRate !== void 0 ? d.mixedHourlyRate !== null ? d.mixedHourlyRate.toFixed(2) : null : existing.mixedHourlyRate,
        mixedKmRate: d.mixedKmRate !== void 0 ? d.mixedKmRate !== null ? d.mixedKmRate.toFixed(4) : null : existing.mixedKmRate,
        downtimePricingMode: d.downtimePricingMode !== void 0 ? d.downtimePricingMode : existing.downtimePricingMode,
        wheelchairSurchargePercent: d.wheelchairSurchargePercent !== void 0 ? d.wheelchairSurchargePercent.toFixed(2) : existing.wheelchairSurchargePercent,
        wheelchairSurchargeBase: d.wheelchairSurchargeBase ?? existing.wheelchairSurchargeBase,
        extraSuitcaseFee: d.extraSuitcaseFee !== void 0 ? d.extraSuitcaseFee.toFixed(2) : existing.extraSuitcaseFee,
        marginPercent: d.marginPercent !== void 0 ? d.marginPercent.toFixed(2) : existing.marginPercent,
        vatPercent: d.vatPercent !== void 0 ? d.vatPercent.toFixed(2) : existing.vatPercent,
        tollsAndParking: d.tollsAndParking !== void 0 ? d.tollsAndParking.toFixed(2) : existing.tollsAndParking,
        observatorioTier: d.observatorioTier !== void 0 ? d.observatorioTier : existing.observatorioTier,
        observatorioScenario: d.observatorioScenario !== void 0 ? d.observatorioScenario : existing.observatorioScenario,
        enabled: d.enabled !== void 0 ? d.enabled : existing.enabled,
        sortOrder: d.sortOrder !== void 0 ? d.sortOrder : existing.sortOrder,
        updatedAt: /* @__PURE__ */ new Date()
      }).where(eq4(vehicles2.id, id));
      const [updated] = await db.select().from(vehicles2).where(eq4(vehicles2.id, id)).limit(1);
      res.json({ vehicle: mapVehicle(updated) });
    } catch (err) {
      console.error("PATCH /api/owner/vehicles/:id failed:", err);
      res.status(500).json({ error: "Failed to update vehicle." });
    }
  });
  app.delete("/api/owner/vehicles/:id", requireOwnerAuth, async (req, res) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        res.status(400).json({ error: "Invalid vehicle ID." });
        return;
      }
      const related = await db.select({ value: count2() }).from(bookings2).where(eq4(bookings2.vehicleId, id));
      if (Number(related[0]?.value || 0) > 0) {
        await db.update(vehicles2).set({ enabled: false, updatedAt: /* @__PURE__ */ new Date() }).where(eq4(vehicles2.id, id));
        res.json({
          deleted: false,
          disabled: true,
          message: "Vehicle has existing booking history and has been disabled from customer booking."
        });
        return;
      }
      await db.delete(vehicles2).where(eq4(vehicles2.id, id));
      res.json({ deleted: true });
    } catch (err) {
      console.error("DELETE /api/owner/vehicles/:id failed:", err);
      res.status(500).json({ error: "Failed to delete vehicle." });
    }
  });
  app.post("/api/owner/uploads", requireOwnerAuth, async (req, res) => {
    try {
      const dataUrl = req.body?.dataUrl;
      if (typeof dataUrl !== "string") {
        res.status(400).json({ error: "Image dataUrl is required." });
        return;
      }
      const match = dataUrl.match(/^data:(image\/(?:jpeg|jpg|png|webp|avif));base64,([A-Za-z0-9+/=]+)$/);
      if (!match) {
        res.status(400).json({
          error: "Unsupported image format. Please upload JPG, PNG, WEBP, or AVIF."
        });
        return;
      }
      const mime = match[1];
      const buf = Buffer.from(match[2], "base64");
      if (buf.length > 6 * 1024 * 1024) {
        res.status(400).json({ error: "Image must be smaller than 6 MB." });
        return;
      }
      const extMap = {
        "image/jpeg": "jpg",
        "image/jpg": "jpg",
        "image/png": "png",
        "image/webp": "webp",
        "image/avif": "avif"
      };
      const filename = `coach-${crypto4.randomUUID()}.${extMap[mime] || "jpg"}`;
      const targetPath = path2.resolve(UPLOADS_DIR, filename);
      if (!targetPath.startsWith(UPLOADS_DIR + path2.sep)) {
        res.status(400).json({ error: "Invalid upload path." });
        return;
      }
      fs2.writeFileSync(targetPath, buf);
      res.status(201).json({ url: `/uploads/${filename}` });
    } catch (err) {
      console.error("POST /api/owner/uploads failed:", err);
      res.status(500).json({ error: "Failed to upload image." });
    }
  });
  app.get("/api/owner/availability", requireOwnerAuth, async (_req, res) => {
    try {
      const blocks = await db.select().from(vehicleAvailability2);
      const activeBookings = await db.select().from(bookings2).where(ne(bookings2.status, "cancelled"));
      const allCustomers = await db.select().from(customers2);
      const allVehicles = await db.select().from(vehicles2);
      const custMap = {};
      for (const c of allCustomers) custMap[c.id] = c;
      const vehMap = {};
      for (const v of allVehicles) vehMap[v.id] = v;
      res.json({
        blocks: blocks.map((b) => ({
          id: b.id,
          vehicleId: b.vehicleId,
          startDate: b.startDate,
          endDate: b.endDate,
          reason: b.reason,
          bookingId: b.bookingId ?? null,
          notes: b.notes ?? null
        })),
        bookings: activeBookings.map(
          (b) => mapBookingRow(b, custMap[b.customerId], vehMap[b.vehicleId])
        )
      });
    } catch (err) {
      console.error("GET /api/owner/availability failed:", err);
      res.status(500).json({ error: "Failed to load availability calendar." });
    }
  });
  app.post("/api/owner/availability", requireOwnerAuth, async (req, res) => {
    try {
      const parsed = availabilityBlockSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: "Invalid availability block parameters." });
        return;
      }
      const d = parsed.data;
      if (d.endDate < d.startDate) {
        res.status(400).json({ error: "End date must be on or after start date." });
        return;
      }
      const [insertRes] = await db.insert(vehicleAvailability2).values({
        vehicleId: d.vehicleId,
        startDate: d.startDate,
        endDate: d.endDate,
        reason: d.reason,
        bookingId: null,
        notes: d.notes || null
      });
      const [created] = await db.select().from(vehicleAvailability2).where(eq4(vehicleAvailability2.id, Number(insertRes.insertId))).limit(1);
      res.status(201).json({ block: created });
    } catch (err) {
      console.error("POST /api/owner/availability failed:", err);
      res.status(500).json({ error: "Failed to create availability block." });
    }
  });
  app.delete("/api/owner/availability/:id", requireOwnerAuth, async (req, res) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        res.status(400).json({ error: "Invalid block ID." });
        return;
      }
      await db.delete(vehicleAvailability2).where(eq4(vehicleAvailability2.id, id));
      res.json({ deleted: true });
    } catch (err) {
      console.error("DELETE /api/owner/availability/:id failed:", err);
      res.status(500).json({ error: "Failed to remove availability block." });
    }
  });
  if (process.env["NODE_ENV"] !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa"
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path2.resolve(process.cwd(), "dist");
    app.use(
      "/assets",
      express.static(path2.join(distDir, "assets"), {
        maxAge: "365d",
        immutable: true,
        etag: true
      })
    );
    app.use(
      express.static(distDir, {
        maxAge: "1h",
        etag: true
      })
    );
    app.get("*", (_req, res) => {
      res.setHeader("Cache-Control", "no-cache");
      res.sendFile(path2.join(distDir, "index.html"));
    });
  }
  const server = app.listen(PORT, "0.0.0.0", () => {
    console.log(`AUTOCARES REHENE platform listening on http://0.0.0.0:${PORT}`);
  });
  const shutdown = (signal) => {
    console.log(`[server] Received ${signal}, shutting down gracefully...`);
    server.close(async () => {
      await closeDatabasePool().catch(() => {
      });
      process.exit(0);
    });
  };
  process.on("SIGTERM", () => shutdown("SIGTERM"));
  process.on("SIGINT", () => shutdown("SIGINT"));
}
startServer().catch((err) => {
  console.error("Fatal server startup error:", err);
  process.exit(1);
});
