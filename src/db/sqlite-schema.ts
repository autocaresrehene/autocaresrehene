import { sqliteTable, text, integer, numeric } from 'drizzle-orm/sqlite-core';

export const users = sqliteTable('users', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  uid: text('uid'),
  email: text('email').notNull().unique(),
  name: text('name'),
  passwordHash: text('password_hash'),
  role: text('role').notNull().default('owner'),
  mustChangePassword: integer('must_change_password', { mode: 'boolean' }).notNull().default(false),
  createdAt: text('created_at').notNull().default('CURRENT_TIMESTAMP'),
  updatedAt: text('updated_at').notNull().default('CURRENT_TIMESTAMP'),
});

export const customers = sqliteTable('customers', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  fullName: text('full_name').notNull(),
  email: text('email').notNull().unique(),
  phone: text('phone').notNull(),
  companyName: text('company_name'),
  preferredLanguage: text('preferred_language').notNull().default('en'),
  createdAt: text('created_at').notNull().default('CURRENT_TIMESTAMP'),
  updatedAt: text('updated_at').notNull().default('CURRENT_TIMESTAMP'),
});

export const vehicles = sqliteTable('vehicles', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  name: text('name').notNull(),
  category: text('category').notNull(),
  seats: integer('seats').notNull(),
  luggageCapacity: integer('luggage_capacity'),
  transmission: text('transmission'),
  doors: integer('doors'),
  description: text('description'),
  features: text('features', { mode: 'json' }).notNull().default('[]'),
  mainPhoto: text('main_photo').notNull(),
  photos: text('photos', { mode: 'json' }).notNull().default('[]'),
  downtimeFee: numeric('downtime_fee').notNull().default('400.00'),
  enabled: integer('enabled', { mode: 'boolean' }).notNull().default(true),
  sortOrder: integer('sort_order').notNull().default(0),
  createdAt: text('created_at').notNull().default('CURRENT_TIMESTAMP'),
  updatedAt: text('updated_at').notNull().default('CURRENT_TIMESTAMP'),
});

export const pricingSettings = sqliteTable('pricing_settings', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  oneWayRatePerKm: numeric('one_way_rate_per_km').notNull().default('3.00'),
  returnRatePerKm: numeric('return_rate_per_km').notNull().default('1.50'),
  defaultDowntimeFee: numeric('default_downtime_fee').notNull().default('400.00'),
  downtimePricingMode: text('downtime_pricing_mode').notNull().default('fixed'),
  valenciaHalfDayDurationHours: integer('valencia_half_day_duration_hours').notNull().default(5),
  valenciaHalfDayPrice: numeric('valencia_half_day_price').notNull().default('500.00'),
  valenciaFullDayDurationHours: integer('valencia_full_day_duration_hours').notNull().default(10),
  valenciaFullDayPrice: numeric('valencia_full_day_price').notNull().default('1000.00'),
  updatedAt: text('updated_at').notNull().default('CURRENT_TIMESTAMP'),
});

export const bookings = sqliteTable('bookings', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  reference: text('reference').notNull().unique(),
  customerId: integer('customer_id').notNull(),
  vehicleId: integer('vehicle_id').notNull(),
  tripType: text('trip_type').notNull(),
  tourPackage: text('tour_package'),
  departureLocation: text('departure_location').notNull(),
  destination: text('destination').notNull(),
  intermediateStops: text('intermediate_stops', { mode: 'json' }).notNull().default('[]'),
  outboundDate: text('outbound_date').notNull(),
  outboundTime: text('outbound_time').notNull(),
  returnDate: text('return_date'),
  returnTime: text('return_time'),
  passengers: integer('passengers').notNull(),
  luggageCount: integer('luggage_count').notNull().default(0),
  outboundDistanceKm: numeric('outbound_distance_km').notNull().default('0.00'),
  returnDistanceKm: numeric('return_distance_km').notNull().default('0.00'),
  totalDistanceKm: numeric('total_distance_km').notNull().default('0.00'),
  idleDays: integer('idle_days').notNull().default(0),
  ratePerKm: numeric('rate_per_km').notNull().default('0.00'),
  basePrice: numeric('base_price').notNull().default('0.00'),
  downtimeCharge: numeric('downtime_charge').notNull().default('0.00'),
  downtimeOverride: numeric('downtime_override'),
  fixedTourPrice: numeric('fixed_tour_price'),
  tourDurationHours: integer('tour_duration_hours'),
  totalAmount: numeric('total_amount').notNull().default('0.00'),
  currency: text('currency').notNull().default('EUR'),
  status: text('status').notNull().default('new'),
  comments: text('comments'),
  language: text('language').notNull().default('en'),
  routePolyline: text('route_polyline'),
  createdAt: text('created_at').notNull().default('CURRENT_TIMESTAMP'),
  updatedAt: text('updated_at').notNull().default('CURRENT_TIMESTAMP'),
});

export const quotations = sqliteTable('quotations', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  bookingId: integer('booking_id').notNull(),
  reference: text('reference').notNull().unique(),
  version: integer('version').notNull().default(1),
  snapshot: text('snapshot', { mode: 'json' }).notNull(),
  totalAmount: numeric('total_amount').notNull(),
  currency: text('currency').notNull().default('EUR'),
  language: text('language').notNull().default('en'),
  createdAt: text('created_at').notNull().default('CURRENT_TIMESTAMP'),
  updatedAt: text('updated_at').notNull().default('CURRENT_TIMESTAMP'),
});

export const vehicleAvailability = sqliteTable('vehicle_availability', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  vehicleId: integer('vehicle_id').notNull(),
  startDate: text('start_date').notNull(),
  endDate: text('end_date').notNull(),
  reason: text('reason').notNull().default('manual_block'),
  bookingId: integer('booking_id'),
  notes: text('notes'),
  createdAt: text('created_at').notNull().default('CURRENT_TIMESTAMP'),
});

export const emailLogs = sqliteTable('email_logs', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  bookingId: integer('booking_id').notNull(),
  quotationReference: text('quotation_reference').notNull(),
  recipientEmail: text('recipient_email').notNull(),
  subject: text('subject').notNull(),
  status: text('status').notNull(),
  errorMessage: text('error_message'),
  sentAt: text('sent_at').notNull().default('CURRENT_TIMESTAMP'),
});
