import { drizzle as drizzlePg } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import Database from 'better-sqlite3';
import { drizzle as drizzleSqlite } from 'drizzle-orm/better-sqlite3';
import * as pgSchema from './schema.ts';
import * as sqliteSchema from './sqlite-schema.ts';
import fs from 'node:fs';
import path from 'node:path';

let dbInstance: any = null;
let activeSchema: any = pgSchema;

export function getDatabase() {
  if (dbInstance) return { db: dbInstance, schema: activeSchema };

  const sqlHost = process.env['SQL_HOST']?.trim();
  if (sqlHost) {
    try {
      const pool = new Pool({
        host: sqlHost,
        user: process.env['SQL_USER'],
        password: process.env['SQL_PASSWORD'],
        database: process.env['SQL_DB_NAME'],
        max: 10,
        connectionTimeoutMillis: 5000,
      });
      dbInstance = drizzlePg(pool, { schema: pgSchema });
      activeSchema = pgSchema;
      console.log('Connected to PostgreSQL database.');
      return { db: dbInstance, schema: activeSchema };
    } catch (err) {
      console.warn('PostgreSQL connection failed, falling back to local SQLite database:', err);
    }
  }

  // Fallback to SQLite (better-sqlite3)
  try {
    const dataDir = path.resolve(process.cwd(), 'data');
    if (!fs.existsSync(dataDir)) {
      fs.mkdirSync(dataDir, { recursive: true });
    }
    const sqlitePath = path.resolve(dataDir, 'app.db');
    const sqlite = new Database(sqlitePath);
    sqlite.pragma('journal_mode = WAL');

    // Create tables if they don't exist
    sqlite.exec(`
      CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        uid TEXT,
        email TEXT NOT NULL UNIQUE,
        name TEXT,
        password_hash TEXT,
        role TEXT NOT NULL DEFAULT 'owner',
        must_change_password INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS customers (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        full_name TEXT NOT NULL,
        email TEXT NOT NULL UNIQUE,
        phone TEXT NOT NULL,
        company_name TEXT,
        preferred_language TEXT NOT NULL DEFAULT 'en',
        created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS vehicles (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        category TEXT NOT NULL,
        seats INTEGER NOT NULL,
        luggage_capacity INTEGER,
        transmission TEXT,
        doors INTEGER,
        description TEXT,
        features TEXT NOT NULL DEFAULT '[]',
        main_photo TEXT NOT NULL,
        photos TEXT NOT NULL DEFAULT '[]',
        downtime_fee TEXT NOT NULL DEFAULT '400.00',
        enabled INTEGER NOT NULL DEFAULT 1,
        sort_order INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS pricing_settings (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        one_way_rate_per_km TEXT NOT NULL DEFAULT '3.00',
        return_rate_per_km TEXT NOT NULL DEFAULT '1.50',
        default_downtime_fee TEXT NOT NULL DEFAULT '400.00',
        downtime_pricing_mode TEXT NOT NULL DEFAULT 'fixed',
        valencia_half_day_duration_hours INTEGER NOT NULL DEFAULT 5,
        valencia_half_day_price TEXT NOT NULL DEFAULT '500.00',
        valencia_full_day_duration_hours INTEGER NOT NULL DEFAULT 10,
        valencia_full_day_price TEXT NOT NULL DEFAULT '1000.00',
        updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS bookings (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        reference TEXT NOT NULL UNIQUE,
        customer_id INTEGER NOT NULL,
        vehicle_id INTEGER NOT NULL,
        trip_type TEXT NOT NULL,
        tour_package TEXT,
        departure_location TEXT NOT NULL,
        destination TEXT NOT NULL,
        intermediate_stops TEXT NOT NULL DEFAULT '[]',
        outbound_date TEXT NOT NULL,
        outbound_time TEXT NOT NULL,
        return_date TEXT,
        return_time TEXT,
        passengers INTEGER NOT NULL,
        luggage_count INTEGER NOT NULL DEFAULT 0,
        outbound_distance_km TEXT NOT NULL DEFAULT '0.00',
        return_distance_km TEXT NOT NULL DEFAULT '0.00',
        total_distance_km TEXT NOT NULL DEFAULT '0.00',
        idle_days INTEGER NOT NULL DEFAULT 0,
        rate_per_km TEXT NOT NULL DEFAULT '0.00',
        base_price TEXT NOT NULL DEFAULT '0.00',
        downtime_charge TEXT NOT NULL DEFAULT '0.00',
        downtime_override TEXT,
        fixed_tour_price TEXT,
        tour_duration_hours INTEGER,
        total_amount TEXT NOT NULL DEFAULT '0.00',
        currency TEXT NOT NULL DEFAULT 'EUR',
        status TEXT NOT NULL DEFAULT 'new',
        comments TEXT,
        language TEXT NOT NULL DEFAULT 'en',
        route_polyline TEXT,
        created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS quotations (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        booking_id INTEGER NOT NULL,
        reference TEXT NOT NULL UNIQUE,
        version INTEGER NOT NULL DEFAULT 1,
        snapshot TEXT NOT NULL,
        total_amount TEXT NOT NULL,
        currency TEXT NOT NULL DEFAULT 'EUR',
        language TEXT NOT NULL DEFAULT 'en',
        created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS vehicle_availability (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        vehicle_id INTEGER NOT NULL,
        start_date TEXT NOT NULL,
        end_date TEXT NOT NULL,
        reason TEXT NOT NULL DEFAULT 'manual_block',
        booking_id INTEGER,
        notes TEXT,
        created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS email_logs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        booking_id INTEGER NOT NULL,
        quotation_reference TEXT NOT NULL,
        recipient_email TEXT NOT NULL,
        subject TEXT NOT NULL,
        status TEXT NOT NULL,
        error_message TEXT,
        sent_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
      );
    `);

    dbInstance = drizzleSqlite(sqlite, { schema: sqliteSchema });
    activeSchema = sqliteSchema;
    console.log('Using local SQLite database fallback at:', sqlitePath);
    return { db: dbInstance, schema: activeSchema };
  } catch (sqliteErr) {
    console.error('Failed to initialize SQLite fallback:', sqliteErr);
    throw sqliteErr;
  }
}

const holder = getDatabase();
export const db = holder.db;
export const {
  users,
  customers,
  vehicles,
  pricingSettings,
  bookings,
  quotations,
  vehicleAvailability,
  emailLogs,
} = holder.schema;
