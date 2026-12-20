import { relations } from 'drizzle-orm';
import {
  boolean,
  integer,
  jsonb,
  numeric,
  pgTable,
  serial,
  text,
  timestamp,
} from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').unique(),
  email: text('email').notNull().unique(),
  name: text('name'),
  passwordHash: text('password_hash'),
  role: text('role').notNull().default('owner'),
  mustChangePassword: boolean('must_change_password').notNull().default(false),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const customers = pgTable('customers', {
  id: serial('id').primaryKey(),
  fullName: text('full_name').notNull(),
  email: text('email').notNull().unique(),
  phone: text('phone').notNull(),
  companyName: text('company_name'),
  preferredLanguage: text('preferred_language').notNull().default('en'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const vehicles = pgTable('vehicles', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  category: text('category').notNull(),
  seats: integer('seats').notNull(),
  luggageCapacity: integer('luggage_capacity'),
  transmission: text('transmission'),
  doors: integer('doors'),
  description: text('description'),
  features: jsonb('features').$type<string[]>().notNull().default([]),
  mainPhoto: text('main_photo').notNull(),
  photos: jsonb('photos').$type<string[]>().notNull().default([]),
  downtimeFee: numeric('downtime_fee', { precision: 10, scale: 2 }).notNull().default('400.00'),
  enabled: boolean('enabled').notNull().default(true),
  sortOrder: integer('sort_order').notNull().default(0),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const pricingSettings = pgTable('pricing_settings', {
  id: serial('id').primaryKey(),
  oneWayRatePerKm: numeric('one_way_rate_per_km', { precision: 10, scale: 2 })
    .notNull()
    .default('3.00'),
  returnRatePerKm: numeric('return_rate_per_km', { precision: 10, scale: 2 })
    .notNull()
    .default('1.50'),
  defaultDowntimeFee: numeric('default_downtime_fee', { precision: 10, scale: 2 })
    .notNull()
    .default('400.00'),
  downtimePricingMode: text('downtime_pricing_mode').notNull().default('fixed'), // 'fixed' | 'per_idle_day'
  valenciaHalfDayDurationHours: integer('valencia_half_day_duration_hours').notNull().default(5),
  valenciaHalfDayPrice: numeric('valencia_half_day_price', { precision: 10, scale: 2 })
    .notNull()
    .default('500.00'),
  valenciaFullDayDurationHours: integer('valencia_full_day_duration_hours').notNull().default(10),
  valenciaFullDayPrice: numeric('valencia_full_day_price', { precision: 10, scale: 2 })
    .notNull()
    .default('1000.00'),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const bookings = pgTable('bookings', {
  id: serial('id').primaryKey(),
  reference: text('reference').notNull().unique(),
  customerId: integer('customer_id')
    .references(() => customers.id)
    .notNull(),
  vehicleId: integer('vehicle_id')
    .references(() => vehicles.id)
    .notNull(),
  tripType: text('trip_type').notNull(), // 'one_way' | 'return' | 'valencia_tour'
  tourPackage: text('tour_package'), // 'half_day' | 'full_day' | null
  departureLocation: text('departure_location').notNull(),
  destination: text('destination').notNull(),
  intermediateStops: jsonb('intermediate_stops').$type<string[]>().notNull().default([]),
  outboundDate: text('outbound_date').notNull(), // YYYY-MM-DD
  outboundTime: text('outbound_time').notNull(), // HH:MM
  returnDate: text('return_date'), // YYYY-MM-DD
  returnTime: text('return_time'), // HH:MM
  passengers: integer('passengers').notNull(),
  luggageCount: integer('luggage_count').notNull().default(0),
  wheelchairCount: integer('wheelchair_count').notNull().default(0),
  extraSuitcaseCount: integer('extra_suitcase_count').notNull().default(0),
  outboundDistanceKm: numeric('outbound_distance_km', { precision: 10, scale: 2 })
    .notNull()
    .default('0.00'),
  returnDistanceKm: numeric('return_distance_km', { precision: 10, scale: 2 })
    .notNull()
    .default('0.00'),
  totalDistanceKm: numeric('total_distance_km', { precision: 10, scale: 2 })
    .notNull()
    .default('0.00'),
  idleDays: integer('idle_days').notNull().default(0),
  ratePerKm: numeric('rate_per_km', { precision: 10, scale: 2 }).notNull().default('0.00'),
  basePrice: numeric('base_price', { precision: 10, scale: 2 }).notNull().default('0.00'),
  downtimeCharge: numeric('downtime_charge', { precision: 10, scale: 2 }).notNull().default('0.00'),
  downtimeOverride: numeric('downtime_override', { precision: 10, scale: 2 }),
  fixedTourPrice: numeric('fixed_tour_price', { precision: 10, scale: 2 }),
  tourDurationHours: integer('tour_duration_hours'),
  totalAmount: numeric('total_amount', { precision: 10, scale: 2 }).notNull().default('0.00'),
  currency: text('currency').notNull().default('EUR'),
  status: text('status').notNull().default('new'), // 'new' | 'pending' | 'quotation_sent' | 'confirmed' | 'completed' | 'cancelled'
  comments: text('comments'),
  language: text('language').notNull().default('en'),
  routePolyline: text('route_polyline'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const quotations = pgTable('quotations', {
  id: serial('id').primaryKey(),
  bookingId: integer('booking_id')
    .references(() => bookings.id, { onDelete: 'cascade' })
    .notNull(),
  reference: text('reference').notNull().unique(),
  version: integer('version').notNull().default(1),
  snapshot: jsonb('snapshot').$type<Record<string, unknown>>().notNull(),
  totalAmount: numeric('total_amount', { precision: 10, scale: 2 }).notNull(),
  currency: text('currency').notNull().default('EUR'),
  language: text('language').notNull().default('en'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const vehicleAvailability = pgTable('vehicle_availability', {
  id: serial('id').primaryKey(),
  vehicleId: integer('vehicle_id')
    .references(() => vehicles.id, { onDelete: 'cascade' })
    .notNull(),
  startDate: text('start_date').notNull(), // YYYY-MM-DD
  endDate: text('end_date').notNull(), // YYYY-MM-DD
  reason: text('reason').notNull().default('manual_block'), // 'manual_block' | 'maintenance' | 'booking'
  bookingId: integer('booking_id').references(() => bookings.id, { onDelete: 'cascade' }),
  notes: text('notes'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const emailLogs = pgTable('email_logs', {
  id: serial('id').primaryKey(),
  bookingId: integer('booking_id')
    .references(() => bookings.id, { onDelete: 'cascade' })
    .notNull(),
  quotationReference: text('quotation_reference').notNull(),
  recipientEmail: text('recipient_email').notNull(),
  subject: text('subject').notNull(),
  status: text('status').notNull(), // 'sent' | 'queued_no_smtp' | 'failed'
  errorMessage: text('error_message'),
  sentAt: timestamp('sent_at').defaultNow().notNull(),
});

export const customersRelations = relations(customers, ({ many }) => ({
  bookings: many(bookings),
}));

export const vehiclesRelations = relations(vehicles, ({ many }) => ({
  bookings: many(bookings),
  availabilityBlocks: many(vehicleAvailability),
}));

export const bookingsRelations = relations(bookings, ({ one, many }) => ({
  customer: one(customers, {
    fields: [bookings.customerId],
    references: [customers.id],
  }),
  vehicle: one(vehicles, {
    fields: [bookings.vehicleId],
    references: [vehicles.id],
  }),
  quotations: many(quotations),
  emailLogs: many(emailLogs),
}));

export const quotationsRelations = relations(quotations, ({ one }) => ({
  booking: one(bookings, {
    fields: [quotations.bookingId],
    references: [bookings.id],
  }),
}));

export const vehicleAvailabilityRelations = relations(vehicleAvailability, ({ one }) => ({
  vehicle: one(vehicles, {
    fields: [vehicleAvailability.vehicleId],
    references: [vehicles.id],
  }),
  booking: one(bookings, {
    fields: [vehicleAvailability.bookingId],
    references: [bookings.id],
  }),
}));

export const emailLogsRelations = relations(emailLogs, ({ one }) => ({
  booking: one(bookings, {
    fields: [emailLogs.bookingId],
    references: [bookings.id],
  }),
}));
