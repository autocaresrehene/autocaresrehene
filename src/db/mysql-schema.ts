import {
  boolean,
  decimal,
  int,
  mysqlTable,
  serial,
  text,
  timestamp,
  varchar,
} from 'drizzle-orm/mysql-core';

export const users = mysqlTable('users', {
  id: serial('id').primaryKey(),
  uid: varchar('uid', { length: 255 }),
  email: varchar('email', { length: 255 }).notNull().unique(),
  name: varchar('name', { length: 255 }),
  passwordHash: text('password_hash'),
  role: varchar('role', { length: 50 }).notNull().default('owner'),
  mustChangePassword: boolean('must_change_password').notNull().default(false),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().onUpdateNow().notNull(),
});

export const customers = mysqlTable('customers', {
  id: serial('id').primaryKey(),
  fullName: varchar('full_name', { length: 255 }).notNull(),
  email: varchar('email', { length: 255 }).notNull().unique(),
  phone: varchar('phone', { length: 50 }).notNull(),
  companyName: varchar('company_name', { length: 255 }),
  preferredLanguage: varchar('preferred_language', { length: 10 }).notNull().default('en'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().onUpdateNow().notNull(),
});

export const vehicles = mysqlTable('vehicles', {
  id: serial('id').primaryKey(),
  name: varchar('name', { length: 255 }).notNull(),
  category: varchar('category', { length: 100 }).notNull(),
  seats: int('seats').notNull(),
  luggageCapacity: int('luggage_capacity'),
  transmission: varchar('transmission', { length: 50 }),
  doors: int('doors'),
  description: text('description'),
  features: text('features').notNull(), // JSON string array
  mainPhoto: varchar('main_photo', { length: 500 }).notNull(),
  photos: text('photos').notNull(), // JSON string array
  downtimeFee: decimal('downtime_fee', { precision: 10, scale: 2 }).notNull().default('400.00'),
  enabled: boolean('enabled').notNull().default(true),
  sortOrder: int('sort_order').notNull().default(0),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().onUpdateNow().notNull(),
});

export const pricingSettings = mysqlTable('pricing_settings', {
  id: serial('id').primaryKey(),
  oneWayRatePerKm: decimal('one_way_rate_per_km', { precision: 10, scale: 2 }).notNull().default('3.00'),
  returnRatePerKm: decimal('return_rate_per_km', { precision: 10, scale: 2 }).notNull().default('1.50'),
  defaultDowntimeFee: decimal('default_downtime_fee', { precision: 10, scale: 2 }).notNull().default('400.00'),
  downtimePricingMode: varchar('downtime_pricing_mode', { length: 50 }).notNull().default('fixed'),
  valenciaHalfDayDurationHours: int('valencia_half_day_duration_hours').notNull().default(5),
  valenciaHalfDayPrice: decimal('valencia_half_day_price', { precision: 10, scale: 2 }).notNull().default('500.00'),
  valenciaFullDayDurationHours: int('valencia_full_day_duration_hours').notNull().default(10),
  valenciaFullDayPrice: decimal('valencia_full_day_price', { precision: 10, scale: 2 }).notNull().default('1000.00'),
  updatedAt: timestamp('updated_at').defaultNow().onUpdateNow().notNull(),
});

export const bookings = mysqlTable('bookings', {
  id: serial('id').primaryKey(),
  reference: varchar('reference', { length: 50 }).notNull().unique(),
  customerId: int('customer_id').notNull(),
  vehicleId: int('vehicle_id').notNull(),
  tripType: varchar('trip_type', { length: 50 }).notNull(),
  tourPackage: varchar('tour_package', { length: 50 }),
  departureLocation: text('departure_location').notNull(),
  destination: text('destination').notNull(),
  intermediateStops: text('intermediate_stops'), // JSON string array
  outboundDate: varchar('outbound_date', { length: 20 }).notNull(),
  outboundTime: varchar('outbound_time', { length: 10 }).notNull(),
  returnDate: varchar('return_date', { length: 20 }),
  returnTime: varchar('return_time', { length: 10 }),
  passengers: int('passengers').notNull(),
  luggageCount: int('luggage_count').notNull().default(0),
  wheelchairCount: int('wheelchair_count').notNull().default(0),
  extraSuitcaseCount: int('extra_suitcase_count').notNull().default(0),
  outboundDistanceKm: decimal('outbound_distance_km', { precision: 10, scale: 2 }).notNull().default('0.00'),
  returnDistanceKm: decimal('return_distance_km', { precision: 10, scale: 2 }).notNull().default('0.00'),
  totalDistanceKm: decimal('total_distance_km', { precision: 10, scale: 2 }).notNull().default('0.00'),
  idleDays: int('idle_days').notNull().default(0),
  ratePerKm: decimal('rate_per_km', { precision: 10, scale: 2 }).notNull().default('0.00'),
  basePrice: decimal('base_price', { precision: 10, scale: 2 }).notNull().default('0.00'),
  downtimeCharge: decimal('downtime_charge', { precision: 10, scale: 2 }).notNull().default('0.00'),
  downtimeOverride: decimal('downtime_override', { precision: 10, scale: 2 }),
  fixedTourPrice: decimal('fixed_tour_price', { precision: 10, scale: 2 }),
  tourDurationHours: int('tour_duration_hours'),
  totalAmount: decimal('total_amount', { precision: 10, scale: 2 }).notNull().default('0.00'),
  currency: varchar('currency', { length: 10 }).notNull().default('EUR'),
  status: varchar('status', { length: 50 }).notNull().default('new'),
  comments: text('comments'),
  language: varchar('language', { length: 10 }).notNull().default('en'),
  routePolyline: text('route_polyline'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().onUpdateNow().notNull(),
});

export const quotations = mysqlTable('quotations', {
  id: serial('id').primaryKey(),
  bookingId: int('booking_id').notNull(),
  reference: varchar('reference', { length: 50 }).notNull().unique(),
  version: int('version').notNull().default(1),
  snapshot: text('snapshot').notNull(), // JSON object string
  totalAmount: decimal('total_amount', { precision: 10, scale: 2 }).notNull(),
  currency: varchar('currency', { length: 10 }).notNull().default('EUR'),
  language: varchar('language', { length: 10 }).notNull().default('en'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().onUpdateNow().notNull(),
});

export const vehicleAvailability = mysqlTable('vehicle_availability', {
  id: serial('id').primaryKey(),
  vehicleId: int('vehicle_id').notNull(),
  startDate: varchar('start_date', { length: 20 }).notNull(),
  endDate: varchar('end_date', { length: 20 }).notNull(),
  reason: varchar('reason', { length: 50 }).notNull().default('manual_block'),
  bookingId: int('booking_id'),
  notes: text('notes'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const emailLogs = mysqlTable('email_logs', {
  id: serial('id').primaryKey(),
  bookingId: int('booking_id').notNull(),
  quotationReference: varchar('quotation_reference', { length: 50 }).notNull(),
  recipientEmail: text('recipient_email').notNull(),
  subject: varchar('subject', { length: 255 }).notNull(),
  status: varchar('status', { length: 50 }).notNull(),
  errorMessage: text('error_message'),
  sentAt: timestamp('sent_at').defaultNow().notNull(),
});

export type UserRow = typeof users.$inferSelect;
export type CustomerRow = typeof customers.$inferSelect;
export type VehicleRow = typeof vehicles.$inferSelect;
export type PricingSettingsRow = typeof pricingSettings.$inferSelect;
export type BookingRow = typeof bookings.$inferSelect;
export type QuotationRow = typeof quotations.$inferSelect;
export type VehicleAvailabilityRow = typeof vehicleAvailability.$inferSelect;
export type EmailLogRow = typeof emailLogs.$inferSelect;
