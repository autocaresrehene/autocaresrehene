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
  preferredLanguage: varchar('preferred_language', { length: 10 }).notNull().default('es'),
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
  // Per-bus customizable pricing rules (nullable fields fall back to global pricing_settings)
  pricingMode: varchar('pricing_mode', { length: 20 }).notNull().default('per_km'),
  oneWayRatePerKm: decimal('one_way_rate_per_km', { precision: 10, scale: 4 }),
  returnRatePerKm: decimal('return_rate_per_km', { precision: 10, scale: 4 }),
  hourlyRate: decimal('hourly_rate', { precision: 10, scale: 2 }),
  mixedHourlyRate: decimal('mixed_hourly_rate', { precision: 10, scale: 2 }),
  mixedKmRate: decimal('mixed_km_rate', { precision: 10, scale: 4 }),
  downtimePricingMode: varchar('downtime_pricing_mode', { length: 20 }),
  wheelchairSurchargePercent: decimal('wheelchair_surcharge_percent', { precision: 5, scale: 2 }).notNull().default('30.00'),
  wheelchairSurchargeBase: varchar('wheelchair_surcharge_base', { length: 20 }).notNull().default('base_only'),
  extraSuitcaseFee: decimal('extra_suitcase_fee', { precision: 10, scale: 2 }).notNull().default('5.00'),
  marginPercent: decimal('margin_percent', { precision: 5, scale: 2 }).notNull().default('0.00'),
  vatPercent: decimal('vat_percent', { precision: 5, scale: 2 }).notNull().default('0.00'),
  tollsAndParking: decimal('tolls_and_parking', { precision: 10, scale: 2 }).notNull().default('0.00'),
  observatorioTier: varchar('observatorio_tier', { length: 40 }),
  observatorioScenario: varchar('observatorio_scenario', { length: 40 }),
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
  // Bus Parking / Depot positioning (deadhead) configuration
  depotEnabled: boolean('depot_enabled').notNull().default(true),
  depotAddress: varchar('depot_address', { length: 500 }).notNull().default('Parking - Valencia'),
  depotLat: decimal('depot_lat', { precision: 10, scale: 7 }).default('39.4408610'),
  depotLng: decimal('depot_lng', { precision: 10, scale: 7 }).default('-0.4245050'),
  oneWayDeadheadOutbound: boolean('one_way_deadhead_outbound').notNull().default(true),
  oneWayDeadheadReturn: boolean('one_way_deadhead_return').notNull().default(false),
  returnDeadheadOutbound: boolean('return_deadhead_outbound').notNull().default(true),
  returnDeadheadReturn: boolean('return_deadhead_return').notNull().default(false),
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
  depotAddress: varchar('depot_address', { length: 500 }),
  deadheadOutboundKm: decimal('deadhead_outbound_km', { precision: 10, scale: 2 }).notNull().default('0.00'),
  deadheadReturnKm: decimal('deadhead_return_km', { precision: 10, scale: 2 }).notNull().default('0.00'),
  deadheadKm: decimal('deadhead_km', { precision: 10, scale: 2 }).notNull().default('0.00'),
  deadheadDurationHours: decimal('deadhead_duration_hours', { precision: 10, scale: 2 }).notNull().default('0.00'),
  deadheadCharge: decimal('deadhead_charge', { precision: 10, scale: 2 }).notNull().default('0.00'),
  durationHours: decimal('duration_hours', { precision: 10, scale: 2 }).notNull().default('0.00'),
  idleDays: int('idle_days').notNull().default(0),
  pricingMode: varchar('pricing_mode', { length: 20 }).notNull().default('per_km'),
  ratePerKm: decimal('rate_per_km', { precision: 10, scale: 4 }).notNull().default('0.0000'),
  hourlyRate: decimal('hourly_rate', { precision: 10, scale: 2 }).notNull().default('0.00'),
  mixedKmRate: decimal('mixed_km_rate', { precision: 10, scale: 4 }).notNull().default('0.0000'),
  basePrice: decimal('base_price', { precision: 10, scale: 2 }).notNull().default('0.00'),
  downtimeCharge: decimal('downtime_charge', { precision: 10, scale: 2 }).notNull().default('0.00'),
  downtimeOverride: decimal('downtime_override', { precision: 10, scale: 2 }),
  wheelchairSurchargePercent: decimal('wheelchair_surcharge_percent', { precision: 5, scale: 2 }).notNull().default('30.00'),
  wheelchairSurcharge: decimal('wheelchair_surcharge', { precision: 10, scale: 2 }).notNull().default('0.00'),
  extraSuitcaseFee: decimal('extra_suitcase_fee', { precision: 10, scale: 2 }).notNull().default('5.00'),
  extraSuitcaseCharge: decimal('extra_suitcase_charge', { precision: 10, scale: 2 }).notNull().default('0.00'),
  tollsAndParking: decimal('tolls_and_parking', { precision: 10, scale: 2 }).notNull().default('0.00'),
  marginPercent: decimal('margin_percent', { precision: 5, scale: 2 }).notNull().default('0.00'),
  marginAmount: decimal('margin_amount', { precision: 10, scale: 2 }).notNull().default('0.00'),
  subtotalExVat: decimal('subtotal_ex_vat', { precision: 10, scale: 2 }).notNull().default('0.00'),
  vatPercent: decimal('vat_percent', { precision: 5, scale: 2 }).notNull().default('0.00'),
  vatAmount: decimal('vat_amount', { precision: 10, scale: 2 }).notNull().default('0.00'),
  fixedTourPrice: decimal('fixed_tour_price', { precision: 10, scale: 2 }),
  tourDurationHours: int('tour_duration_hours'),
  totalAmount: decimal('total_amount', { precision: 10, scale: 2 }).notNull().default('0.00'),
  currency: varchar('currency', { length: 10 }).notNull().default('EUR'),
  status: varchar('status', { length: 50 }).notNull().default('new'),
  paymentStatus: varchar('payment_status', { length: 30 }).notNull().default('unpaid'),
  comments: text('comments'),
  language: varchar('language', { length: 10 }).notNull().default('es'),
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
  language: varchar('language', { length: 10 }).notNull().default('es'),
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

