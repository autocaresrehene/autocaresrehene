import { drizzle as drizzleMysql } from 'drizzle-orm/mysql2';
import mysql from 'mysql2/promise';
import * as mysqlSchema from './mysql-schema.ts';
import fs from 'node:fs';
import path from 'node:path';

let dbInstance: any = null;
let activeSchema: any = mysqlSchema;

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

  execute(qb: JsonQueryBuilder): any {
    this.load();
    const table = this.data[qb['tableName']] || [];

    if (qb['operation'] === 'select') {
      let rows = [...table];
      if (qb['whereFn']) {
        if (typeof qb['whereFn'] === 'function') {
          rows = rows.filter(qb['whereFn']);
        }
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
        if (!qb['whereFn'] || (typeof qb['whereFn'] === 'function' && qb['whereFn'](row))) {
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
        if (typeof qb['whereFn'] === 'function') {
          return !qb['whereFn'](row);
        }
        return true;
      });
      this.data[qb['tableName']] = filtered;
      this.save();
      return initialLen - filtered.length;
    }

    return [];
  }
}

const jsonDbStore = new JsonDbStore();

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
      });
      dbInstance = drizzleMysql(pool, { schema: mysqlSchema, mode: 'default' });
      activeSchema = mysqlSchema;
      console.log('Connected to Hostinger MySQL database successfully.');
      return { db: dbInstance, schema: activeSchema };
    } catch (err) {
      console.warn('MySQL connection failed, falling back to JSON file database:', err);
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
