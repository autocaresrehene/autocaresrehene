import mysql, { type Pool, type RowDataPacket } from 'mysql2/promise';
import { drizzle, type MySql2Database } from 'drizzle-orm/mysql2';
import * as mysqlSchema from './mysql-schema.ts';

export type AppDatabase = MySql2Database<typeof mysqlSchema>;

let poolInstance: Pool | null = null;
let dbInstance: AppDatabase | null = null;
let schemaReadyPromise: Promise<void> | null = null;

function requireMysqlConfig() {
  const rawHost = (
    process.env['SQL_HOST'] ||
    process.env['DB_HOST'] ||
    process.env['MYSQL_HOST'] ||
    ''
  ).trim();
  const user = (
    process.env['SQL_USER'] ||
    process.env['DB_USER'] ||
    process.env['MYSQL_USER'] ||
    ''
  ).trim();
  const password =
    process.env['SQL_PASSWORD'] ??
    process.env['DB_PASSWORD'] ??
    process.env['MYSQL_PASSWORD'] ??
    '';
  const database = (
    process.env['SQL_DB_NAME'] ||
    process.env['DB_NAME'] ||
    process.env['MYSQL_DATABASE'] ||
    ''
  ).trim();
  let port = Number(
    process.env['SQL_PORT'] ||
      process.env['DB_PORT'] ||
      process.env['MYSQL_PORT'] ||
      3306
  );

  let host = rawHost.replace(/^mysql:\/\//i, '').replace(/\/.*$/, '');
  const portMatch = host.match(/^([^:]+):(\d+)$/);
  if (portMatch) {
    host = portMatch[1];
    port = Number(portMatch[2]);
  }
  if (!Number.isFinite(port) || port <= 0) port = 3306;

  const missing: string[] = [];
  if (!host) missing.push('SQL_HOST');
  if (!user) missing.push('SQL_USER');
  if (!database) missing.push('SQL_DB_NAME');

  if (missing.length > 0) {
    const err = new Error(
      `MySQL database configuration is missing: ${missing.join(', ')}`
    ) as Error & { code?: string; missingEnv?: string[] };
    err.code = 'MISSING_ENV';
    err.missingEnv = missing;
    throw err;
  }

  return { host, user, password, database, port };
}

export function getPool(): Pool {
  if (poolInstance) return poolInstance;
  const cfg = requireMysqlConfig();
  poolInstance = mysql.createPool({
    host: cfg.host,
    user: cfg.user,
    password: cfg.password,
    database: cfg.database,
    port: cfg.port,
    waitForConnections: true,
    connectionLimit: Number(process.env['SQL_POOL_LIMIT'] || 10),
    queueLimit: 0,
    connectTimeout: 10_000,
    enableKeepAlive: true,
    keepAliveInitialDelay: 10_000,
    charset: 'utf8mb4',
    timezone: 'Z',
  });
  return poolInstance;
}

export function getDb(): AppDatabase {
  if (dbInstance) return dbInstance;
  dbInstance = drizzle(getPool(), { schema: mysqlSchema, mode: 'default' });
  return dbInstance;
}

/**
 * Lazily initialized Proxy so modules can import `db` without failing at import
 * time when environment variables are loaded later (e.g., unit tests or build steps).
 * Every database call executes directly against real MySQL via Drizzle ORM —
 * there is NO silent fallback to a local JSON file.
 */
export const db: AppDatabase = new Proxy({} as AppDatabase, {
  get(_target, prop, receiver) {
    const realDb = getDb();
    const value = Reflect.get(realDb as object, prop, receiver);
    return typeof value === 'function' ? value.bind(realDb) : value;
  },
});

async function ensureColumnExists(
  pool: Pool,
  tableName: string,
  columnName: string,
  columnDefinitionSql: string
): Promise<void> {
  const [rows] = await pool.query<RowDataPacket[]>(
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

async function ensureIndexExists(
  pool: Pool,
  tableName: string,
  indexName: string,
  indexColumnsSql: string
): Promise<void> {
  const [rows] = await pool.query<RowDataPacket[]>(
    `SELECT 1 FROM INFORMATION_SCHEMA.STATISTICS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND INDEX_NAME = ? LIMIT 1`,
    [tableName, indexName]
  );
  if (rows.length === 0) {
    await pool.query(
      `CREATE INDEX \`${indexName}\` ON \`${tableName}\` (${indexColumnsSql})`
    );
  }
}

/**
 * Ensures all MySQL tables, columns (including wheelchair_count & extra_suitcase_count
 * for databases created from older schemas), and indexes exist.
 * Idempotent and safe to run on every server start.
 */
export function ensureMysqlSchemaReady(): Promise<void> {
  if (!schemaReadyPromise) {
    schemaReadyPromise = (async () => {
      const pool = getPool();

      // Verify live connection immediately
      await pool.query('SELECT 1');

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

      // Forward-migrate older Hostinger MySQL databases missing newer columns
      await ensureColumnExists(pool, 'bookings', 'wheelchair_count', 'INT NOT NULL DEFAULT 0');
      await ensureColumnExists(pool, 'bookings', 'extra_suitcase_count', 'INT NOT NULL DEFAULT 0');
      await ensureColumnExists(pool, 'users', 'uid', 'VARCHAR(255) DEFAULT NULL');
      await ensureColumnExists(pool, 'users', 'must_change_password', 'BOOLEAN NOT NULL DEFAULT FALSE');

      // Per-bus customizable pricing columns on `vehicles`
      await ensureColumnExists(pool, 'vehicles', 'pricing_mode', "VARCHAR(20) NOT NULL DEFAULT 'per_km'");
      await ensureColumnExists(pool, 'vehicles', 'one_way_rate_per_km', 'DECIMAL(10, 4) DEFAULT NULL');
      await ensureColumnExists(pool, 'vehicles', 'return_rate_per_km', 'DECIMAL(10, 4) DEFAULT NULL');
      await ensureColumnExists(pool, 'vehicles', 'hourly_rate', 'DECIMAL(10, 2) DEFAULT NULL');
      await ensureColumnExists(pool, 'vehicles', 'mixed_hourly_rate', 'DECIMAL(10, 2) DEFAULT NULL');
      await ensureColumnExists(pool, 'vehicles', 'mixed_km_rate', 'DECIMAL(10, 4) DEFAULT NULL');
      await ensureColumnExists(pool, 'vehicles', 'downtime_pricing_mode', 'VARCHAR(20) DEFAULT NULL');
      await ensureColumnExists(pool, 'vehicles', 'wheelchair_surcharge_percent', 'DECIMAL(5, 2) NOT NULL DEFAULT 30.00');
      await ensureColumnExists(pool, 'vehicles', 'wheelchair_surcharge_base', "VARCHAR(20) NOT NULL DEFAULT 'base_only'");
      await ensureColumnExists(pool, 'vehicles', 'extra_suitcase_fee', 'DECIMAL(10, 2) NOT NULL DEFAULT 5.00');
      await ensureColumnExists(pool, 'vehicles', 'margin_percent', 'DECIMAL(5, 2) NOT NULL DEFAULT 0.00');
      await ensureColumnExists(pool, 'vehicles', 'vat_percent', 'DECIMAL(5, 2) NOT NULL DEFAULT 0.00');
      await ensureColumnExists(pool, 'vehicles', 'tolls_and_parking', 'DECIMAL(10, 2) NOT NULL DEFAULT 0.00');
      await ensureColumnExists(pool, 'vehicles', 'observatorio_tier', 'VARCHAR(40) DEFAULT NULL');
      await ensureColumnExists(pool, 'vehicles', 'observatorio_scenario', 'VARCHAR(40) DEFAULT NULL');

      // Per-booking persisted breakdown columns on `bookings`
      await ensureColumnExists(pool, 'bookings', 'duration_hours', 'DECIMAL(10, 2) NOT NULL DEFAULT 0.00');
      await ensureColumnExists(pool, 'bookings', 'pricing_mode', "VARCHAR(20) NOT NULL DEFAULT 'per_km'");
      await ensureColumnExists(pool, 'bookings', 'hourly_rate', 'DECIMAL(10, 2) NOT NULL DEFAULT 0.00');
      await ensureColumnExists(pool, 'bookings', 'mixed_km_rate', 'DECIMAL(10, 4) NOT NULL DEFAULT 0.0000');
      await ensureColumnExists(pool, 'bookings', 'wheelchair_surcharge_percent', 'DECIMAL(5, 2) NOT NULL DEFAULT 30.00');
      await ensureColumnExists(pool, 'bookings', 'wheelchair_surcharge', 'DECIMAL(10, 2) NOT NULL DEFAULT 0.00');
      await ensureColumnExists(pool, 'bookings', 'extra_suitcase_fee', 'DECIMAL(10, 2) NOT NULL DEFAULT 5.00');
      await ensureColumnExists(pool, 'bookings', 'extra_suitcase_charge', 'DECIMAL(10, 2) NOT NULL DEFAULT 0.00');
      await ensureColumnExists(pool, 'bookings', 'tolls_and_parking', 'DECIMAL(10, 2) NOT NULL DEFAULT 0.00');
      await ensureColumnExists(pool, 'bookings', 'margin_percent', 'DECIMAL(5, 2) NOT NULL DEFAULT 0.00');
      await ensureColumnExists(pool, 'bookings', 'margin_amount', 'DECIMAL(10, 2) NOT NULL DEFAULT 0.00');
      await ensureColumnExists(pool, 'bookings', 'subtotal_ex_vat', 'DECIMAL(10, 2) NOT NULL DEFAULT 0.00');
      await ensureColumnExists(pool, 'bookings', 'vat_percent', 'DECIMAL(5, 2) NOT NULL DEFAULT 0.00');
      await ensureColumnExists(pool, 'bookings', 'vat_amount', 'DECIMAL(10, 2) NOT NULL DEFAULT 0.00');

      // Parking / Depot deadhead configuration on `pricing_settings`
      await ensureColumnExists(pool, 'pricing_settings', 'depot_enabled', 'BOOLEAN NOT NULL DEFAULT TRUE');
      await ensureColumnExists(pool, 'pricing_settings', 'depot_address', "VARCHAR(500) NOT NULL DEFAULT 'Parking - Valencia'");
      await ensureColumnExists(pool, 'pricing_settings', 'depot_lat', 'DECIMAL(10, 7) DEFAULT 39.4408610');
      await ensureColumnExists(pool, 'pricing_settings', 'depot_lng', 'DECIMAL(10, 7) DEFAULT -0.4245050');
      await ensureColumnExists(pool, 'pricing_settings', 'one_way_deadhead_outbound', 'BOOLEAN NOT NULL DEFAULT TRUE');
      await ensureColumnExists(pool, 'pricing_settings', 'one_way_deadhead_return', 'BOOLEAN NOT NULL DEFAULT FALSE');
      await ensureColumnExists(pool, 'pricing_settings', 'return_deadhead_outbound', 'BOOLEAN NOT NULL DEFAULT TRUE');
      await ensureColumnExists(pool, 'pricing_settings', 'return_deadhead_return', 'BOOLEAN NOT NULL DEFAULT FALSE');

      // Persisted deadhead positioning breakdown on `bookings`
      await ensureColumnExists(pool, 'bookings', 'depot_address', 'VARCHAR(500) DEFAULT NULL');
      await ensureColumnExists(pool, 'bookings', 'deadhead_outbound_km', 'DECIMAL(10, 2) NOT NULL DEFAULT 0.00');
      await ensureColumnExists(pool, 'bookings', 'deadhead_return_km', 'DECIMAL(10, 2) NOT NULL DEFAULT 0.00');
      await ensureColumnExists(pool, 'bookings', 'deadhead_km', 'DECIMAL(10, 2) NOT NULL DEFAULT 0.00');
      await ensureColumnExists(pool, 'bookings', 'deadhead_duration_hours', 'DECIMAL(10, 2) NOT NULL DEFAULT 0.00');
      await ensureColumnExists(pool, 'bookings', 'deadhead_charge', 'DECIMAL(10, 2) NOT NULL DEFAULT 0.00');
      await ensureColumnExists(pool, 'bookings', 'payment_status', "VARCHAR(30) NOT NULL DEFAULT 'unpaid'");

      // Helpful query indexes for dashboard & availability checks
      await ensureIndexExists(pool, 'bookings', 'idx_bookings_customer_id', '`customer_id`');
      await ensureIndexExists(pool, 'bookings', 'idx_bookings_vehicle_id', '`vehicle_id`');
      await ensureIndexExists(pool, 'bookings', 'idx_bookings_status_created', '`status`, `created_at`');
      await ensureIndexExists(pool, 'vehicle_availability', 'idx_availability_vehicle_dates', '`vehicle_id`, `start_date`, `end_date`');
      await ensureIndexExists(pool, 'email_logs', 'idx_email_logs_booking_id', '`booking_id`');
    })().catch((err) => {
      schemaReadyPromise = null;
      throw err;
    });
  }
  return schemaReadyPromise;
}

export async function closeDatabasePool(): Promise<void> {
  if (poolInstance) {
    const p = poolInstance;
    poolInstance = null;
    dbInstance = null;
    schemaReadyPromise = null;
    await p.end();
  }
}

export function parseJsonStringArray(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value.filter((item): item is string => typeof item === 'string');
  }
  if (typeof value === 'string' && value.trim()) {
    try {
      const parsed = JSON.parse(value);
      if (Array.isArray(parsed)) {
        return parsed.filter((item): item is string => typeof item === 'string');
      }
    } catch {
      return [];
    }
  }
  return [];
}

export function parseJsonObject(value: unknown): Record<string, unknown> | null {
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    return value as Record<string, unknown>;
  }
  if (typeof value === 'string' && value.trim()) {
    try {
      const parsed = JSON.parse(value);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        return parsed as Record<string, unknown>;
      }
    } catch {
      return null;
    }
  }
  return null;
}