export const payments = mysqlTable('payments', {
  id: serial('id').primaryKey(),
  bookingId: int('booking_id').notNull(),
  customerId: int('customer_id').notNull(),
  bookingReference: varchar('booking_reference', { length: 50 }).notNull(),
  stripeCustomerId: varchar('stripe_customer_id', { length: 255 }),
  stripeSessionId: varchar('stripe_session_id', { length: 255 }).unique(),
  stripePaymentIntentId: varchar('stripe_payment_intent_id', { length: 255 }),
  transactionId: varchar('transaction_id', { length: 255 }),
  amountCents: int('amount_cents').notNull(),
  amount: decimal('amount', { precision: 10, scale: 2 }).notNull(),
  refundedAmount: decimal('refunded_amount', { precision: 10, scale: 2 }).notNull().default('0.00'),
  currency: varchar('currency', { length: 10 }).notNull().default('EUR'),
  status: varchar('status', { length: 30 }).notNull().default('pending'),
  paymentMethodType: varchar('payment_method_type', { length: 60 }),
  cardBrand: varchar('card_brand', { length: 40 }),
  cardLast4: varchar('card_last4', { length: 4 }),
  failureReason: text('failure_reason'),
  receiptUrl: text('receipt_url'),
  billingName: varchar('billing_name', { length: 255 }),
  billingEmail: varchar('billing_email', { length: 255 }),
  billingAddress: text('billing_address'),
  idempotencyKey: varchar('idempotency_key', { length: 255 }),
  lastWebhookEventId: varchar('last_webhook_event_id', { length: 255 }),
  completedAt: timestamp('completed_at'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().onUpdateNow().notNull(),
});

export const paymentRefunds = mysqlTable('payment_refunds', {
  id: serial('id').primaryKey(),
  paymentId: int('payment_id').notNull(),
  bookingId: int('booking_id').notNull(),
  stripeRefundId: varchar('stripe_refund_id', { length: 255 }).notNull().unique(),
  amount: decimal('amount', { precision: 10, scale: 2 }).notNull(),
  currency: varchar('currency', { length: 10 }).notNull().default('EUR'),
  reason: text('reason'),
  status: varchar('status', { length: 30 }).notNull().default('succeeded'),
  createdByEmail: varchar('created_by_email', { length: 255 }),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const stripeWebhookEvents = mysqlTable('stripe_webhook_events', {
  id: serial('id').primaryKey(),
  eventId: varchar('event_id', { length: 255 }).notNull().unique(),
  eventType: varchar('event_type', { length: 120 }).notNull(),
  processedAt: timestamp('processed_at').defaultNow().notNull(),
});

export type UserRow = typeof users.$inferSelect;
export type CustomerRow = typeof customers.$inferSelect;
export type VehicleRow = typeof vehicles.$inferSelect;
export type PricingSettingsRow = typeof pricingSettings.$inferSelect;
export type BookingRow = typeof bookings.$inferSelect;
export type QuotationRow = typeof quotations.$inferSelect;
export type VehicleAvailabilityRow = typeof vehicleAvailability.$inferSelect;
export type EmailLogRow = typeof emailLogs.$inferSelect;
export type PaymentRow = typeof payments.$inferSelect;
export type PaymentRefundRow = typeof paymentRefunds.$inferSelect;
