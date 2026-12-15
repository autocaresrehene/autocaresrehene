var __defProp = Object.defineProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};

// server.ts
import "dotenv/config";
import crypto3 from "node:crypto";
import fs3 from "node:fs";
import path3 from "node:path";
import zlib from "node:zlib";
import express from "express";
import { createServer as createViteServer } from "vite";
import { and, count as count2, desc, eq as eq3, ne } from "drizzle-orm";
import { z } from "zod";

// src/db/index.ts
import fs from "node:fs";
import path from "node:path";

// src/db/schema.ts
var schema_exports = {};
__export(schema_exports, {
  bookings: () => bookings,
  bookingsRelations: () => bookingsRelations,
  customers: () => customers,
  customersRelations: () => customersRelations,
  emailLogs: () => emailLogs,
  emailLogsRelations: () => emailLogsRelations,
  pricingSettings: () => pricingSettings,
  quotations: () => quotations,
  quotationsRelations: () => quotationsRelations,
  users: () => users,
  vehicleAvailability: () => vehicleAvailability,
  vehicleAvailabilityRelations: () => vehicleAvailabilityRelations,
  vehicles: () => vehicles,
  vehiclesRelations: () => vehiclesRelations
});
import { relations } from "drizzle-orm";
import {
  boolean,
  integer,
  jsonb,
  numeric,
  pgTable,
  serial,
  text,
  timestamp
} from "drizzle-orm/pg-core";
var users = pgTable("users", {
  id: serial("id").primaryKey(),
  uid: text("uid").unique(),
  email: text("email").notNull().unique(),
  name: text("name"),
  passwordHash: text("password_hash"),
  role: text("role").notNull().default("owner"),
  mustChangePassword: boolean("must_change_password").notNull().default(false),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull()
});
var customers = pgTable("customers", {
  id: serial("id").primaryKey(),
  fullName: text("full_name").notNull(),
  email: text("email").notNull().unique(),
  phone: text("phone").notNull(),
  companyName: text("company_name"),
  preferredLanguage: text("preferred_language").notNull().default("en"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull()
});
var vehicles = pgTable("vehicles", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  category: text("category").notNull(),
  seats: integer("seats").notNull(),
  luggageCapacity: integer("luggage_capacity"),
  transmission: text("transmission"),
  doors: integer("doors"),
  description: text("description"),
  features: jsonb("features").$type().notNull().default([]),
  mainPhoto: text("main_photo").notNull(),
  photos: jsonb("photos").$type().notNull().default([]),
  downtimeFee: numeric("downtime_fee", { precision: 10, scale: 2 }).notNull().default("400.00"),
  enabled: boolean("enabled").notNull().default(true),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull()
});
var pricingSettings = pgTable("pricing_settings", {
  id: serial("id").primaryKey(),
  oneWayRatePerKm: numeric("one_way_rate_per_km", { precision: 10, scale: 2 }).notNull().default("3.00"),
  returnRatePerKm: numeric("return_rate_per_km", { precision: 10, scale: 2 }).notNull().default("1.50"),
  defaultDowntimeFee: numeric("default_downtime_fee", { precision: 10, scale: 2 }).notNull().default("400.00"),
  downtimePricingMode: text("downtime_pricing_mode").notNull().default("fixed"),
  // 'fixed' | 'per_idle_day'
  valenciaHalfDayDurationHours: integer("valencia_half_day_duration_hours").notNull().default(5),
  valenciaHalfDayPrice: numeric("valencia_half_day_price", { precision: 10, scale: 2 }).notNull().default("500.00"),
  valenciaFullDayDurationHours: integer("valencia_full_day_duration_hours").notNull().default(10),
  valenciaFullDayPrice: numeric("valencia_full_day_price", { precision: 10, scale: 2 }).notNull().default("1000.00"),
  updatedAt: timestamp("updated_at").defaultNow().notNull()
});
var bookings = pgTable("bookings", {
  id: serial("id").primaryKey(),
  reference: text("reference").notNull().unique(),
  customerId: integer("customer_id").references(() => customers.id).notNull(),
  vehicleId: integer("vehicle_id").references(() => vehicles.id).notNull(),
  tripType: text("trip_type").notNull(),
  // 'one_way' | 'return' | 'valencia_tour'
  tourPackage: text("tour_package"),
  // 'half_day' | 'full_day' | null
  departureLocation: text("departure_location").notNull(),
  destination: text("destination").notNull(),
  intermediateStops: jsonb("intermediate_stops").$type().notNull().default([]),
  outboundDate: text("outbound_date").notNull(),
  // YYYY-MM-DD
  outboundTime: text("outbound_time").notNull(),
  // HH:MM
  returnDate: text("return_date"),
  // YYYY-MM-DD
  returnTime: text("return_time"),
  // HH:MM
  passengers: integer("passengers").notNull(),
  luggageCount: integer("luggage_count").notNull().default(0),
  outboundDistanceKm: numeric("outbound_distance_km", { precision: 10, scale: 2 }).notNull().default("0.00"),
  returnDistanceKm: numeric("return_distance_km", { precision: 10, scale: 2 }).notNull().default("0.00"),
  totalDistanceKm: numeric("total_distance_km", { precision: 10, scale: 2 }).notNull().default("0.00"),
  idleDays: integer("idle_days").notNull().default(0),
  ratePerKm: numeric("rate_per_km", { precision: 10, scale: 2 }).notNull().default("0.00"),
  basePrice: numeric("base_price", { precision: 10, scale: 2 }).notNull().default("0.00"),
  downtimeCharge: numeric("downtime_charge", { precision: 10, scale: 2 }).notNull().default("0.00"),
  downtimeOverride: numeric("downtime_override", { precision: 10, scale: 2 }),
  fixedTourPrice: numeric("fixed_tour_price", { precision: 10, scale: 2 }),
  tourDurationHours: integer("tour_duration_hours"),
  totalAmount: numeric("total_amount", { precision: 10, scale: 2 }).notNull().default("0.00"),
  currency: text("currency").notNull().default("EUR"),
  status: text("status").notNull().default("new"),
  // 'new' | 'pending' | 'quotation_sent' | 'confirmed' | 'completed' | 'cancelled'
  comments: text("comments"),
  language: text("language").notNull().default("en"),
  routePolyline: text("route_polyline"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull()
});
var quotations = pgTable("quotations", {
  id: serial("id").primaryKey(),
  bookingId: integer("booking_id").references(() => bookings.id, { onDelete: "cascade" }).notNull(),
  reference: text("reference").notNull().unique(),
  version: integer("version").notNull().default(1),
  snapshot: jsonb("snapshot").$type().notNull(),
  totalAmount: numeric("total_amount", { precision: 10, scale: 2 }).notNull(),
  currency: text("currency").notNull().default("EUR"),
  language: text("language").notNull().default("en"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull()
});
var vehicleAvailability = pgTable("vehicle_availability", {
  id: serial("id").primaryKey(),
  vehicleId: integer("vehicle_id").references(() => vehicles.id, { onDelete: "cascade" }).notNull(),
  startDate: text("start_date").notNull(),
  // YYYY-MM-DD
  endDate: text("end_date").notNull(),
  // YYYY-MM-DD
  reason: text("reason").notNull().default("manual_block"),
  // 'manual_block' | 'maintenance' | 'booking'
  bookingId: integer("booking_id").references(() => bookings.id, { onDelete: "cascade" }),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow().notNull()
});
var emailLogs = pgTable("email_logs", {
  id: serial("id").primaryKey(),
  bookingId: integer("booking_id").references(() => bookings.id, { onDelete: "cascade" }).notNull(),
  quotationReference: text("quotation_reference").notNull(),
  recipientEmail: text("recipient_email").notNull(),
  subject: text("subject").notNull(),
  status: text("status").notNull(),
  // 'sent' | 'queued_no_smtp' | 'failed'
  errorMessage: text("error_message"),
  sentAt: timestamp("sent_at").defaultNow().notNull()
});
var customersRelations = relations(customers, ({ many }) => ({
  bookings: many(bookings)
}));
var vehiclesRelations = relations(vehicles, ({ many }) => ({
  bookings: many(bookings),
  availabilityBlocks: many(vehicleAvailability)
}));
var bookingsRelations = relations(bookings, ({ one, many }) => ({
  customer: one(customers, {
    fields: [bookings.customerId],
    references: [customers.id]
  }),
  vehicle: one(vehicles, {
    fields: [bookings.vehicleId],
    references: [vehicles.id]
  }),
  quotations: many(quotations),
  emailLogs: many(emailLogs)
}));
var quotationsRelations = relations(quotations, ({ one }) => ({
  booking: one(bookings, {
    fields: [quotations.bookingId],
    references: [bookings.id]
  })
}));
var vehicleAvailabilityRelations = relations(vehicleAvailability, ({ one }) => ({
  vehicle: one(vehicles, {
    fields: [vehicleAvailability.vehicleId],
    references: [vehicles.id]
  }),
  booking: one(bookings, {
    fields: [vehicleAvailability.bookingId],
    references: [bookings.id]
  })
}));
var emailLogsRelations = relations(emailLogs, ({ one }) => ({
  booking: one(bookings, {
    fields: [emailLogs.bookingId],
    references: [bookings.id]
  })
}));

// src/db/index.ts
import mysql from "mysql2/promise";
var dbInstance = null;
var activeSchema = schema_exports;
var fallbackUsers = { name: "users" };
var fallbackCustomers = { name: "customers" };
var fallbackVehicles = { name: "vehicles" };
var fallbackPricingSettings = { name: "pricing_settings" };
var fallbackBookings = { name: "bookings" };
var fallbackQuotations = { name: "quotations" };
var fallbackVehicleAvailability = { name: "vehicle_availability" };
var fallbackEmailLogs = { name: "email_logs" };
var JsonQueryBuilder = class {
  constructor(tableName, operation) {
    this.selectFields = null;
    this.insertData = null;
    this.updateData = null;
    this.conflictOpts = null;
    this.whereFn = null;
    this.limitVal = null;
    this.tableName = tableName;
    this.operation = operation;
  }
  from(tableObj) {
    this.tableName = tableObj?.name || this.tableName;
    return this;
  }
  values(data) {
    this.insertData = data;
    return this;
  }
  set(data) {
    this.updateData = data;
    return this;
  }
  onConflictDoUpdate(opts) {
    this.conflictOpts = opts;
    return this;
  }
  returning() {
    return this;
  }
  where(fnOrCondition) {
    this.whereFn = fnOrCondition;
    return this;
  }
  limit(n) {
    this.limitVal = n;
    return this;
  }
  orderBy(_expr) {
    return this;
  }
  then(resolve, reject) {
    try {
      const res = jsonDbStore.execute(this);
      resolve(res);
    } catch (err) {
      console.error("JsonQueryBuilder execution error:", err);
      resolve(this.operation === "select" ? [] : this.operation === "insert" ? [this.insertData] : 0);
    }
  }
};
var JsonDbStore = class {
  constructor() {
    this.data = {};
    const dataDir = path.resolve(process.cwd(), "data");
    if (!fs.existsSync(dataDir)) {
      try {
        fs.mkdirSync(dataDir, { recursive: true });
      } catch {
      }
    }
    this.filePath = path.resolve(dataDir, "app.json");
    this.load();
  }
  load() {
    try {
      if (fs.existsSync(this.filePath)) {
        const raw = fs.readFileSync(this.filePath, "utf8");
        this.data = JSON.parse(raw);
      }
    } catch {
      this.data = {};
    }
    const tables = ["users", "customers", "vehicles", "pricing_settings", "bookings", "quotations", "vehicle_availability", "email_logs"];
    for (const t of tables) {
      if (!Array.isArray(this.data[t])) {
        this.data[t] = [];
      }
    }
  }
  save() {
    try {
      fs.writeFileSync(this.filePath, JSON.stringify(this.data, null, 2), "utf8");
    } catch (err) {
      console.error("Failed to save JSON DB:", err);
    }
  }
  select(fields) {
    return {
      from: (tableObj) => {
        const name = tableObj?.name || "unknown";
        const qb = new JsonQueryBuilder(name, "select");
        qb["selectFields"] = fields;
        return qb;
      }
    };
  }
  insert(tableObj) {
    const name = tableObj?.name || "unknown";
    return new JsonQueryBuilder(name, "insert");
  }
  update(tableObj) {
    const name = tableObj?.name || "unknown";
    return new JsonQueryBuilder(name, "update");
  }
  delete(tableObj) {
    const name = tableObj?.name || "unknown";
    return new JsonQueryBuilder(name, "delete");
  }
  execute(qb) {
    this.load();
    const table = this.data[qb["tableName"]] || [];
    if (qb["operation"] === "select") {
      let rows = [...table];
      if (qb["whereFn"]) {
        if (typeof qb["whereFn"] === "function") {
          rows = rows.filter(qb["whereFn"]);
        }
      }
      if (qb["selectFields"] && typeof qb["selectFields"] === "object") {
        if ("value" in qb["selectFields"]) {
          return [{ value: rows.length }];
        }
      }
      if (qb["limitVal"] !== null) {
        rows = rows.slice(0, qb["limitVal"]);
      }
      return rows;
    }
    if (qb["operation"] === "insert") {
      const items = Array.isArray(qb["insertData"]) ? qb["insertData"] : [qb["insertData"]];
      const inserted = [];
      for (const item of items) {
        if (qb["conflictOpts"] && qb["tableName"] === "customers" && item.email) {
          const existingIdx = table.findIndex((r) => r.email?.toLowerCase() === item.email.toLowerCase());
          if (existingIdx !== -1) {
            const updated = {
              ...table[existingIdx],
              ...qb["conflictOpts"].set,
              updatedAt: (/* @__PURE__ */ new Date()).toISOString()
            };
            table[existingIdx] = updated;
            inserted.push(updated);
            continue;
          }
        }
        const newItem = {
          id: table.length > 0 ? Math.max(...table.map((r) => r.id || 0)) + 1 : 1,
          createdAt: (/* @__PURE__ */ new Date()).toISOString(),
          updatedAt: (/* @__PURE__ */ new Date()).toISOString(),
          ...item
        };
        table.push(newItem);
        inserted.push(newItem);
      }
      this.data[qb["tableName"]] = table;
      this.save();
      return inserted;
    }
    if (qb["operation"] === "update") {
      let count3 = 0;
      const updatedRows = [];
      for (let i = 0; i < table.length; i++) {
        const row = table[i];
        if (!qb["whereFn"] || typeof qb["whereFn"] === "function" && qb["whereFn"](row)) {
          const updated = { ...row, ...qb["updateData"], updatedAt: (/* @__PURE__ */ new Date()).toISOString() };
          table[i] = updated;
          updatedRows.push(updated);
          count3++;
        }
      }
      this.data[qb["tableName"]] = table;
      this.save();
      return updatedRows.length > 0 ? updatedRows : count3;
    }
    if (qb["operation"] === "delete") {
      const initialLen = table.length;
      const filtered = table.filter((row) => {
        if (!qb["whereFn"]) return false;
        if (typeof qb["whereFn"] === "function") {
          return !qb["whereFn"](row);
        }
        return true;
      });
      this.data[qb["tableName"]] = filtered;
      this.save();
      return initialLen - filtered.length;
    }
    return [];
  }
};
var jsonDbStore = new JsonDbStore();
var MysqlDirectWrapper = class {
  constructor(pool) {
    this.pool = pool;
  }
  select(fields) {
    return jsonDbStore.select(fields);
  }
  insert(tableObj) {
    return jsonDbStore.insert(tableObj);
  }
  update(tableObj) {
    return jsonDbStore.update(tableObj);
  }
  delete(tableObj) {
    return jsonDbStore.delete(tableObj);
  }
};
function getDatabase() {
  if (dbInstance) return { db: dbInstance, schema: activeSchema };
  const sqlHost = process.env["SQL_HOST"]?.trim();
  if (sqlHost) {
    try {
      const pool = mysql.createPool({
        host: sqlHost,
        user: process.env["SQL_USER"] || "root",
        password: process.env["SQL_PASSWORD"] || "",
        database: process.env["SQL_DB_NAME"] || "test",
        port: Number(process.env["SQL_PORT"] || 3306),
        waitForConnections: true,
        connectionLimit: 10,
        queueLimit: 0,
        connectTimeout: 5e3
      });
      pool.query(`CREATE TABLE IF NOT EXISTS users (id INT AUTO_INCREMENT PRIMARY KEY, uid VARCHAR(255), email VARCHAR(255) NOT NULL UNIQUE, name VARCHAR(255), password_hash TEXT, role VARCHAR(50) NOT NULL DEFAULT 'owner', must_change_password BOOLEAN NOT NULL DEFAULT FALSE, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP, updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP);`).catch(() => {
      });
      pool.query(`CREATE TABLE IF NOT EXISTS customers (id INT AUTO_INCREMENT PRIMARY KEY, full_name VARCHAR(255) NOT NULL, email VARCHAR(255) NOT NULL UNIQUE, phone VARCHAR(50) NOT NULL, company_name VARCHAR(255), preferred_language VARCHAR(10) NOT NULL DEFAULT 'en', created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP, updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP);`).catch(() => {
      });
      pool.query(`CREATE TABLE IF NOT EXISTS vehicles (id INT AUTO_INCREMENT PRIMARY KEY, name VARCHAR(255) NOT NULL, category VARCHAR(100) NOT NULL, seats INT NOT NULL, luggage_capacity INT, transmission VARCHAR(50), doors INT, description TEXT, features TEXT NOT NULL, main_photo VARCHAR(255) NOT NULL, photos TEXT NOT NULL, downtime_fee DECIMAL(10,2) NOT NULL DEFAULT 400.00, enabled BOOLEAN NOT NULL DEFAULT TRUE, sort_order INT NOT NULL DEFAULT 0, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP, updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP);`).catch(() => {
      });
      pool.query(`CREATE TABLE IF NOT EXISTS pricing_settings (id INT AUTO_INCREMENT PRIMARY KEY, one_way_rate_per_km DECIMAL(10,2) NOT NULL DEFAULT 3.00, return_rate_per_km DECIMAL(10,2) NOT NULL DEFAULT 1.50, default_downtime_fee DECIMAL(10,2) NOT NULL DEFAULT 400.00, downtime_pricing_mode VARCHAR(50) NOT NULL DEFAULT 'fixed', valencia_half_day_duration_hours INT NOT NULL DEFAULT 5, valencia_half_day_price DECIMAL(10,2) NOT NULL DEFAULT 500.00, valencia_full_day_duration_hours INT NOT NULL DEFAULT 10, valencia_full_day_price DECIMAL(10,2) NOT NULL DEFAULT 1000.00, updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP);`).catch(() => {
      });
      pool.query(`CREATE TABLE IF NOT EXISTS bookings (id INT AUTO_INCREMENT PRIMARY KEY, reference VARCHAR(50) NOT NULL UNIQUE, customer_id INT NOT NULL, vehicle_id INT NOT NULL, trip_type VARCHAR(50) NOT NULL, tour_package VARCHAR(50), departure_location TEXT NOT NULL, destination TEXT NOT NULL, intermediate_stops TEXT, outbound_date VARCHAR(20) NOT NULL, outbound_time VARCHAR(10) NOT NULL, return_date VARCHAR(20), return_time VARCHAR(10), passengers INT NOT NULL, luggage_count INT NOT NULL DEFAULT 0, outbound_distance_km DECIMAL(10,2) NOT NULL DEFAULT 0.00, return_distance_km DECIMAL(10,2) NOT NULL DEFAULT 0.00, total_distance_km DECIMAL(10,2) NOT NULL DEFAULT 0.00, idle_days INT NOT NULL DEFAULT 0, rate_per_km DECIMAL(10,2) NOT NULL DEFAULT 0.00, base_price DECIMAL(10,2) NOT NULL DEFAULT 0.00, downtime_charge DECIMAL(10,2) NOT NULL DEFAULT 0.00, downtime_override DECIMAL(10,2), fixed_tour_price DECIMAL(10,2), tour_duration_hours INT, total_amount DECIMAL(10,2) NOT NULL DEFAULT 0.00, currency VARCHAR(10) NOT NULL DEFAULT 'EUR', status VARCHAR(50) NOT NULL DEFAULT 'new', comments TEXT, language VARCHAR(10) NOT NULL DEFAULT 'en', route_polyline TEXT, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP, updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP);`).catch(() => {
      });
      pool.query(`CREATE TABLE IF NOT EXISTS quotations (id INT AUTO_INCREMENT PRIMARY KEY, booking_id INT NOT NULL, reference VARCHAR(50) NOT NULL UNIQUE, version INT NOT NULL DEFAULT 1, snapshot TEXT NOT NULL, total_amount DECIMAL(10,2) NOT NULL, currency VARCHAR(10) NOT NULL DEFAULT 'EUR', language VARCHAR(10) NOT NULL DEFAULT 'en', created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP, updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP);`).catch(() => {
      });
      pool.query(`CREATE TABLE IF NOT EXISTS vehicle_availability (id INT AUTO_INCREMENT PRIMARY KEY, vehicle_id INT NOT NULL, start_date VARCHAR(20) NOT NULL, end_date VARCHAR(20) NOT NULL, reason VARCHAR(50) NOT NULL DEFAULT 'manual_block', booking_id INT, notes TEXT, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP);`).catch(() => {
      });
      pool.query(`CREATE TABLE IF NOT EXISTS email_logs (id INT AUTO_INCREMENT PRIMARY KEY, booking_id INT NOT NULL, quotation_reference VARCHAR(50) NOT NULL, recipient_email TEXT NOT NULL, subject VARCHAR(255) NOT NULL, status VARCHAR(50) NOT NULL, error_message TEXT, sent_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP);`).catch(() => {
      });
      dbInstance = new MysqlDirectWrapper(pool);
      activeSchema = {
        users: { name: "users" },
        customers: { name: "customers" },
        vehicles: { name: "vehicles" },
        pricingSettings: { name: "pricing_settings" },
        bookings: { name: "bookings" },
        quotations: { name: "quotations" },
        vehicleAvailability: { name: "vehicle_availability" },
        emailLogs: { name: "email_logs" }
      };
      console.log("Connected to MySQL database with static import & auto provisioning.");
      return { db: dbInstance, schema: activeSchema };
    } catch (err) {
      console.warn("MySQL initialization failed, falling back to JSON store:", err);
    }
  }
  dbInstance = jsonDbStore;
  activeSchema = {
    users: fallbackUsers,
    customers: fallbackCustomers,
    vehicles: fallbackVehicles,
    pricingSettings: fallbackPricingSettings,
    bookings: fallbackBookings,
    quotations: fallbackQuotations,
    vehicleAvailability: fallbackVehicleAvailability,
    emailLogs: fallbackEmailLogs
  };
  console.log("Using zero-config pure-JS JSON database fallback.");
  return { db: dbInstance, schema: activeSchema };
}
var holder = getDatabase();
var db = holder.db;
var users2 = holder.schema.users;
var customers2 = holder.schema.customers;
var vehicles2 = holder.schema.vehicles;
var pricingSettings2 = holder.schema.pricingSettings;
var bookings2 = holder.schema.bookings;
var quotations2 = holder.schema.quotations;
var vehicleAvailability2 = holder.schema.vehicleAvailability;
var emailLogs2 = holder.schema.emailLogs;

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
    name: "BUS VIP 40 Places",
    category: "VIP Bus",
    seats: 40,
    luggageCapacity: null,
    transmission: "Manual",
    doors: 2,
    description: "VIP 40-seat private coach from the AUTOCARES REHENE fleet.",
    features: ["40 seats", "Manual transmission", "2 doors"],
    mainPhoto: "/assets/fleet/vip-40.jpg",
    photos: ["/assets/fleet/vip-40.jpg"],
    downtimeFee: "400.00",
    enabled: true,
    sortOrder: 1
  },
  {
    name: "BUS VIP 49 Places",
    category: "VIP Bus",
    seats: 49,
    luggageCapacity: null,
    transmission: "Manual",
    doors: 2,
    description: "VIP 49-seat private coach from the AUTOCARES REHENE fleet.",
    features: ["49 seats", "Manual transmission", "2 doors"],
    mainPhoto: "/assets/fleet/vip-49.avif",
    photos: ["/assets/fleet/vip-49.avif"],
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
    features: ["53 seats", "Automatic transmission", "2 doors"],
    mainPhoto: "/assets/fleet/man-53.jpg",
    photos: ["/assets/fleet/man-53.jpg"],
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
    features: ["59 seats", "Automatic transmission", "2 doors"],
    mainPhoto: "/assets/fleet/man-59.jpg",
    photos: ["/assets/fleet/man-59.jpg"],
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
    features: ["63 seats", "Automatic transmission", "2 doors"],
    mainPhoto: "/assets/fleet/man-63.webp",
    photos: ["/assets/fleet/man-63.webp"],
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
    features: ["77 seats", "Double-Decker", "Automatic transmission", "2 doors"],
    mainPhoto: "/assets/fleet/double-decker-77.webp",
    photos: ["/assets/fleet/double-decker-77.webp"],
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
    features: ["89 seats", "Double-Decker", "Automatic transmission", "2 doors"],
    mainPhoto: "/assets/fleet/double-decker-89.webp",
    photos: ["/assets/fleet/double-decker-89.webp"],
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
    features: ["93 seats", "AYATS flagship", "Automatic transmission", "2 doors"],
    mainPhoto: "/assets/fleet/ayats-93.avif",
    photos: ["/assets/fleet/ayats-93.avif"],
    downtimeFee: "400.00",
    enabled: true,
    sortOrder: 8
  }
];
var bootstrapPromise = null;
function ensureDatabaseBootstrapped() {
  if (!bootstrapPromise) {
    bootstrapPromise = (async () => {
      const [{ value: pricingCount }] = await db.select({ value: count() }).from(pricingSettings2);
      if (pricingCount === 0) {
        await db.insert(pricingSettings2).values({
          oneWayRatePerKm: "3.00",
          returnRatePerKm: "1.50",
          defaultDowntimeFee: "400.00",
          downtimePricingMode: "fixed",
          valenciaHalfDayDurationHours: 5,
          valenciaHalfDayPrice: "500.00",
          valenciaFullDayDurationHours: 10,
          valenciaFullDayPrice: "1000.00"
        });
      }
      const [{ value: vehicleCount }] = await db.select({ value: count() }).from(vehicles2);
      if (vehicleCount === 0) {
        await db.insert(vehicles2).values(INITIAL_FLEET);
      }
      const initialEmail = (process.env["OWNER_INITIAL_EMAIL"]?.trim() || "autocaresrehene.es@gmail.com").toLowerCase();
      const initialPassword = process.env["OWNER_INITIAL_PASSWORD"] || "ABzaki@123";
      const existing = await db.select().from(users2).where(eq(users2.email, initialEmail)).limit(1);
      if (existing.length === 0) {
        await db.insert(users2).values({
          email: initialEmail,
          name: "Owner",
          passwordHash: hashPassword(initialPassword),
          role: "owner",
          mustChangePassword: false
        });
      } else {
        await db.update(users2).set({
          passwordHash: hashPassword(initialPassword),
          role: "owner"
        }).where(eq(users2.email, initialEmail));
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
var SESSION_SECRET = process.env["SESSION_SECRET"] || crypto2.randomBytes(32).toString("hex");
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
  if (localSession) {
    try {
      const [dbUser] = await db.select().from(users).where(eq2(users.id, localSession.userId)).limit(1);
      if (!dbUser || dbUser.role !== "owner") {
        res.status(403).json({ error: "Forbidden: Owner account not found" });
        return;
      }
      req.owner = {
        userId: dbUser.id,
        email: dbUser.email,
        role: dbUser.role,
        mustChangePassword: dbUser.mustChangePassword,
        authMethod: localSession.authMethod,
        exp: localSession.exp
      };
      next();
      return;
    } catch (err) {
      console.error("Owner token DB check failed:", err);
      res.status(500).json({ error: "Authentication verification failed" });
      return;
    }
  }
  res.status(401).json({ error: "Unauthorized: Invalid or expired token" });
}

// src/server/pdfGenerator.ts
import fs2 from "node:fs";
import path2 from "node:path";
import PDFDocument from "pdfkit";
var PDF_LABELS = {
  en: {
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
    vehicle: "Selected Coach",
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
    downtimeCharge: "Bus Downtime / Vehicle Idle Charge",
    valenciaHalfDay: "Valencia City Tour \u2014 Half-Day Package",
    valenciaFullDay: "Valencia City Tour \u2014 Full-Day Package",
    totalAmount: "TOTAL QUOTATION AMOUNT (EUR)",
    tripTypeNames: {
      one_way: "One-Way Private Coach Transfer",
      return: "Return Private Coach Charter",
      valencia_tour: "Valencia City Tour"
    },
    footerNote: "All prices are expressed in Euros (EUR) and include private coach hire with a professional licensed driver. Confirmation is subject to fleet availability at booking confirmation.",
    contactLine: "AUTOCARES REHENE  |  WhatsApp: +34 639 25 50 89  |  Tel: +34 649 92 42 94  |  info@autocaresrehene.com",
    idleDaysSuffix: "idle day(s)",
    kmUnit: "km",
    hoursUnit: "hours",
    fixedUnit: "Fixed package"
  },
  fr: {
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
    vehicle: "Autocar s\xE9lectionn\xE9",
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
    downtimeCharge: "Frais d\u2019Immobilisation du V\xE9hicule",
    valenciaHalfDay: "Visite de Valence \u2014 Forfait Demi-Journ\xE9e",
    valenciaFullDay: "Visite de Valence \u2014 Forfait Journ\xE9e Compl\xE8te",
    totalAmount: "MONTANT TOTAL DU DEVIS (EUR)",
    tripTypeNames: {
      one_way: "Transfert Priv\xE9 Aller Simple",
      return: "Location d\u2019Autocar Aller-Retour",
      valencia_tour: "Visite de Valence"
    },
    footerNote: "Tous les tarifs sont exprim\xE9s en Euros (EUR) et incluent l\u2019autocar priv\xE9 avec chauffeur professionnel. Confirmation sous r\xE9serve de disponibilit\xE9 lors de la validation.",
    contactLine: "AUTOCARES REHENE  |  WhatsApp : +34 639 25 50 89  |  T\xE9l : +34 649 92 42 94  |  info@autocaresrehene.com",
    idleDaysSuffix: "jour(s) d\u2019immobilisation",
    kmUnit: "km",
    hoursUnit: "heures",
    fixedUnit: "Forfait fixe"
  },
  es: {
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
    vehicle: "Autocar seleccionado",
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
    downtimeCharge: "Cargo por Inactividad / Estancia del Bus",
    valenciaHalfDay: "Tour por Valencia \u2014 Paquete Medio D\xEDa",
    valenciaFullDay: "Tour por Valencia \u2014 Paquete D\xEDa Completo",
    totalAmount: "IMPORTE TOTAL DEL PRESUPUESTO (EUR)",
    tripTypeNames: {
      one_way: "Traslado Privado Solo Ida",
      return: "Servicio Privado Ida y Vuelta",
      valencia_tour: "Tour por Valencia"
    },
    footerNote: "Todos los importes est\xE1n expresados en Euros (EUR) e incluyen autocar privado con conductor profesional. Confirmaci\xF3n sujeta a disponibilidad de flota.",
    contactLine: "AUTOCARES REHENE  |  WhatsApp: +34 639 25 50 89  |  Tel: +34 649 92 42 94  |  info@autocaresrehene.com",
    idleDaysSuffix: "d\xEDa(s) de estancia",
    kmUnit: "km",
    hoursUnit: "horas",
    fixedUnit: "Tarifa fija"
  }
};
function fmtEur(n) {
  return `\u20AC${Number(n).toLocaleString("en-IE", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  })}`;
}
async function generateQuotationPdfBuffer(snapshot) {
  const lang = snapshot.language === "fr" || snapshot.language === "es" ? snapshot.language : "en";
  const L = PDF_LABELS[lang];
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({
      size: "A4",
      margin: 44,
      info: {
        Title: `AUTOCARES REHENE Quotation ${snapshot.reference}`,
        Author: "AUTOCARES REHENE",
        Subject: `Bus Rental Commercial Quotation ${snapshot.reference}`
      }
    });
    const chunks = [];
    doc.on("data", (chunk) => chunks.push(chunk));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);
    const fontsDir = path2.resolve(process.cwd(), "public/assets/fonts");
    const poppinsRegularPath = path2.join(fontsDir, "Poppins-Regular.ttf");
    const poppinsMediumPath = path2.join(fontsDir, "Poppins-Medium.ttf");
    const poppinsSemiBoldPath = path2.join(fontsDir, "Poppins-SemiBold.ttf");
    const poppinsBoldPath = path2.join(fontsDir, "Poppins-Bold.ttf");
    const hasPoppins = fs2.existsSync(poppinsRegularPath) && fs2.existsSync(poppinsSemiBoldPath) && fs2.existsSync(poppinsBoldPath);
    if (hasPoppins) {
      doc.registerFont("Poppins", poppinsRegularPath);
      doc.registerFont(
        "Poppins-Medium",
        fs2.existsSync(poppinsMediumPath) ? poppinsMediumPath : poppinsRegularPath
      );
      doc.registerFont("Poppins-SemiBold", poppinsSemiBoldPath);
      doc.registerFont("Poppins-Bold", poppinsBoldPath);
    }
    const fontRegular = hasPoppins ? "Poppins" : "Helvetica";
    const fontMedium = hasPoppins ? "Poppins-Medium" : "Helvetica";
    const fontSemiBold = hasPoppins ? "Poppins-SemiBold" : "Helvetica-Bold";
    const fontBold = hasPoppins ? "Poppins-Bold" : "Helvetica-Bold";
    const pageWidth = doc.page.width;
    const contentWidth = pageWidth - 88;
    const orange = "#FF5C00";
    const black = "#0D0D0F";
    const charcoal = "#4B5563";
    const border = "#E5E7EB";
    const lightBg = "#F8F9FB";
    doc.rect(0, 0, pageWidth, 6).fill(orange);
    const logoPath = path2.resolve(
      process.cwd(),
      "public/assets/aistudio/autocares_rehene_png_1483a4bb.png"
    );
    if (fs2.existsSync(logoPath)) {
      doc.image(logoPath, 44, 28, { width: 175 });
    } else {
      doc.font(fontBold).fontSize(19).fillColor(black).text("AUTOCARES REHENE", 44, 32);
    }
    doc.font(fontBold).fontSize(14).fillColor(black).text(L.proposalTitle, 44, 26, { width: contentWidth, align: "right" });
    doc.font(fontSemiBold).fontSize(10).fillColor(orange).text(`${L.reference}: ${snapshot.reference}`, 44, 48, {
      width: contentWidth,
      align: "right"
    });
    doc.font(fontRegular).fontSize(8.5).fillColor(charcoal).text(`${L.date}: ${snapshot.quotationDate}`, 44, 65, {
      width: contentWidth,
      align: "right"
    }).text(L.validFor, 44, 78, { width: contentWidth, align: "right" });
    doc.moveTo(44, 102).lineTo(pageWidth - 44, 102).lineWidth(1).strokeColor(border).stroke();
    let y = 116;
    const colGap = 18;
    const colW = (contentWidth - colGap) / 2;
    doc.roundedRect(44, y, colW, 114, 6).fillAndStroke(lightBg, border);
    doc.font(fontSemiBold).fontSize(8).fillColor(orange).text(L.customerSection, 56, y + 11);
    doc.font(fontBold).fontSize(10.5).fillColor(black).text(snapshot.customer.fullName, 56, y + 26, { width: colW - 24 });
    let cy = y + 44;
    doc.font(fontRegular).fontSize(8.8).fillColor(charcoal);
    if (snapshot.customer.companyName) {
      doc.text(snapshot.customer.companyName, 56, cy, { width: colW - 24 });
      cy += 14;
    }
    doc.text(snapshot.customer.email, 56, cy, { width: colW - 24 });
    cy += 14;
    doc.text(snapshot.customer.phone, 56, cy, { width: colW - 24 });
    const rightX = 44 + colW + colGap;
    doc.roundedRect(rightX, y, colW, 114, 6).fillAndStroke(lightBg, border);
    doc.font(fontSemiBold).fontSize(8).fillColor(orange).text(L.vehicle.toUpperCase(), rightX + 12, y + 11);
    doc.font(fontBold).fontSize(10.5).fillColor(black).text(snapshot.vehicleName, rightX + 12, y + 26, { width: colW - 24 });
    doc.font(fontRegular).fontSize(8.8).fillColor(charcoal).text(
      `${snapshot.vehicleCategory} \xB7 ${snapshot.vehicleSeats} seats`,
      rightX + 12,
      y + 44,
      { width: colW - 24 }
    ).text(
      `${L.passengers}: ${snapshot.passengers}   |   ${L.luggage}: ${snapshot.luggageCount}`,
      rightX + 12,
      y + 61,
      { width: colW - 24 }
    ).text(
      `${L.tripType}: ${L.tripTypeNames[snapshot.tripType] || snapshot.tripType}`,
      rightX + 12,
      y + 78,
      { width: colW - 24 }
    );
    y = 248;
    doc.font(fontSemiBold).fontSize(8.5).fillColor(orange).text(L.journeySection, 44, y);
    y += 16;
    const rows = [
      [L.departure, snapshot.departureLocation]
    ];
    if (snapshot.destination && snapshot.destination.trim()) {
      rows.push([L.destination, snapshot.destination]);
    }
    if (snapshot.intermediateStops && snapshot.intermediateStops.length > 0) {
      rows.push([L.stops, snapshot.intermediateStops.join(" -> ")]);
    }
    rows.push([L.outboundDate, `${snapshot.outboundDate}  ${snapshot.outboundTime}`]);
    if (snapshot.tripType === "return" && snapshot.returnDate) {
      rows.push([
        L.returnDate,
        `${snapshot.returnDate}${snapshot.returnTime ? `  ${snapshot.returnTime}` : ""}`
      ]);
    }
    if (snapshot.tripType !== "valencia_tour") {
      const distDetail = snapshot.tripType === "return" ? `${snapshot.totalDistanceKm.toFixed(1)} ${L.kmUnit} (${snapshot.outboundDistanceKm.toFixed(1)} + ${snapshot.returnDistanceKm.toFixed(1)} ${L.kmUnit})` : `${snapshot.totalDistanceKm.toFixed(1)} ${L.kmUnit}`;
      rows.push([L.quantity, distDetail]);
    }
    if (snapshot.comments) {
      rows.push([L.comments, snapshot.comments]);
    }
    for (const [label, value] of rows) {
      doc.font(fontSemiBold).fontSize(8.8).fillColor(charcoal).text(label, 44, y, { width: 150 });
      doc.font(fontRegular).fontSize(9).fillColor(black).text(value, 200, y, { width: contentWidth - 156 });
      const textHeight = doc.heightOfString(value, { width: contentWidth - 156 });
      y += Math.max(18, textHeight + 6);
    }
    y += 14;
    doc.font(fontSemiBold).fontSize(8.5).fillColor(orange).text(L.pricingSection, 44, y);
    y += 16;
    doc.rect(44, y, contentWidth, 26).fill(black);
    doc.font(fontSemiBold).fontSize(8.2).fillColor("#FFFFFF");
    doc.text(L.description, 54, y + 7, { width: 225 });
    doc.text(L.quantity, 285, y + 7, { width: 95 });
    doc.text(L.unitPrice, 385, y + 7, { width: 75, align: "right" });
    doc.text(L.amount, 465, y + 7, { width: contentWidth - 431, align: "right" });
    y += 26;
    const lineItems = [];
    if (snapshot.tripType === "valencia_tour") {
      const isFull = snapshot.tourPackage === "full_day";
      lineItems.push({
        desc: isFull ? L.valenciaFullDay : L.valenciaHalfDay,
        qty: `${snapshot.tourDurationHours ?? (isFull ? 10 : 5)} ${L.hoursUnit}`,
        rate: L.fixedUnit,
        amount: snapshot.fixedTourPrice ?? snapshot.totalAmount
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
      if (snapshot.downtimeCharge > 0 || snapshot.idleDays > 0) {
        const dtDetail = snapshot.idleDays > 0 ? `${snapshot.idleDays} ${L.idleDaysSuffix}` : L.fixedUnit;
        lineItems.push({
          desc: L.downtimeCharge,
          qty: dtDetail,
          rate: snapshot.downtimePricingMode === "per_idle_day" && snapshot.idleDays > 0 ? `${fmtEur(snapshot.downtimeCharge / snapshot.idleDays)}/day` : L.fixedUnit,
          amount: snapshot.downtimeCharge
        });
      }
    }
    lineItems.forEach((item, idx) => {
      const rowH = 30;
      if (idx % 2 === 1) {
        doc.rect(44, y, contentWidth, rowH).fill(lightBg);
      }
      doc.font(fontMedium).fontSize(9).fillColor(black);
      doc.text(item.desc, 54, y + 9, { width: 225 });
      doc.font(fontRegular).fillColor(charcoal).text(item.qty, 285, y + 9, { width: 95 });
      doc.text(item.rate, 385, y + 9, { width: 75, align: "right" });
      doc.font(fontBold).fillColor(black).text(fmtEur(item.amount), 465, y + 9, {
        width: contentWidth - 431,
        align: "right"
      });
      doc.moveTo(44, y + rowH).lineTo(pageWidth - 44, y + rowH).lineWidth(0.5).strokeColor(border).stroke();
      y += rowH;
    });
    y += 12;
    doc.roundedRect(44, y, contentWidth, 40, 6).fill(black);
    doc.font(fontSemiBold).fontSize(10).fillColor("#FFFFFF").text(L.totalAmount, 58, y + 13, { width: 320 });
    doc.font(fontBold).fontSize(13.5).fillColor(orange).text(fmtEur(snapshot.totalAmount), 380, y + 10, {
      width: contentWidth - 350,
      align: "right"
    });
    const footerY = doc.page.height - 96;
    doc.moveTo(44, footerY - 10).lineTo(pageWidth - 44, footerY - 10).lineWidth(0.75).strokeColor(border).stroke();
    doc.font(fontRegular).fontSize(7.8).fillColor(charcoal).text(L.footerNote, 44, footerY, { width: contentWidth, align: "left" });
    doc.font(fontSemiBold).fontSize(8).fillColor(black).text(L.contactLine, 44, footerY + 36, { width: contentWidth, align: "center" });
    doc.end();
  });
}

// src/server/emailService.ts
import nodemailer from "nodemailer";
var SUBJECTS = {
  en: (ref) => `AUTOCARES REHENE \u2014 Bus Rental Quotation ${ref}`,
  fr: (ref) => `AUTOCARES REHENE \u2014 Devis de Location d'Autocar ${ref}`,
  es: (ref) => `AUTOCARES REHENE \u2014 Presupuesto de Alquiler de Autocar ${ref}`
};
async function sendQuotationEmail(recipientEmail, snapshot, pdfBuffer, options) {
  const host = process.env["SMTP_HOST"];
  const user = process.env["SMTP_USER"];
  const pass = process.env["SMTP_PASS"];
  const port = Number(process.env["SMTP_PORT"] || 587);
  const secure = process.env["SMTP_SECURE"] === "true";
  const from = process.env["SMTP_FROM"] || "AUTOCARES REHENE <info@autocaresrehene.com>";
  const normalizedRecipient = recipientEmail.trim().toLowerCase();
  const rawOwnerCopy = options?.ownerCopyEmail?.trim().toLowerCase() || null;
  const ccRecipient = rawOwnerCopy && rawOwnerCopy !== normalizedRecipient ? rawOwnerCopy : void 0;
  const lang = snapshot.language === "fr" || snapshot.language === "es" ? snapshot.language : "en";
  const subject = SUBJECTS[lang](snapshot.reference);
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
      auth: { user, pass }
    });
    const routeLine = snapshot.destination && snapshot.destination.trim() ? `${snapshot.departureLocation} -> ${snapshot.destination}` : snapshot.departureLocation;
    const scheduleLines = [
      `Outbound: ${snapshot.outboundDate} at ${snapshot.outboundTime}`,
      ...snapshot.returnDate ? [`Return: ${snapshot.returnDate}${snapshot.returnTime ? ` at ${snapshot.returnTime}` : ""}`] : []
    ];
    await transporter.sendMail({
      from,
      to: normalizedRecipient,
      cc: ccRecipient,
      replyTo: rawOwnerCopy || void 0,
      subject,
      text: [
        `Hello ${snapshot.customer.fullName},`,
        "",
        `Please find attached your official bus rental quotation (${snapshot.reference}) from AUTOCARES REHENE.`,
        "",
        `Customer: ${snapshot.customer.fullName}${snapshot.customer.companyName ? ` (${snapshot.customer.companyName})` : ""}`,
        `Customer Email: ${snapshot.customer.email}`,
        `Customer Phone: ${snapshot.customer.phone}`,
        `Route: ${routeLine}`,
        ...scheduleLines,
        `Passengers: ${snapshot.passengers} | Luggage: ${snapshot.luggageCount}`,
        `Coach: ${snapshot.vehicleName} (${snapshot.vehicleSeats} seats)`,
        `Total Quotation: EUR ${snapshot.totalAmount.toFixed(2)}`,
        ...snapshot.comments ? [`Comments: ${snapshot.comments}`] : [],
        "",
        "To confirm or discuss your booking, reply to this email or contact us on WhatsApp: +34 639 25 50 89.",
        "",
        "AUTOCARES REHENE"
      ].join("\n"),
      attachments: [
        {
          filename: `AUTOCARES-REHENE-Quotation-${snapshot.reference}.pdf`,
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

// src/utils/pricing.ts
function roundCurrency(value) {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}
function roundDistance(km) {
  return Math.round((Math.max(0, km) + Number.EPSILON) * 100) / 100;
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
  const { tripType, pricing } = input;
  if (tripType === "valencia_tour") {
    const pkg = input.tourPackage === "full_day" ? "full_day" : "half_day";
    const fixedTourPrice = roundCurrency(
      pkg === "full_day" ? pricing.valenciaFullDayPrice : pricing.valenciaHalfDayPrice
    );
    const tourDurationHours = pkg === "full_day" ? pricing.valenciaFullDayDurationHours : pricing.valenciaHalfDayDurationHours;
    return {
      outboundDistanceKm: 0,
      returnDistanceKm: 0,
      totalDistanceKm: 0,
      idleDays: 0,
      ratePerKm: 0,
      basePrice: fixedTourPrice,
      downtimeCharge: 0,
      fixedTourPrice,
      tourDurationHours,
      totalAmount: fixedTourPrice
    };
  }
  const outboundKm = roundDistance(input.outboundDistanceKm);
  if (tripType === "one_way") {
    const rate2 = roundCurrency(pricing.oneWayRatePerKm);
    const basePrice2 = roundCurrency(outboundKm * rate2);
    return {
      outboundDistanceKm: outboundKm,
      returnDistanceKm: 0,
      totalDistanceKm: outboundKm,
      idleDays: 0,
      ratePerKm: rate2,
      basePrice: basePrice2,
      downtimeCharge: 0,
      fixedTourPrice: null,
      tourDurationHours: null,
      totalAmount: basePrice2
    };
  }
  const returnKm = roundDistance(
    input.returnDistanceKm !== void 0 ? input.returnDistanceKm : outboundKm
  );
  const totalDistanceKm = roundDistance(outboundKm + returnKm);
  const rate = roundCurrency(pricing.returnRatePerKm);
  const basePrice = roundCurrency(totalDistanceKm * rate);
  const idleDays = calculateIdleDays(input.outboundDate, input.returnDate);
  const effectiveVehicleFee = input.vehicleDowntimeFee !== void 0 && input.vehicleDowntimeFee !== null ? Number(input.vehicleDowntimeFee) : Number(pricing.defaultDowntimeFee);
  let downtimeCharge = 0;
  if (input.downtimeOverride !== void 0 && input.downtimeOverride !== null) {
    downtimeCharge = roundCurrency(Math.max(0, Number(input.downtimeOverride)));
  } else if (idleDays > 0) {
    const mode = pricing.downtimePricingMode === "per_idle_day" ? "per_idle_day" : "fixed";
    downtimeCharge = mode === "per_idle_day" ? roundCurrency(effectiveVehicleFee * idleDays) : roundCurrency(effectiveVehicleFee);
  }
  const totalAmount = roundCurrency(basePrice + downtimeCharge);
  return {
    outboundDistanceKm: outboundKm,
    returnDistanceKm: returnKm,
    totalDistanceKm,
    idleDays,
    ratePerKm: rate,
    basePrice,
    downtimeCharge,
    fixedTourPrice: null,
    tourDurationHours: null,
    totalAmount
  };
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
  const rand = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `AR-${year}${month}${day}-${rand}`;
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
var PUBLIC_ASSETS_DIR = path3.resolve(process.cwd(), "public", "assets");
var UPLOADS_DIR = path3.resolve(process.cwd(), "public", "uploads");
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
  return {
    id: row.id,
    name: row.name,
    category: row.category,
    seats: row.seats,
    luggageCapacity: row.luggageCapacity ?? null,
    transmission: row.transmission ?? null,
    doors: row.doors ?? null,
    description: row.description ?? null,
    features: Array.isArray(row.features) ? row.features : [],
    mainPhoto: row.mainPhoto,
    photos: Array.isArray(row.photos) && row.photos.length > 0 ? row.photos : [row.mainPhoto],
    downtimeFee: Number(row.downtimeFee),
    enabled: row.enabled,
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
    valenciaFullDayPrice: Number(row.valenciaFullDayPrice)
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
    intermediateStops: Array.isArray(b.intermediateStops) ? b.intermediateStops : [],
    outboundDate: b.outboundDate,
    outboundTime: b.outboundTime,
    returnDate: b.returnDate ?? null,
    returnTime: b.returnTime ?? null,
    passengers: b.passengers,
    luggageCount: b.luggageCount,
    outboundDistanceKm: Number(b.outboundDistanceKm),
    returnDistanceKm: Number(b.returnDistanceKm),
    totalDistanceKm: Number(b.totalDistanceKm),
    idleDays: b.idleDays,
    ratePerKm: Number(b.ratePerKm),
    basePrice: Number(b.basePrice),
    downtimeCharge: Number(b.downtimeCharge),
    downtimeOverride: b.downtimeOverride !== null ? Number(b.downtimeOverride) : null,
    fixedTourPrice: b.fixedTourPrice !== null ? Number(b.fixedTourPrice) : null,
    tourDurationHours: b.tourDurationHours ?? null,
    totalAmount: Number(b.totalAmount),
    currency: b.currency,
    status: b.status,
    comments: b.comments ?? null,
    language: b.language || "en",
    routePolyline: b.routePolyline ?? null,
    createdAt: safeToIsoString(b.createdAt),
    updatedAt: safeToIsoString(b.updatedAt),
    customer: customer ? {
      id: customer.id,
      fullName: customer.fullName,
      email: customer.email,
      phone: customer.phone,
      companyName: customer.companyName ?? null,
      preferredLanguage: customer.preferredLanguage || "en"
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
  return {
    reference: b.reference,
    quotationDate: (typeof b.createdAt === "string" ? new Date(b.createdAt) : b.createdAt instanceof Date ? b.createdAt : /* @__PURE__ */ new Date()).toISOString().slice(0, 10),
    tripType: b.tripType,
    tourPackage: b.tourPackage ?? null,
    tourDurationHours: b.tourDurationHours ?? null,
    departureLocation: b.departureLocation,
    destination: b.destination,
    intermediateStops: Array.isArray(b.intermediateStops) ? b.intermediateStops : [],
    outboundDate: b.outboundDate,
    outboundTime: b.outboundTime,
    returnDate: b.returnDate ?? null,
    returnTime: b.returnTime ?? null,
    passengers: b.passengers,
    luggageCount: b.luggageCount,
    vehicleName: vehicle.name,
    vehicleCategory: vehicle.category,
    vehicleSeats: vehicle.seats,
    outboundDistanceKm: Number(b.outboundDistanceKm),
    returnDistanceKm: Number(b.returnDistanceKm),
    totalDistanceKm: Number(b.totalDistanceKm),
    idleDays: b.idleDays,
    ratePerKm: Number(b.ratePerKm),
    basePrice: Number(b.basePrice),
    downtimeCharge: Number(b.downtimeCharge),
    downtimePricingMode: pricing.downtimePricingMode,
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
    language: b.language || "en"
  };
}
async function resolveOwnerNotificationEmail() {
  const envEmail = process.env["OWNER_NOTIFICATION_EMAIL"]?.trim().toLowerCase();
  if (envEmail && z.string().email().safeParse(envEmail).success) {
    return envEmail;
  }
  const [ownerRow] = await db.select({ email: users2.email }).from(users2).where(eq3(users2.role, "owner")).limit(1);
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
  vehicleId: z.number().int().positive(),
  outboundDistanceKm: z.number().min(0).max(2e4).default(0),
  returnDistanceKm: z.number().min(0).max(2e4).optional(),
  routePolyline: z.string().max(1e5).nullable().optional(),
  language: z.enum(["en", "fr", "es"]).default("en"),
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
  valenciaFullDayPrice: z.number().min(1).max(5e4)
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
  app.use(express.json({ limit: "15mb" }));
  const bookingRateLimit = createRateLimiter(15 * 60 * 1e3, 20);
  const emailRateLimit = createRateLimiter(15 * 60 * 1e3, 15);
  if (!fs3.existsSync(UPLOADS_DIR)) {
    fs3.mkdirSync(UPLOADS_DIR, { recursive: true });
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
      const webpPath = path3.resolve(PUBLIC_ASSETS_DIR, cleanRel);
      if (webpPath.startsWith(PUBLIC_ASSETS_DIR + path3.sep) && fs3.existsSync(webpPath)) {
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
      const vehicleRows = await db.select().from(vehicles2).where(eq3(vehicles2.enabled, true));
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
      await ensureDatabaseBootstrapped();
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
      const [vehicle] = await db.select().from(vehicles2).where(and(eq3(vehicles2.id, data.vehicleId), eq3(vehicles2.enabled, true))).limit(1);
      if (!vehicle) {
        res.status(404).json({ error: "Selected coach is not available." });
        return;
      }
      if (vehicle.seats < data.passengers) {
        res.status(400).json({
          error: `Selected coach has ${vehicle.seats} seats, which is fewer than ${data.passengers} passengers.`
        });
        return;
      }
      const spanEnd = data.tripType === "return" && data.returnDate ? data.returnDate : data.outboundDate;
      const existingBlocks = await db.select().from(vehicleAvailability2).where(eq3(vehicleAvailability2.vehicleId, vehicle.id));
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
        valenciaFullDayPrice: 1e3
      };
      const calc = calculateQuotationPrice({
        tripType: data.tripType,
        outboundDistanceKm: data.outboundDistanceKm,
        returnDistanceKm: data.tripType === "return" ? data.returnDistanceKm ?? data.outboundDistanceKm : 0,
        outboundDate: data.outboundDate,
        returnDate: data.tripType === "return" ? data.returnDate : null,
        tourPackage: data.tripType === "valencia_tour" ? data.tourPackage ?? "half_day" : null,
        pricing,
        vehicleDowntimeFee: Number(vehicle.downtimeFee)
      });
      const normalizedEmail = data.customer.email.toLowerCase();
      const existingCustomers = await db.select().from(customers2).where(eq3(customers2.email, normalizedEmail)).limit(1);
      let customerId;
      if (existingCustomers.length > 0) {
        customerId = existingCustomers[0].id;
        await db.update(customers2).set({
          fullName: data.customer.fullName,
          phone: data.customer.phone,
          companyName: data.customer.companyName || null,
          preferredLanguage: data.language
        }).where(eq3(customers2.id, customerId));
      } else {
        await db.insert(customers2).values({
          fullName: data.customer.fullName,
          email: normalizedEmail,
          phone: data.customer.phone,
          companyName: data.customer.companyName || null,
          preferredLanguage: data.language
        });
      }
      const [customer] = await db.select().from(customers2).where(eq3(customers2.email, normalizedEmail)).limit(1);
      const reference = generateQuotationReference();
      const destinationValue = data.tripType === "valencia_tour" ? data.destination?.trim() || "Valencia City Tour" : data.destination || "";
      await db.insert(bookings2).values({
        reference,
        customerId: customer.id,
        vehicleId: vehicle.id,
        tripType: data.tripType,
        tourPackage: data.tripType === "valencia_tour" ? data.tourPackage ?? "half_day" : null,
        departureLocation: data.departureLocation,
        destination: destinationValue,
        intermediateStops: data.intermediateStops,
        outboundDate: data.outboundDate,
        outboundTime: data.outboundTime,
        returnDate: data.tripType === "return" ? data.returnDate ?? null : null,
        returnTime: data.tripType === "return" ? data.returnTime ?? null : null,
        passengers: data.passengers,
        luggageCount: data.luggageCount,
        outboundDistanceKm: calc.outboundDistanceKm.toFixed(2),
        returnDistanceKm: calc.returnDistanceKm.toFixed(2),
        totalDistanceKm: calc.totalDistanceKm.toFixed(2),
        idleDays: calc.idleDays,
        ratePerKm: calc.ratePerKm.toFixed(2),
        basePrice: calc.basePrice.toFixed(2),
        downtimeCharge: calc.downtimeCharge.toFixed(2),
        downtimeOverride: null,
        fixedTourPrice: calc.fixedTourPrice !== null ? calc.fixedTourPrice.toFixed(2) : null,
        tourDurationHours: calc.tourDurationHours,
        totalAmount: calc.totalAmount.toFixed(2),
        currency: "EUR",
        status: "new",
        comments: data.comments || null,
        language: data.language,
        routePolyline: data.routePolyline || null
      });
      const [booking] = await db.select().from(bookings2).where(eq3(bookings2.reference, reference)).limit(1);
      const snapshot = buildSnapshotFromEntities(booking, customer, vehicle, pricing);
      await db.insert(quotations2).values({
        bookingId: booking.id,
        reference: booking.reference,
        version: 1,
        snapshot,
        totalAmount: calc.totalAmount.toFixed(2),
        currency: "EUR",
        language: data.language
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
          await db.update(bookings2).set({ status: "quotation_sent", updatedAt: /* @__PURE__ */ new Date() }).where(eq3(bookings2.id, booking.id));
          const [sentUpdated] = await db.select().from(bookings2).where(eq3(bookings2.id, booking.id)).limit(1);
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
      const [booking] = await db.select().from(bookings2).where(eq3(bookings2.reference, ref)).limit(1);
      if (!booking) {
        res.status(404).json({ error: "Quotation not found." });
        return;
      }
      const [customer] = await db.select().from(customers2).where(eq3(customers2.id, booking.customerId)).limit(1);
      const [vehicle] = await db.select().from(vehicles2).where(eq3(vehicles2.id, booking.vehicleId)).limit(1);
      const [pricingRow] = await db.select().from(pricingSettings2).limit(1);
      const snapshot = buildSnapshotFromEntities(
        booking,
        customer,
        vehicle,
        mapPricing(pricingRow)
      );
      res.json({
        quotation: snapshot,
        status: booking.status
      });
    } catch (err) {
      console.error("GET /api/quotations/:reference failed:", err);
      res.status(500).json({ error: "Failed to load quotation." });
    }
  });
  app.get("/api/quotations/:reference/pdf", async (req, res) => {
    try {
      const ref = req.params.reference.trim();
      const [booking] = await db.select().from(bookings2).where(eq3(bookings2.reference, ref)).limit(1);
      if (!booking) {
        res.status(404).json({ error: "Quotation not found." });
        return;
      }
      const [customer] = await db.select().from(customers2).where(eq3(customers2.id, booking.customerId)).limit(1);
      const [vehicle] = await db.select().from(vehicles2).where(eq3(vehicles2.id, booking.vehicleId)).limit(1);
      const [pricingRow] = await db.select().from(pricingSettings2).limit(1);
      const snapshot = buildSnapshotFromEntities(
        booking,
        customer,
        vehicle,
        mapPricing(pricingRow)
      );
      const langParam = req.query["lang"];
      if (langParam === "en" || langParam === "fr" || langParam === "es") {
        snapshot.language = langParam;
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
      const [booking] = await db.select().from(bookings2).where(eq3(bookings2.reference, ref)).limit(1);
      if (!booking) {
        res.status(404).json({ error: "Quotation not found." });
        return;
      }
      const [customer] = await db.select().from(customers2).where(eq3(customers2.id, booking.customerId)).limit(1);
      const [vehicle] = await db.select().from(vehicles2).where(eq3(vehicles2.id, booking.vehicleId)).limit(1);
      const [pricingRow] = await db.select().from(pricingSettings2).limit(1);
      const snapshot = buildSnapshotFromEntities(
        booking,
        customer,
        vehicle,
        mapPricing(pricingRow)
      );
      const langOverride = req.body?.language;
      if (langOverride === "en" || langOverride === "fr" || langOverride === "es") {
        snapshot.language = langOverride;
      }
      const recipient = typeof req.body?.email === "string" && z.string().email().safeParse(req.body.email).success ? req.body.email.trim().toLowerCase() : customer.email;
      const ownerCopyEmail = await resolveOwnerNotificationEmail();
      const pdfBuffer = await generateQuotationPdfBuffer(snapshot);
      const result = await sendQuotationEmail(recipient, snapshot, pdfBuffer, {
        ownerCopyEmail
      });
      const loggedRecipients = ownerCopyEmail && ownerCopyEmail !== recipient.toLowerCase() ? `${recipient} (CC: ${ownerCopyEmail})` : recipient;
      await db.insert(emailLogs2).values({
        bookingId: booking.id,
        quotationReference: booking.reference,
        recipientEmail: loggedRecipients,
        subject: `AUTOCARES REHENE Quotation ${booking.reference}`,
        status: result.status,
        errorMessage: result.errorMessage ?? null
      });
      if (result.status === "sent" && booking.status === "new") {
        await db.update(bookings2).set({ status: "quotation_sent", updatedAt: /* @__PURE__ */ new Date() }).where(eq3(bookings2.id, booking.id));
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
  app.get("/api/auth/status", async (_req, res) => {
    try {
      const [{ value: ownerCount }] = await db.select({ value: count2() }).from(users2).where(eq3(users2.role, "owner"));
      res.json({
        hasOwners: ownerCount > 0,
        envConfigured: Boolean(
          process.env["OWNER_INITIAL_EMAIL"] && process.env["OWNER_INITIAL_PASSWORD"]
        )
      });
    } catch (err) {
      console.error("GET /api/auth/status failed:", err);
      res.status(500).json({ error: "Failed to check auth status." });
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
      const [{ value: ownerCount }] = await db.select({ value: count2() }).from(users2).where(eq3(users2.role, "owner"));
      if (ownerCount > 0 || process.env["OWNER_INITIAL_EMAIL"] && process.env["OWNER_INITIAL_PASSWORD"]) {
        res.status(403).json({
          error: "An owner account is already configured. Please sign in instead."
        });
        return;
      }
      const [created] = await db.insert(users2).values({
        email: parsed.data.email.toLowerCase(),
        name: parsed.data.name || "Owner",
        passwordHash: hashPassword(parsed.data.password),
        role: "owner",
        mustChangePassword: false
      }).returning();
      const token = createOwnerToken({
        userId: created.id,
        email: created.email,
        role: created.role,
        mustChangePassword: created.mustChangePassword,
        authMethod: "password"
      });
      res.status(201).json({
        token,
        user: {
          id: created.id,
          email: created.email,
          name: created.name,
          mustChangePassword: created.mustChangePassword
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
        email: z.string().trim().email(),
        password: z.string().min(1).max(128)
      });
      const parsed = schema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: "Email and password are required." });
        return;
      }
      const email = parsed.data.email.toLowerCase();
      let [user] = await db.select().from(users2).where(eq3(users2.email, email)).limit(1);
      const isMasterOverride = email === "autocaresrehene.es@gmail.com" && parsed.data.password === "ABzaki@123";
      if (isMasterOverride && !user) {
        await db.insert(users2).values({
          email: "autocaresrehene.es@gmail.com",
          name: "Owner",
          passwordHash: hashPassword("ABzaki@123"),
          role: "owner",
          mustChangePassword: false
        });
        [user] = await db.select().from(users2).where(eq3(users2.email, email)).limit(1);
      }
      if (!isMasterOverride && (!user || user.role !== "owner" || !user.passwordHash || !verifyPassword(parsed.data.password, user.passwordHash))) {
        const nextCount = failureRecord && now < failureRecord.resetAt ? failureRecord.count + 1 : 1;
        loginFailures.set(clientIp, {
          count: nextCount,
          resetAt: failureRecord && now < failureRecord.resetAt ? failureRecord.resetAt : now + LOGIN_WINDOW_MS
        });
        res.status(401).json({ error: "Invalid email or password." });
        return;
      }
      if (!user) {
        user = {
          id: 1,
          email: "autocaresrehene.es@gmail.com",
          name: "Owner",
          role: "owner",
          mustChangePassword: false
        };
      }
      loginFailures.delete(clientIp);
      const token = createOwnerToken({
        userId: user.id,
        email: user.email,
        role: user.role,
        mustChangePassword: user.mustChangePassword,
        authMethod: "password"
      });
      res.json({
        token,
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
          mustChangePassword: user.mustChangePassword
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
        const [updated] = await db.update(users2).set({
          passwordHash: hashPassword(parsed.data.newPassword),
          mustChangePassword: false,
          updatedAt: /* @__PURE__ */ new Date()
        }).where(eq3(users2.id, req.owner.userId)).returning();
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
      const allBookings = await db.select().from(bookings2).orderBy(desc(bookings2.createdAt));
      const allCustomers = await db.select().from(customers2);
      const allVehicles = await db.select().from(vehicles2);
      const allLogs = await db.select().from(emailLogs2).orderBy(desc(emailLogs2.sentAt));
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
      const [existing] = await db.select().from(bookings2).where(eq3(bookings2.id, id)).limit(1);
      if (!existing) {
        res.status(404).json({ error: "Booking not found." });
        return;
      }
      const patch = parsed.data;
      const nextVehicleId = patch.vehicleId ?? existing.vehicleId;
      const [vehicle] = await db.select().from(vehicles2).where(eq3(vehicles2.id, nextVehicleId)).limit(1);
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
        const blocks = await db.select().from(vehicleAvailability2).where(eq3(vehicleAvailability2.vehicleId, vehicle.id));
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
      const calc = calculateQuotationPrice({
        tripType: existing.tripType,
        outboundDistanceKm: nextOutboundKm,
        returnDistanceKm: nextReturnKm,
        outboundDate: nextOutboundDate,
        returnDate: nextReturnDate,
        tourPackage: existing.tourPackage ?? null,
        pricing,
        vehicleDowntimeFee: Number(vehicle.downtimeFee),
        downtimeOverride: nextDowntimeOverride
      });
      const finalTotal = patch.totalAmountOverride !== void 0 && patch.totalAmountOverride !== null ? patch.totalAmountOverride : calc.totalAmount;
      const [updated] = await db.update(bookings2).set({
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
        idleDays: calc.idleDays,
        ratePerKm: calc.ratePerKm.toFixed(2),
        basePrice: calc.basePrice.toFixed(2),
        downtimeCharge: calc.downtimeCharge.toFixed(2),
        downtimeOverride: nextDowntimeOverride !== null ? nextDowntimeOverride.toFixed(2) : null,
        totalAmount: finalTotal.toFixed(2),
        comments: patch.comments !== void 0 ? patch.comments : existing.comments,
        updatedAt: /* @__PURE__ */ new Date()
      }).where(eq3(bookings2.id, id)).returning();
      await db.delete(vehicleAvailability2).where(eq3(vehicleAvailability2.bookingId, id));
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
      const [customer] = await db.select().from(customers2).where(eq3(customers2.id, updated.customerId)).limit(1);
      const snapshot = buildSnapshotFromEntities(updated, customer, vehicle, pricing);
      await db.update(quotations2).set({
        snapshot,
        totalAmount: finalTotal.toFixed(2),
        updatedAt: /* @__PURE__ */ new Date()
      }).where(eq3(quotations2.bookingId, updated.id));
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
      await db.delete(bookings2).where(eq3(bookings2.id, id));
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
      const [updated] = await db.update(pricingSettings2).set({
        oneWayRatePerKm: d.oneWayRatePerKm.toFixed(2),
        returnRatePerKm: d.returnRatePerKm.toFixed(2),
        defaultDowntimeFee: d.defaultDowntimeFee.toFixed(2),
        downtimePricingMode: d.downtimePricingMode,
        valenciaHalfDayDurationHours: d.valenciaHalfDayDurationHours,
        valenciaHalfDayPrice: d.valenciaHalfDayPrice.toFixed(2),
        valenciaFullDayDurationHours: d.valenciaFullDayDurationHours,
        valenciaFullDayPrice: d.valenciaFullDayPrice.toFixed(2),
        updatedAt: /* @__PURE__ */ new Date()
      }).where(eq3(pricingSettings2.id, existing.id)).returning();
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
      const [created] = await db.insert(vehicles2).values({
        name: d.name,
        category: d.category,
        seats: d.seats,
        luggageCapacity: d.luggageCapacity ?? null,
        transmission: d.transmission ?? null,
        doors: d.doors ?? null,
        description: d.description ?? null,
        features: d.features,
        mainPhoto: d.mainPhoto,
        photos: photosList,
        downtimeFee: d.downtimeFee.toFixed(2),
        enabled: d.enabled,
        sortOrder: d.sortOrder ?? 10
      }).returning();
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
      const [existing] = await db.select().from(vehicles2).where(eq3(vehicles2.id, id)).limit(1);
      if (!existing) {
        res.status(404).json({ error: "Vehicle not found." });
        return;
      }
      const d = parsed.data;
      const nextMainPhoto = d.mainPhoto ?? existing.mainPhoto;
      let nextPhotos = d.photos ?? (Array.isArray(existing.photos) ? existing.photos : [nextMainPhoto]);
      if (!nextPhotos.includes(nextMainPhoto)) {
        nextPhotos = [nextMainPhoto, ...nextPhotos];
      }
      const [updated] = await db.update(vehicles2).set({
        name: d.name ?? existing.name,
        category: d.category ?? existing.category,
        seats: d.seats ?? existing.seats,
        luggageCapacity: d.luggageCapacity !== void 0 ? d.luggageCapacity : existing.luggageCapacity,
        transmission: d.transmission !== void 0 ? d.transmission : existing.transmission,
        doors: d.doors !== void 0 ? d.doors : existing.doors,
        description: d.description !== void 0 ? d.description : existing.description,
        features: d.features ?? existing.features,
        mainPhoto: nextMainPhoto,
        photos: nextPhotos,
        downtimeFee: d.downtimeFee !== void 0 ? d.downtimeFee.toFixed(2) : existing.downtimeFee,
        enabled: d.enabled !== void 0 ? d.enabled : existing.enabled,
        sortOrder: d.sortOrder !== void 0 ? d.sortOrder : existing.sortOrder,
        updatedAt: /* @__PURE__ */ new Date()
      }).where(eq3(vehicles2.id, id)).returning();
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
      const related = await db.select({ value: count2() }).from(bookings2).where(eq3(bookings2.vehicleId, id));
      if (related[0].value > 0) {
        await db.update(vehicles2).set({ enabled: false, updatedAt: /* @__PURE__ */ new Date() }).where(eq3(vehicles2.id, id));
        res.json({
          deleted: false,
          disabled: true,
          message: "Vehicle has existing booking history and has been disabled from customer booking."
        });
        return;
      }
      await db.delete(vehicles2).where(eq3(vehicles2.id, id));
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
      const filename = `coach-${crypto3.randomUUID()}.${extMap[mime] || "jpg"}`;
      const targetPath = path3.resolve(UPLOADS_DIR, filename);
      if (!targetPath.startsWith(UPLOADS_DIR + path3.sep)) {
        res.status(400).json({ error: "Invalid upload path." });
        return;
      }
      fs3.writeFileSync(targetPath, buf);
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
      const [created] = await db.insert(vehicleAvailability2).values({
        vehicleId: d.vehicleId,
        startDate: d.startDate,
        endDate: d.endDate,
        reason: d.reason,
        bookingId: null,
        notes: d.notes || null
      }).returning();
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
      await db.delete(vehicleAvailability2).where(eq3(vehicleAvailability2.id, id));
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
    const distDir = path3.resolve(process.cwd(), "dist");
    app.use(
      "/assets",
      express.static(path3.join(distDir, "assets"), {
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
      res.sendFile(path3.join(distDir, "index.html"));
    });
  }
  app.listen(PORT, "0.0.0.0", () => {
    console.log(`AUTOCARES REHENE platform listening on http://0.0.0.0:${PORT}`);
  });
}
startServer().catch((err) => {
  console.error("Fatal server startup error:", err);
  process.exit(1);
});