export interface MysqlHealthStatus {
  ok: boolean;
  code?: string;
  missingEnv?: string[];
}

export async function checkMysqlHealth(): Promise<MysqlHealthStatus> {
  try {
    const pool = getPool();
    await pool.query('SELECT 1');
    return { ok: true };
  } catch (err) {
    const e = err as { code?: string; missingEnv?: string[]; message?: string };
    console.error('[health] MySQL check failed:', e?.code || 'UNKNOWN', e?.message || err);
    return {
      ok: false,
      code: e?.code || 'UNKNOWN_DB_ERROR',
      ...(Array.isArray(e?.missingEnv) && e.missingEnv.length > 0
        ? { missingEnv: e.missingEnv }
        : {}),
    };
  }
}

export function isMysqlHealthy(): Promise<boolean> {
  return checkMysqlHealth().then((r) => r.ok);
}

export const users = mysqlSchema.users;
export const customers = mysqlSchema.customers;
export const vehicles = mysqlSchema.vehicles;
export const pricingSettings = mysqlSchema.pricingSettings;
export const bookings = mysqlSchema.bookings;
export const quotations = mysqlSchema.quotations;
export const vehicleAvailability = mysqlSchema.vehicleAvailability;
export const emailLogs = mysqlSchema.emailLogs;
export const payments = mysqlSchema.payments;
export const paymentRefunds = mysqlSchema.paymentRefunds;
export const stripeWebhookEvents = mysqlSchema.stripeWebhookEvents;
