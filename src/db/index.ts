import fs from 'node:fs';
import path from 'node:path';
import * as pgSchema from './schema.ts';
import mysql from 'mysql2/promise';

let dbInstance: any = null;
let activeSchema: any = pgSchema;

const fallbackUsers = { name: 'users' };
const fallbackCustomers = { name: 'customers' };
const fallbackVehicles = { name: 'vehicles' };
const fallbackPricingSettings = { name: 'pricing_settings' };
const fallbackBookings = { name: 'bookings' };
const fallbackQuotations = { name: 'quotations' };
const fallbackVehicleAvailability = { name: 'vehicle_availability' };
const fallbackEmailLogs = { name: 'email_logs' };

class JsonQueryBuilder {
  private tableName: string;
  private operation: 'select' | 'insert' | 'update' | 'delete';
  private selectFields: any = null;
  private insertData: any = null;
  private updateData: any = null;
  private conflictOpts: any = null;
  private whereFn: ((row: any) => boolean) | null = null;
  private limitVal: number | null = null;

  constructor(tableName: string, operation: 'select' | 'insert' | 'update' | 'delete') {
    this.tableName = tableName;
    this.operation = operation;
  }

  from(tableObj: any) {
    this.tableName = tableObj?.name || this.tableName;
    return this;
  }

  values(data: any) {
    this.insertData = data;
    return this;
  }

  set(data: any) {
    this.updateData = data;
    return this;
  }

  onConflictDoUpdate(opts: { target: any; set: any }) {
    this.conflictOpts = opts;
    return this;
  }

  returning() {
    return this;
  }

  where(fnOrCondition: any) {
    this.whereFn = fnOrCondition;
    return this;
  }

  limit(n: number) {
    this.limitVal = n;
    return this;
  }

  orderBy(_expr: any) {
    return this;
  }

  then(resolve: (val: any) => void, reject: (err: any) => void) {
    try {
      const res = jsonDbStore.execute(this);
      resolve(res);
    } catch (err) {
      console.error('JsonQueryBuilder execution error:', err);
      resolve(this.operation === 'select' ? [] : this.operation === 'insert' ? [this.insertData] : 0);
    }
  }
}

class JsonDbStore {
  private filePath: string;
  private data: Record<string, any[]> = {};

  constructor() {
    const dataDir = path.resolve(process.cwd(), 'data');
    if (!fs.existsSync(dataDir)) {
      try {
        fs.mkdirSync(dataDir, { recursive: true });
      } catch {}
    }
    this.filePath = path.resolve(dataDir, 'app.json');
    this.load();
  }

  private load() {
    try {
      if (fs.existsSync(this.filePath)) {
        const raw = fs.readFileSync(this.filePath, 'utf8');
        this.data = JSON.parse(raw);
      }
    } catch {
      this.data = {};
    }
    const tables = ['users', 'customers', 'vehicles', 'pricing_settings', 'bookings', 'quotations', 'vehicle_availability', 'email_logs'];
    for (const t of tables) {
      if (!Array.isArray(this.data[t])) {
        this.data[t] = [];
      }
    }
  }

  private save() {
    try {
      fs.writeFileSync(this.filePath, JSON.stringify(this.data, null, 2), 'utf8');
    } catch (err) {
      console.error('Failed to save JSON DB:', err);
    }
  }

  select(fields?: any) {
    return {
      from: (tableObj: any) => {
        const name = tableObj?.name || 'unknown';
        const qb = new JsonQueryBuilder(name, 'select');
        qb['selectFields'] = fields;
        return qb;
      },
    };
  }

  insert(tableObj: any) {
    const name = tableObj?.name || 'unknown';
    return new JsonQueryBuilder(name, 'insert');
  }

  update(tableObj: any) {
    const name = tableObj?.name || 'unknown';
    return new JsonQueryBuilder(name, 'update');
  }

  delete(tableObj: any) {
    const name = tableObj?.name || 'unknown';
    return new JsonQueryBuilder(name, 'delete');
  }

  private evaluateWhere(row: any, condition: any): boolean {
    if (!condition) return true;
    if (typeof condition === 'function') {
      return condition(row);
    }
    if (Array.isArray(condition)) {
      return condition.every((c) => this.evaluateWhere(row, c));
    }
    if (condition && typeof condition === 'object' && Array.isArray(condition.queryChunks)) {
      let colName: string | null = null;
      let paramVal: any = undefined;
      for (const chunk of condition.queryChunks) {
        if (chunk && typeof chunk === 'object') {
          if ('name' in chunk && typeof chunk.name === 'string') {
            colName = chunk.name;
          }
          if ('value' in chunk) {
            paramVal = chunk.value;
          }
        }
      }
      if (colName !== null) {
        const camel = colName.replace(/_([a-z])/g, (_, g) => g.toUpperCase());
        const snake = colName.replace(/[A-Z]/g, (letter) => `_${letter.toLowerCase()}`);
        const rowVal = row[colName] ?? row[camel] ?? row[snake];
        return rowVal === paramVal || String(rowVal) === String(paramVal);
      }
    }
    return true;
  }

  execute(qb: JsonQueryBuilder): any {
    this.load();
    const table = this.data[qb['tableName']] || [];

    if (qb['operation'] === 'select') {
      let rows = [...table];
      if (qb['whereFn']) {
        rows = rows.filter((r) => this.evaluateWhere(r, qb['whereFn']));
      }
      if (qb['selectFields'] && typeof qb['selectFields'] === 'object') {
        if ('value' in qb['selectFields']) {
          return [{ value: rows.length }];
        }
      }
      if (qb['limitVal'] !== null) {
        rows = rows.slice(0, qb['limitVal']);
      }
      return rows;
    }

    if (qb['operation'] === 'insert') {
      const items = Array.isArray(qb['insertData']) ? qb['insertData'] : [qb['insertData']];
      const inserted = [];

      for (const item of items) {
        if (qb['conflictOpts'] && qb['tableName'] === 'customers' && item.email) {
          const existingIdx = table.findIndex((r: any) => r.email?.toLowerCase() === item.email.toLowerCase());
          if (existingIdx !== -1) {
            const updated = {
              ...table[existingIdx],
              ...qb['conflictOpts'].set,
              updatedAt: new Date().toISOString(),
            };
            table[existingIdx] = updated;
            inserted.push(updated);
            continue;
          }
        }

        const newItem = {
          id: table.length > 0 ? Math.max(...table.map((r: any) => r.id || 0)) + 1 : 1,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          ...item,
        };
        table.push(newItem);
        inserted.push(newItem);
      }
      this.data[qb['tableName']] = table;
      this.save();
      return inserted;
    }

    if (qb['operation'] === 'update') {
      let count = 0;
      const updatedRows = [];
      for (let i = 0; i < table.length; i++) {
        const row = table[i];
        if (!qb['whereFn'] || this.evaluateWhere(row, qb['whereFn'])) {
          const updated = { ...row, ...qb['updateData'], updatedAt: new Date().toISOString() };
          table[i] = updated;
          updatedRows.push(updated);
          count++;
        }
      }
      this.data[qb['tableName']] = table;
      this.save();
      return updatedRows.length > 0 ? updatedRows : count;
    }

    if (qb['operation'] === 'delete') {
      const initialLen = table.length;
      const filtered = table.filter((row: any) => {
        if (!qb['whereFn']) return false;
        return !this.evaluateWhere(row, qb['whereFn']);
      });
      this.data[qb['tableName']] = filtered;
      this.save();
      return initialLen - filtered.length;
    }

    return [];
  }
}

const jsonDbStore = new JsonDbStore();

class MysqlQueryBuilder {
  private tableName: string;
  private operation: 'select' | 'insert' | 'update' | 'delete';
  private selectFields: any = null;
  private insertData: any = null;
  private updateData: any = null;
  private conflictOpts: any = null;
  private whereClause: { sql: string; params: any[] } = { sql: '', params: [] };
  private limitVal: number | null = null;

  constructor(tableName: string, operation: 'select' | 'insert' | 'update' | 'delete', private pool: any) {
    this.tableName = tableName;
    this.operation = operation;
  }

  from(tableObj: any) {
    this.tableName = tableObj?.name || this.tableName;
    return this;
  }

  values(data: any) {
    this.insertData = data;
    return this;
  }

  set(data: any) {
    this.updateData = data;
    return this;
  }

  onConflictDoUpdate(opts: { target: any; set: any }) {
    this.conflictOpts = opts;
    return this;
  }

  returning() {
    return this;
  }

  where(condition: any) {
    this.whereClause = this.parseCondition(condition);
    return this;
  }

  limit(n: number) {
    this.limitVal = n;
    return this;
  }

  orderBy(_expr: any) {
    return this;
  }

  private toSnake(str: string): string {
    return str.replace(/[A-Z]/g, (letter) => `_${letter.toLowerCase()}`);
  }

  private parseCondition(condition: any): { sql: string; params: any[] } {
    if (!condition) return { sql: '', params: [] };
    if (condition && typeof condition === 'object' && Array.isArray(condition.queryChunks)) {
      let colName: string | null = null;
      let paramVal: any = undefined;
      for (const chunk of condition.queryChunks) {
        if (chunk && typeof chunk === 'object') {
          if ('name' in chunk && typeof chunk.name === 'string') {
            colName = chunk.name;
          }
          if ('value' in chunk) {
            paramVal = chunk.value;
          }
        }
      }
      if (colName !== null) {
        const snakeCol = this.toSnake(colName);
        return { sql: `WHERE ${snakeCol} = ?`, params: [paramVal] };
      }
    }
    return { sql: '', params: [] };
  }

  async then(resolve: (val: any) => void, reject: (err: any) => void) {
    try {
      if (this.operation === 'select') {
        let sql = `SELECT * FROM \`${this.tableName}\``;
        const params: any[] = [];
        if (this.whereClause.sql) {
          sql += ` ${this.whereClause.sql}`;
          params.push(...this.whereClause.params);
        }
        if (this.selectFields && typeof this.selectFields === 'object' && 'value' in this.selectFields) {
          sql = `SELECT COUNT(*) as value FROM \`${this.tableName}\``;
          if (this.whereClause.sql) {
            sql += ` ${this.whereClause.sql}`;
          }
          const [rows]: any = await this.pool.query(sql, params);
          resolve([{ value: Number(rows[0]?.value || 0) }]);
          return;
        }
        if (this.limitVal !== null) {
          sql += ` LIMIT ?`;
          params.push(this.limitVal);
        }
        const [rows]: any = await this.pool.query(sql, params);
        const mapped = rows.map((r: any) => {
          const out: any = {};
          for (const [k, v] of Object.entries(r)) {
            const camel = k.replace(/_([a-z])/g, (_, g) => g.toUpperCase());
            out[camel] = v;
            out[k] = v;
          }
          return out;
        });
        resolve(mapped);
      } else if (this.operation === 'insert') {
        const items = Array.isArray(this.insertData) ? this.insertData : [this.insertData];
        const inserted = [];
        for (const item of items) {
          const keys = Object.keys(item);
          const snakeKeys = keys.map((k) => this.toSnake(k));
          const values = keys.map((k) => {
            const val = item[k];
            if (Array.isArray(val)) return JSON.stringify(val);
            return val;
          });
          let sql = `INSERT INTO \`${this.tableName}\` (${snakeKeys.map(k => `\`${k}\``).join(', ')}) VALUES (${keys.map(() => '?').join(', ')})`;
          if (this.conflictOpts && this.tableName === 'customers' && item.email) {
            sql += ` ON DUPLICATE KEY UPDATE `;
            const setKeys = Object.keys(this.conflictOpts.set);
            sql += setKeys.map(k => `\`${this.toSnake(k)}\` = ?`).join(', ');
            const setValues = setKeys.map(k => {
              const val = this.conflictOpts.set[k];
              return Array.isArray(val) ? JSON.stringify(val) : val;
            });
            const [res]: any = await this.pool.query(sql, [...values, ...setValues]);
            inserted.push({ id: res.insertId || 1, ...item });
            continue;
          }
          const [res]: any = await this.pool.query(sql, values);
          inserted.push({ id: res.insertId || 1, ...item });
        }
        resolve(inserted);
      } else if (this.operation === 'update') {
        const updateKeys = Object.keys(this.updateData);
        const setSql = updateKeys.map(k => `\`${this.toSnake(k)}\` = ?`).join(', ');
        const setVals = updateKeys.map(k => {
          const val = this.updateData[k];
          return Array.isArray(val) ? JSON.stringify(val) : val;
        });
        let sql = `UPDATE \`${this.tableName}\` SET ${setSql}`;
        const params = [...setVals];
        if (this.whereClause.sql) {
          sql += ` ${this.whereClause.sql}`;
          params.push(...this.whereClause.params);
        }
        const [res]: any = await this.pool.query(sql, params);
        resolve(res.affectedRows || 0);
      } else if (this.operation === 'delete') {
        let sql = `DELETE FROM \`${this.tableName}\``;
        const params: any[] = [];
        if (this.whereClause.sql) {
          sql += ` ${this.whereClause.sql}`;
          params.push(...this.whereClause.params);
        }
        const [res]: any = await this.pool.query(sql, params);
        resolve(res.affectedRows || 0);
      } else {
        resolve([]);
      }
    } catch (err) {
      console.warn('MySQL query failed, falling back to JSON store:', err);
      try {
        const jqb = new JsonQueryBuilder(this.tableName, this.operation);
        jqb['selectFields'] = this.selectFields;
        jqb['insertData'] = this.insertData;
        jqb['updateData'] = this.updateData;
        jqb['conflictOpts'] = this.conflictOpts;
        jqb['limitVal'] = this.limitVal;
        if (this.whereClause.sql && this.whereClause.params.length > 0) {
          const val = this.whereClause.params[0];
          jqb.where((r: any) => Object.values(r).some((v) => String(v) === String(val)));
        }
        const fallbackRes = jsonDbStore.execute(jqb);
        resolve(fallbackRes);
      } catch (fallbackErr) {
        console.error('Fallback JSON store error:', fallbackErr);
        resolve(this.operation === 'select' ? [] : this.operation === 'insert' ? [this.insertData] : 0);
      }
    }
  }
}

class MysqlDirectWrapper {
  constructor(private pool: any) {}

  select(fields?: any) {
    return {
      from: (tableObj: any) => {
        const name = tableObj?.name || 'unknown';
        const qb = new MysqlQueryBuilder(name, 'select', this.pool);
        qb['selectFields'] = fields;
        return qb;
      },
    };
  }

  insert(tableObj: any) {
    const name = tableObj?.name || 'unknown';
    return new MysqlQueryBuilder(name, 'insert', this.pool);
  }

  update(tableObj: any) {
    const name = tableObj?.name || 'unknown';
    return new MysqlQueryBuilder(name, 'update', this.pool);
  }

  delete(tableObj: any) {
    const name = tableObj?.name || 'unknown';
    return new MysqlQueryBuilder(name, 'delete', this.pool);
  }
}

export function getDatabase() {
  if (dbInstance) return { db: dbInstance, schema: activeSchema };

  const sqlHost = process.env['SQL_HOST']?.trim();
  if (sqlHost) {
    try {
      const pool = mysql.createPool({
        host: sqlHost,
        user: process.env['SQL_USER'] || 'root',
        password: process.env['SQL_PASSWORD'] || '',
        database: process.env['SQL_DB_NAME'] || 'test',
        port: Number(process.env['SQL_PORT'] || 3306),
        waitForConnections: true,
        connectionLimit: 10,
        queueLimit: 0,
        connectTimeout: 5000,
      });

      // Automatically provision tables if missing
      pool.query(`CREATE TABLE IF NOT EXISTS users (id INT AUTO_INCREMENT PRIMARY KEY, uid VARCHAR(255), email VARCHAR(255) NOT NULL UNIQUE, name VARCHAR(255), password_hash TEXT, role VARCHAR(50) NOT NULL DEFAULT 'owner', must_change_password BOOLEAN NOT NULL DEFAULT FALSE, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP, updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP);`).catch(() => {});
      pool.query(`CREATE TABLE IF NOT EXISTS customers (id INT AUTO_INCREMENT PRIMARY KEY, full_name VARCHAR(255) NOT NULL, email VARCHAR(255) NOT NULL UNIQUE, phone VARCHAR(50) NOT NULL, company_name VARCHAR(255), preferred_language VARCHAR(10) NOT NULL DEFAULT 'en', created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP, updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP);`).catch(() => {});
      pool.query(`CREATE TABLE IF NOT EXISTS vehicles (id INT AUTO_INCREMENT PRIMARY KEY, name VARCHAR(255) NOT NULL, category VARCHAR(100) NOT NULL, seats INT NOT NULL, luggage_capacity INT, transmission VARCHAR(50), doors INT, description TEXT, features TEXT NOT NULL, main_photo VARCHAR(255) NOT NULL, photos TEXT NOT NULL, downtime_fee DECIMAL(10,2) NOT NULL DEFAULT 400.00, enabled BOOLEAN NOT NULL DEFAULT TRUE, sort_order INT NOT NULL DEFAULT 0, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP, updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP);`).catch(() => {});
      pool.query(`CREATE TABLE IF NOT EXISTS pricing_settings (id INT AUTO_INCREMENT PRIMARY KEY, one_way_rate_per_km DECIMAL(10,2) NOT NULL DEFAULT 3.00, return_rate_per_km DECIMAL(10,2) NOT NULL DEFAULT 1.50, default_downtime_fee DECIMAL(10,2) NOT NULL DEFAULT 400.00, downtime_pricing_mode VARCHAR(50) NOT NULL DEFAULT 'fixed', valencia_half_day_duration_hours INT NOT NULL DEFAULT 5, valencia_half_day_price DECIMAL(10,2) NOT NULL DEFAULT 500.00, valencia_full_day_duration_hours INT NOT NULL DEFAULT 10, valencia_full_day_price DECIMAL(10,2) NOT NULL DEFAULT 1000.00, updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP);`).catch(() => {});
      pool.query(`CREATE TABLE IF NOT EXISTS bookings (id INT AUTO_INCREMENT PRIMARY KEY, reference VARCHAR(50) NOT NULL UNIQUE, customer_id INT NOT NULL, vehicle_id INT NOT NULL, trip_type VARCHAR(50) NOT NULL, tour_package VARCHAR(50), departure_location TEXT NOT NULL, destination TEXT NOT NULL, intermediate_stops TEXT, outbound_date VARCHAR(20) NOT NULL, outbound_time VARCHAR(10) NOT NULL, return_date VARCHAR(20), return_time VARCHAR(10), passengers INT NOT NULL, luggage_count INT NOT NULL DEFAULT 0, outbound_distance_km DECIMAL(10,2) NOT NULL DEFAULT 0.00, return_distance_km DECIMAL(10,2) NOT NULL DEFAULT 0.00, total_distance_km DECIMAL(10,2) NOT NULL DEFAULT 0.00, idle_days INT NOT NULL DEFAULT 0, rate_per_km DECIMAL(10,2) NOT NULL DEFAULT 0.00, base_price DECIMAL(10,2) NOT NULL DEFAULT 0.00, downtime_charge DECIMAL(10,2) NOT NULL DEFAULT 0.00, downtime_override DECIMAL(10,2), fixed_tour_price DECIMAL(10,2), tour_duration_hours INT, total_amount DECIMAL(10,2) NOT NULL DEFAULT 0.00, currency VARCHAR(10) NOT NULL DEFAULT 'EUR', status VARCHAR(50) NOT NULL DEFAULT 'new', comments TEXT, language VARCHAR(10) NOT NULL DEFAULT 'en', route_polyline TEXT, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP, updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP);`).catch(() => {});
      pool.query(`CREATE TABLE IF NOT EXISTS quotations (id INT AUTO_INCREMENT PRIMARY KEY, booking_id INT NOT NULL, reference VARCHAR(50) NOT NULL UNIQUE, version INT NOT NULL DEFAULT 1, snapshot TEXT NOT NULL, total_amount DECIMAL(10,2) NOT NULL, currency VARCHAR(10) NOT NULL DEFAULT 'EUR', language VARCHAR(10) NOT NULL DEFAULT 'en', created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP, updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP);`).catch(() => {});
      pool.query(`CREATE TABLE IF NOT EXISTS vehicle_availability (id INT AUTO_INCREMENT PRIMARY KEY, vehicle_id INT NOT NULL, start_date VARCHAR(20) NOT NULL, end_date VARCHAR(20) NOT NULL, reason VARCHAR(50) NOT NULL DEFAULT 'manual_block', booking_id INT, notes TEXT, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP);`).catch(() => {});
      pool.query(`CREATE TABLE IF NOT EXISTS email_logs (id INT AUTO_INCREMENT PRIMARY KEY, booking_id INT NOT NULL, quotation_reference VARCHAR(50) NOT NULL, recipient_email TEXT NOT NULL, subject VARCHAR(255) NOT NULL, status VARCHAR(50) NOT NULL, error_message TEXT, sent_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP);`).catch(() => {});

      dbInstance = new MysqlDirectWrapper(pool);
      activeSchema = {
        users: { name: 'users' },
        customers: { name: 'customers' },
        vehicles: { name: 'vehicles' },
        pricingSettings: { name: 'pricing_settings' },
        bookings: { name: 'bookings' },
        quotations: { name: 'quotations' },
        vehicleAvailability: { name: 'vehicle_availability' },
        emailLogs: { name: 'email_logs' },
      };
      console.log('Connected to MySQL database with static import & auto provisioning.');
      return { db: dbInstance, schema: activeSchema };
    } catch (err) {
      console.warn('MySQL initialization failed, falling back to JSON store:', err);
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
    emailLogs: fallbackEmailLogs,
  };
  console.log('Using zero-config pure-JS JSON database fallback.');
  return { db: dbInstance, schema: activeSchema };
}

const holder = getDatabase();
export const db = holder.db;
export const users = holder.schema.users;
export const customers = holder.schema.customers;
export const vehicles = holder.schema.vehicles;
export const pricingSettings = holder.schema.pricingSettings;
export const bookings = holder.schema.bookings;
export const quotations = holder.schema.quotations;
export const vehicleAvailability = holder.schema.vehicleAvailability;
export const emailLogs = holder.schema.emailLogs;
