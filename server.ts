import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import express, { type NextFunction, type Request, type Response } from 'express';
import { createServer as createViteServer } from 'vite';
import { and, count, desc, eq, ne } from 'drizzle-orm';
import { z } from 'zod';
import {
  db,
  bookings,
  customers,
  emailLogs,
  paymentRefunds,
  payments,
  pricingSettings,
  quotations,
  users,
  vehicleAvailability,
  vehicles,
  checkMysqlHealth,
  closeDatabasePool,
  parseJsonObject,
  parseJsonStringArray,
} from './src/db/index.ts';
import type {
  BookingRow,
  CustomerRow,
  EmailLogRow,
  PricingSettingsRow,
  VehicleRow,
} from './src/db/mysql-schema.ts';
import { ensureDatabaseBootstrapped, hashPassword, verifyPassword } from './src/db/seed.ts';
import {
  createOwnerToken,
  requireOwnerAuth,
  type AuthenticatedRequest,
} from './src/middleware/auth.ts';
import { generateQuotationPdfBuffer } from './src/server/pdfGenerator.ts';
import { sendQuotationEmail } from './src/server/emailService.ts';
import {
  createOrReuseCheckoutSession,
  createOrReusePaymentIntent,
  formatPaymentMethodLabel,
  getLatestPaymentForBooking,
  getStripePublicConfig,
  issueAdminRefund,
  mapPaymentRow,
  processStripeWebhookEvent,
  verifyAuthoritativePaymentStatus,
} from './src/server/stripeService.ts';
import {
  calculateQuotationPrice,
  generateQuotationReference,
  hasDateRangeOverlap,
} from './src/utils/pricing.ts';
import {
  buildRobotsTxt,
  buildSitemapXml,
  isSafeAssetUrl,
  normalizeBaseUrl,
} from './src/utils/seo.ts';
import type {
  DowntimePricingMode,
  Language,
  ObservatorioScenario,
  ObservatorioTier,
  PaymentStatus,
  PricingSettings,
  QuotationSnapshot,
  TourPackage,
  TripType,
  Vehicle,
  VehiclePricingMode,
  WheelchairSurchargeBase,
} from './src/types/booking.ts';

const PORT = Number(process.env['PORT'] || 3000);
const PUBLIC_ASSETS_DIR = path.resolve(process.cwd(), 'public', 'assets');
const UPLOADS_DIR = path.resolve(process.cwd(), 'public', 'uploads');

function createRateLimiter(windowMs: number, maxRequests: number) {
  const hits = new Map<string, { count: number; resetAt: number }>();
  return (req: Request, res: Response, next: NextFunction) => {
    const now = Date.now();
    if (hits.size > 2000) {
      for (const [key, entry] of hits) {
        if (now >= entry.resetAt) hits.delete(key);
      }
    }
    const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
    const record = hits.get(clientIp);
    if (record && now < record.resetAt) {
      if (record.count >= maxRequests) {
        res.status(429).json({
          error: 'Too many requests. Please wait a moment and try again.',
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

function resolveSiteOrigin(req: Request): string {
  const configured = process.env['APP_URL']?.trim();
  if (configured) return normalizeBaseUrl(configured);
  const proto = req.headers['x-forwarded-proto']?.toString().split(',')[0]?.trim() || req.protocol || 'https';
  const host = req.headers['x-forwarded-host']?.toString().split(',')[0]?.trim() || req.get('host') || 'autocaresrehene.com';
  return normalizeBaseUrl(`${proto}://${host}`);
}

const COMPRESSIBLE_CONTENT_TYPE = /^(?:text\/|application\/(?:json|javascript|xml|xhtml\+xml)|image\/svg\+xml)/i;

function compressionMiddleware(req: Request, res: Response, next: NextFunction): void {
  const acceptEncoding = String(req.headers['accept-encoding'] || '');
  const encoding: 'br' | 'gzip' | null = acceptEncoding.includes('br')
    ? 'br'
    : acceptEncoding.includes('gzip')
      ? 'gzip'
      : null;

  if (!encoding || req.method === 'HEAD') {
    next();
    return;
  }

  const originalSend = res.send.bind(res);
  res.send = function patchedSend(body?: unknown): Response {
    if (res.headersSent || res.getHeader('Content-Encoding')) {
      return originalSend(body);
    }

    const contentType = String(res.getHeader('Content-Type') || '');
    const buffer =
      Buffer.isBuffer(body)
        ? body
        : typeof body === 'string'
          ? Buffer.from(body, 'utf8')
          : null;

    if (!buffer || buffer.length < 1024 || !COMPRESSIBLE_CONTENT_TYPE.test(contentType)) {
      return originalSend(body);
    }

    try {
      const compressed =
        encoding === 'br'
          ? zlib.brotliCompressSync(buffer, {
              params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 4 },
            })
          : zlib.gzipSync(buffer, { level: 6 });

      res.setHeader('Content-Encoding', encoding);
      res.setHeader('Vary', 'Accept-Encoding');
      res.setHeader('Content-Length', String(compressed.length));
      return originalSend(compressed);
    } catch {
      return originalSend(body);
    }
  };

  next();
}

function mapVehicle(row: VehicleRow): Vehicle {
  const parsedPhotos = parseJsonStringArray(row.photos);
  const pricingMode: VehiclePricingMode =
    row.pricingMode === 'mixed' || row.pricingMode === 'per_hour' ? row.pricingMode : 'per_km';
  const downtimePricingMode: DowntimePricingMode | null =
    row.downtimePricingMode === 'fixed' || row.downtimePricingMode === 'per_idle_day'
      ? row.downtimePricingMode
      : null;
  const wheelchairSurchargeBase: WheelchairSurchargeBase =
    row.wheelchairSurchargeBase === 'total' ? 'total' : 'base_only';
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
    oneWayRatePerKm: row.oneWayRatePerKm !== null && row.oneWayRatePerKm !== undefined ? Number(row.oneWayRatePerKm) : null,
    returnRatePerKm: row.returnRatePerKm !== null && row.returnRatePerKm !== undefined ? Number(row.returnRatePerKm) : null,
    hourlyRate: row.hourlyRate !== null && row.hourlyRate !== undefined ? Number(row.hourlyRate) : null,
    mixedHourlyRate: row.mixedHourlyRate !== null && row.mixedHourlyRate !== undefined ? Number(row.mixedHourlyRate) : null,
    mixedKmRate: row.mixedKmRate !== null && row.mixedKmRate !== undefined ? Number(row.mixedKmRate) : null,
    downtimePricingMode,
    wheelchairSurchargePercent:
      row.wheelchairSurchargePercent !== null && row.wheelchairSurchargePercent !== undefined
        ? Number(row.wheelchairSurchargePercent)
        : 30,
    wheelchairSurchargeBase,
    extraSuitcaseFee:
      row.extraSuitcaseFee !== null && row.extraSuitcaseFee !== undefined
        ? Number(row.extraSuitcaseFee)
        : 5,
    marginPercent:
      row.marginPercent !== null && row.marginPercent !== undefined ? Number(row.marginPercent) : 0,
    vatPercent:
      row.vatPercent !== null && row.vatPercent !== undefined ? Number(row.vatPercent) : 0,
    tollsAndParking:
      row.tollsAndParking !== null && row.tollsAndParking !== undefined
        ? Number(row.tollsAndParking)
        : 0,
    observatorioTier: (row.observatorioTier as ObservatorioTier | null) ?? null,
    observatorioScenario: (row.observatorioScenario as ObservatorioScenario | null) ?? null,
    enabled: Boolean(row.enabled),
    sortOrder: row.sortOrder,
  };
}

function mapPricing(row: PricingSettingsRow): PricingSettings {
  return {
    id: row.id,
    oneWayRatePerKm: Number(row.oneWayRatePerKm),
    returnRatePerKm: Number(row.returnRatePerKm),
    defaultDowntimeFee: Number(row.defaultDowntimeFee),
    downtimePricingMode:
      row.downtimePricingMode === 'per_idle_day' ? 'per_idle_day' : 'fixed',
    valenciaHalfDayDurationHours: row.valenciaHalfDayDurationHours,
    valenciaHalfDayPrice: Number(row.valenciaHalfDayPrice),
    valenciaFullDayDurationHours: row.valenciaFullDayDurationHours,
    valenciaFullDayPrice: Number(row.valenciaFullDayPrice),
    depotEnabled: row.depotEnabled !== undefined && row.depotEnabled !== null ? Boolean(row.depotEnabled) : true,
    depotAddress: row.depotAddress || 'Parking - Valencia',
    depotLat: row.depotLat !== null && row.depotLat !== undefined ? Number(row.depotLat) : 39.440861,
    depotLng: row.depotLng !== null && row.depotLng !== undefined ? Number(row.depotLng) : -0.424505,
    oneWayDeadheadOutbound:
      row.oneWayDeadheadOutbound !== undefined && row.oneWayDeadheadOutbound !== null
        ? Boolean(row.oneWayDeadheadOutbound)
        : true,
    oneWayDeadheadReturn: Boolean(row.oneWayDeadheadReturn),
    returnDeadheadOutbound:
      row.returnDeadheadOutbound !== undefined && row.returnDeadheadOutbound !== null
        ? Boolean(row.returnDeadheadOutbound)
        : true,
    returnDeadheadReturn: Boolean(row.returnDeadheadReturn),
  };
}

function safeToIsoString(val: any): string {
  if (!val) return new Date().toISOString();
  if (val instanceof Date) return val.toISOString();
  try {
    const d = new Date(val);
    if (!isNaN(d.getTime())) return d.toISOString();
  } catch {}
  return new Date().toISOString();
}

function mapBookingRow(
  b: BookingRow,
  customer?: CustomerRow,
  vehicle?: VehicleRow,
  logs?: EmailLogRow[]
) {
  return {
    id: b.id,
    reference: b.reference,
    customerId: b.customerId,
    vehicleId: b.vehicleId,
    tripType: b.tripType as TripType,
    tourPackage: (b.tourPackage as TourPackage | null) ?? null,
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
    pricingMode: (b.pricingMode === 'mixed' || b.pricingMode === 'per_hour' ? b.pricingMode : 'per_km') as VehiclePricingMode,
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
    paymentStatus: (b.paymentStatus as PaymentStatus) || 'unpaid',
    comments: b.comments ?? null,
    language: (b.language as Language) || 'es',
    routePolyline: b.routePolyline ?? null,
    createdAt: safeToIsoString(b.createdAt),
    updatedAt: safeToIsoString(b.updatedAt),
    customer: customer
      ? {
          id: customer.id,
          fullName: customer.fullName,
          email: customer.email,
          phone: customer.phone,
          companyName: customer.companyName ?? null,
          preferredLanguage: (customer.preferredLanguage as Language) || 'es',
        }
      : undefined,
    vehicle: vehicle ? mapVehicle(vehicle) : undefined,
    emailLogs: logs?.map((l) => ({
      id: l.id,
      bookingId: l.bookingId,
      quotationReference: l.quotationReference,
      recipientEmail: l.recipientEmail,
      subject: l.subject,
      status: l.status,
      errorMessage: l.errorMessage ?? null,
      sentAt: safeToIsoString(l.sentAt),
    })),
  };
}

function buildSnapshotFromEntities(
  b: BookingRow,
  customer: Pick<CustomerRow, 'fullName' | 'email' | 'phone' | 'companyName'>,
  vehicle: Pick<VehicleRow, 'id' | 'name' | 'category' | 'seats'> & Partial<Pick<VehicleRow, 'downtimePricingMode' | 'wheelchairSurchargeBase' | 'wheelchairSurchargePercent' | 'extraSuitcaseFee'>>,
  pricing: PricingSettings
): QuotationSnapshot {
  const wcCount = Math.max(0, Number(b.wheelchairCount || 0));
  const scCount = Math.max(0, Number(b.extraSuitcaseCount || 0));
  const wcPercent = Number(b.wheelchairSurchargePercent ?? vehicle.wheelchairSurchargePercent ?? 30);
  const wcBase: WheelchairSurchargeBase = vehicle.wheelchairSurchargeBase === 'total' ? 'total' : 'base_only';
  const baseForWc = b.tripType === 'valencia_tour' ? Number(b.fixedTourPrice || b.basePrice || 0) : Number(b.basePrice || 0);
  const wcTarget = wcBase === 'total' ? baseForWc + Number(b.downtimeCharge || 0) : baseForWc;
  // Strictly flat % once per booking (1, 5, or 20 users = same %)
  const storedWcSurcharge = Number(b.wheelchairSurcharge || 0);
  const wheelchairSurcharge =
    wcCount > 0
      ? storedWcSurcharge > 0
        ? storedWcSurcharge
        : Math.round(wcTarget * (wcPercent / 100) * 100) / 100
      : 0;
  const extraSuitcaseFee = Number(b.extraSuitcaseFee ?? vehicle.extraSuitcaseFee ?? 5);
  const storedScCharge = Number(b.extraSuitcaseCharge || 0);
  const extraSuitcaseCharge =
    scCount > 0
      ? storedScCharge > 0
        ? storedScCharge
        : Math.round(scCount * extraSuitcaseFee * 100) / 100
      : 0;
  const pricingMode: VehiclePricingMode =
    b.pricingMode === 'mixed' || b.pricingMode === 'per_hour' ? b.pricingMode : 'per_km';
  const effectiveDowntimeMode: DowntimePricingMode =
    vehicle.downtimePricingMode === 'fixed' || vehicle.downtimePricingMode === 'per_idle_day'
      ? vehicle.downtimePricingMode
      : pricing.downtimePricingMode;
  return {
    reference: b.reference,
    quotationDate: safeToIsoString(b.createdAt).slice(0, 10),
    tripType: b.tripType as TripType,
    tourPackage: (b.tourPackage as TourPackage | null) ?? null,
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
      companyName: customer.companyName ?? null,
    },
    comments: b.comments ?? null,
    language: (b.language as Language) || 'es',
  };
}

function normalizeQuotationSnapshot(s: any): QuotationSnapshot {
  const c = s?.customer || {};
  return {
    reference: s?.reference || 'AR-GENERAL',
    quotationDate: s?.quotationDate || new Date().toISOString().slice(0, 10),
    tripType: s?.tripType || 'one_way',
    tourPackage: s?.tourPackage || null,
    tourDurationHours: s?.tourDurationHours || null,
    departureLocation: s?.departureLocation || 'Departure',
    destination: s?.destination || 'Destination',
    intermediateStops: Array.isArray(s?.intermediateStops) ? s.intermediateStops : [],
    outboundDate: s?.outboundDate || new Date().toISOString().slice(0, 10),
    outboundTime: s?.outboundTime || '09:00',
    returnDate: s?.returnDate || null,
    returnTime: s?.returnTime || null,
    passengers: Number(s?.passengers || 1),
    luggageCount: Number(s?.luggageCount || 0),
    wheelchairCount: Number(s?.wheelchairCount || 0),
    extraSuitcaseCount: Number(s?.extraSuitcaseCount || 0),
    wheelchairSurchargePercent: Number(s?.wheelchairSurchargePercent ?? 30),
    wheelchairSurchargeBase: s?.wheelchairSurchargeBase === 'total' ? 'total' : 'base_only',
    wheelchairSurcharge: Number(s?.wheelchairSurcharge || 0),
    extraSuitcaseFee: Number(s?.extraSuitcaseFee ?? 5),
    extraSuitcaseCharge: Number(s?.extraSuitcaseCharge || 0),
    vehicleName: s?.vehicleName || 'Coach',
    vehicleCategory: s?.vehicleCategory || 'Touring Coach',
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
    pricingMode: s?.pricingMode === 'mixed' || s?.pricingMode === 'per_hour' ? s.pricingMode : 'per_km',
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
    downtimePricingMode: s?.downtimePricingMode || 'fixed',
    fixedTourPrice: s?.fixedTourPrice !== null && s?.fixedTourPrice !== undefined ? Number(s.fixedTourPrice) : null,
    totalAmount: Number(s?.totalAmount || 0),
    currency: s?.currency || 'EUR',
    customer: {
      fullName: c.fullName || 'Valued Client',
      email: c.email || 'info@autocaresrehene.com',
      phone: c.phone || '+34692380185',
      companyName: c.companyName || null,
    },
    comments: s?.comments || null,
    language: s?.language || 'es',
  };
}

async function resolveQuotationSnapshotAndStatus(ref: string): Promise<{ snapshot: QuotationSnapshot; status: string } | null> {
  try {
    const [booking] = await db
      .select()
      .from(bookings)
      .where(eq(bookings.reference, ref))
      .limit(1);

    if (!booking) {
      const [quotationRow] = await db
        .select()
        .from(quotations)
        .where(eq(quotations.reference, ref))
        .limit(1);
      if (quotationRow && quotationRow.snapshot) {
        const parsed = parseJsonObject(quotationRow.snapshot);
        if (parsed) {
          return { snapshot: normalizeQuotationSnapshot(parsed), status: 'new' };
        }
      }
      return null;
    }

    const [customer] = await db
      .select()
      .from(customers)
      .where(eq(customers.id, booking.customerId))
      .limit(1);
    let [vehicle] = await db
      .select()
      .from(vehicles)
      .where(eq(vehicles.id, booking.vehicleId))
      .limit(1);

    if (!vehicle || Number(vehicle.seats) < Number(booking.passengers)) {
      const allEnabled = await db
        .select()
        .from(vehicles)
        .where(eq(vehicles.enabled, true));
      const fitting = allEnabled
        .filter((v) => Number(v.seats) >= Number(booking.passengers))
        .sort((a, b) => Number(a.seats) - Number(b.seats));
      if (fitting.length > 0) {
        vehicle = fitting[0];
      }
    }
    const [pricingRow] = await db.select().from(pricingSettings).limit(1);

    const pricing = pricingRow
      ? mapPricing(pricingRow)
      : {
          id: 1,
          oneWayRatePerKm: 3.0,
          returnRatePerKm: 1.5,
          defaultDowntimeFee: 400.0,
          downtimePricingMode: 'fixed' as const,
          valenciaHalfDayDurationHours: 5,
          valenciaHalfDayPrice: 500.0,
          valenciaFullDayDurationHours: 10,
          valenciaFullDayPrice: 1000.0,
          depotEnabled: true,
          depotAddress: 'Parking - Valencia',
          depotLat: 39.440861,
          depotLng: -0.424505,
          oneWayDeadheadOutbound: true,
          oneWayDeadheadReturn: false,
          returnDeadheadOutbound: true,
          returnDeadheadReturn: false,
        };

    const rawSnap = buildSnapshotFromEntities(
      booking,
      customer || { fullName: 'Valued Client', email: 'info@autocaresrehene.com', phone: '+34692380185', companyName: null },
      vehicle || { id: booking.vehicleId, name: 'Coach', category: 'Touring Coach', seats: 50 },
      pricing
    );
    const snapshot = normalizeQuotationSnapshot(rawSnap);

    return { snapshot, status: booking.status };
  } catch (err) {
    console.error('resolveQuotationSnapshotAndStatus error:', err);
    return null;
  }
}

async function resolveOwnerNotificationEmail(): Promise<string | null> {
  const envEmail = process.env['OWNER_NOTIFICATION_EMAIL']?.trim().toLowerCase();
  if (envEmail && z.string().email().safeParse(envEmail).success) {
    return envEmail;
  }
  const [ownerRow] = await db
    .select({ email: users.email })
    .from(users)
    .where(eq(users.role, 'owner'))
    .limit(1);
  return ownerRow?.email?.trim().toLowerCase() || null;
}

const createBookingSchema = z.object({
  tripType: z.enum(['one_way', 'return', 'valencia_tour']),
  tourPackage: z.enum(['half_day', 'full_day']).nullable().optional(),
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
  outboundDistanceKm: z.number().min(0).max(20000).default(0),
  returnDistanceKm: z.number().min(0).max(20000).optional(),
  durationMinutes: z.number().min(0).max(20000).optional(),
  deadheadOutboundKm: z.number().min(0).max(10000).default(0),
  deadheadReturnKm: z.number().min(0).max(10000).default(0),
  deadheadDurationMinutes: z.number().min(0).max(20000).optional(),
  routePolyline: z.string().max(100000).nullable().optional(),
  language: z.enum(['en', 'fr', 'es']).default('es'),
  customer: z.object({
    fullName: z.string().trim().min(2).max(150),
    email: z.string().trim().email().max(200),
    phone: z.string().trim().min(6).max(50),
    companyName: z.string().trim().max(150).nullable().optional(),
  }),
  comments: z.string().trim().max(2000).nullable().optional(),
});

const pricingUpdateSchema = z.object({
  oneWayRatePerKm: z.number().min(0.1).max(100),
  returnRatePerKm: z.number().min(0.1).max(100),
  defaultDowntimeFee: z.number().min(0).max(50000),
  downtimePricingMode: z.enum(['fixed', 'per_idle_day']),
  valenciaHalfDayDurationHours: z.number().int().min(1).max(24),
  valenciaHalfDayPrice: z.number().min(1).max(50000),
  valenciaFullDayDurationHours: z.number().int().min(1).max(24),
  valenciaFullDayPrice: z.number().min(1).max(50000),
  depotEnabled: z.boolean().default(true),
  depotAddress: z.string().trim().min(2).max(500).default('Parking - Valencia'),
  depotLat: z.number().min(-90).max(90).nullable().optional(),
  depotLng: z.number().min(-180).max(180).nullable().optional(),
  oneWayDeadheadOutbound: z.boolean().default(true),
  oneWayDeadheadReturn: z.boolean().default(false),
  returnDeadheadOutbound: z.boolean().default(true),
  returnDeadheadReturn: z.boolean().default(false),
});

const safeAssetUrlSchema = z
  .string()
  .trim()
  .min(1)
  .max(500)
  .refine(isSafeAssetUrl, { message: 'Image URL must be a valid relative path or https URL.' });

const vehicleUpsertSchema = z.object({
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
  downtimeFee: z.number().min(0).max(50000).default(400),
  pricingMode: z.enum(['per_km', 'mixed', 'per_hour']).default('per_km'),
  oneWayRatePerKm: z.number().min(0).max(100).nullable().optional(),
  returnRatePerKm: z.number().min(0).max(100).nullable().optional(),
  hourlyRate: z.number().min(0).max(5000).nullable().optional(),
  mixedHourlyRate: z.number().min(0).max(5000).nullable().optional(),
  mixedKmRate: z.number().min(0).max(100).nullable().optional(),
  downtimePricingMode: z.enum(['fixed', 'per_idle_day']).nullable().optional(),
  wheelchairSurchargePercent: z.number().min(0).max(200).default(30),
  wheelchairSurchargeBase: z.enum(['base_only', 'total']).default('base_only'),
  extraSuitcaseFee: z.number().min(0).max(500).default(5),
  marginPercent: z.number().min(0).max(200).default(0),
  vatPercent: z.number().min(0).max(50).default(0),
  tollsAndParking: z.number().min(0).max(50000).default(0),
  observatorioTier: z.enum(['over_55', '39_55', '26_38', '10_25', 'custom']).nullable().optional(),
  observatorioScenario: z.enum(['bajo', 'media', 'alto', 'custom']).nullable().optional(),
  enabled: z.boolean().default(true),
  sortOrder: z.number().int().min(0).max(1000).optional(),
});

const bookingPatchSchema = z.object({
  status: z
    .enum(['new', 'pending', 'quotation_sent', 'confirmed', 'completed', 'cancelled'])
    .optional(),
  vehicleId: z.number().int().positive().optional(),
  departureLocation: z.string().trim().min(2).max(300).optional(),
  destination: z.string().trim().min(2).max(300).optional(),
  outboundDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  outboundTime: z.string().regex(/^\d{2}:\d{2}$/).optional(),
  returnDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional(),
  returnTime: z.string().regex(/^\d{2}:\d{2}$/).nullable().optional(),
  passengers: z.number().int().min(1).max(200).optional(),
  luggageCount: z.number().int().min(0).max(500).optional(),
  outboundDistanceKm: z.number().min(0).max(20000).optional(),
  returnDistanceKm: z.number().min(0).max(20000).optional(),
  downtimeOverride: z.number().min(0).max(50000).nullable().optional(),
  tollsAndParking: z.number().min(0).max(50000).nullable().optional(),
  totalAmountOverride: z.number().min(0).max(500000).nullable().optional(),
  comments: z.string().trim().max(2000).nullable().optional(),
});

const availabilityBlockSchema = z.object({
  vehicleId: z.number().int().positive(),
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  reason: z.enum(['manual_block', 'maintenance']).default('manual_block'),
  notes: z.string().trim().max(500).nullable().optional(),
});

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  // Baseline security & performance response headers (iframe-safe)
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=(self)');
    res.setHeader('Cross-Origin-Opener-Policy', 'same-origin-allow-popups');
    next();
  });

  app.use(compressionMiddleware);

  // CRITICAL: Mount Stripe webhook with RAW body BEFORE express.json() so HMAC signature verification works.
  app.post(
    '/api/stripe/webhook',
    express.raw({ type: 'application/json', limit: '2mb' }),
    async (req, res) => {
      try {
        await ensureDatabaseBootstrapped();
        const sig = req.headers['stripe-signature'];
        const rawBody = Buffer.isBuffer(req.body)
          ? req.body
          : Buffer.from(typeof req.body === 'string' ? req.body : JSON.stringify(req.body || ''));
        const result = await processStripeWebhookEvent({
          rawBody,
          signature: typeof sig === 'string' ? sig : undefined,
          siteOrigin: resolveSiteOrigin(req),
          resolveSnapshot: resolveQuotationSnapshotAndStatus,
          resolveOwnerEmail: resolveOwnerNotificationEmail,
        });
        res.status(200).json(result);
      } catch (err) {
        const status = (err as { statusCode?: number })?.statusCode || 400;
        console.error('[stripe/webhook] Rejected event:', err instanceof Error ? err.message : err);
        res.status(status).json({
          error: err instanceof Error ? err.message : 'Webhook signature verification failed.',
        });
      }
    }
  );

  app.use(express.json({ limit: '15mb' }));

  const bookingRateLimit = createRateLimiter(15 * 60 * 1000, 20);
  const emailRateLimit = createRateLimiter(15 * 60 * 1000, 15);

  // Ensure uploads dir exists
  if (!fs.existsSync(UPLOADS_DIR)) {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  }

  // Technical SEO endpoints: robots.txt & sitemap.xml
  app.get('/robots.txt', (req, res) => {
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.send(buildRobotsTxt(resolveSiteOrigin(req)));
  });

  app.get('/sitemap.xml', (req, res) => {
    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.send(buildSitemapXml(resolveSiteOrigin(req)));
  });

  // Transparent WebP content negotiation for fleet JPEGs & PNG logo (with original fallback)
  app.use('/assets', (req, res, next) => {
    if (
      (req.method === 'GET' || req.method === 'HEAD') &&
      String(req.headers['accept'] || '').includes('image/webp') &&
      /\.(?:jpe?g|png)$/i.test(req.path)
    ) {
      const cleanRel = req.path.replace(/^\/+/, '').replace(/\.(?:jpe?g|png)$/i, '.webp');
      const webpPath = path.resolve(PUBLIC_ASSETS_DIR, cleanRel);
      if (webpPath.startsWith(PUBLIC_ASSETS_DIR + path.sep) && fs.existsSync(webpPath)) {
        res.setHeader('Vary', 'Accept');
        res.setHeader('Content-Type', 'image/webp');
        res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
        res.sendFile(webpPath);
        return;
      }
    }
    next();
  });

  // Serve public assets with long-term browser caching
  app.use(
    '/assets',
    express.static(PUBLIC_ASSETS_DIR, {
      maxAge: '365d',
      immutable: true,
      etag: true,
    })
  );
  app.use(
    '/uploads',
    express.static(UPLOADS_DIR, {
      maxAge: '365d',
      immutable: true,
      etag: true,
    })
  );

  // Production health check (verifies live MySQL connectivity without exposing secrets)
  app.get('/api/health', async (_req, res) => {
    const health = await checkMysqlHealth();
    res.status(health.ok ? 200 : 503).json({
      status: health.ok ? 'ok' : 'degraded',
      database: health.ok ? 'mysql_connected' : 'mysql_unavailable',
      ...(health.code ? { code: health.code } : {}),
      ...(health.missingEnv ? { missingEnv: health.missingEnv } : {}),
      timestamp: new Date().toISOString(),
    });
  });

  // Lazy DB bootstrap middleware for API routes
  app.use('/api', async (_req, res, next) => {
    try {
      await ensureDatabaseBootstrapped();
      next();
    } catch (err) {
      console.error('Database bootstrap failed:', err);
      res.status(503).json({ error: 'Database service temporarily unavailable.' });
    }
  });

  // =========================================================================
  // PUBLIC CUSTOMER API
  // =========================================================================

  app.get('/api/bootstrap', async (_req, res) => {
    try {
      const [pricingRow] = await db.select().from(pricingSettings).limit(1);
      const vehicleRows = await db
        .select()
        .from(vehicles)
        .where(eq(vehicles.enabled, true));
      const blockRows = await db.select().from(vehicleAvailability);

      res.setHeader('Cache-Control', 'public, max-age=30, stale-while-revalidate=120');
      res.json({
        pricing: mapPricing(pricingRow),
        vehicles: vehicleRows
          .map(mapVehicle)
          .sort((a: any, b: any) => a.seats - b.seats || a.sortOrder - b.sortOrder),
        availabilityBlocks: blockRows.map((b: any) => ({
          id: b.id,
          vehicleId: b.vehicleId,
          startDate: b.startDate,
          endDate: b.endDate,
          reason: b.reason,
          bookingId: b.bookingId ?? null,
          notes: null,
        })),
      });
    } catch (err) {
      console.error('GET /api/bootstrap failed:', err);
      res.status(500).json({ error: 'Failed to load fleet and pricing configuration.' });
    }
  });

  app.post('/api/bookings', bookingRateLimit, async (req, res) => {
    try {
      const parsed = createBookingSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({
          error: 'Invalid booking information.',
          details: parsed.error.flatten().fieldErrors,
        });
        return;
      }

      const data = parsed.data;
      if (data.tripType !== 'valencia_tour' && (!data.destination || data.destination.length < 2)) {
        res.status(400).json({ error: 'Destination is required for point-to-point trips.' });
        return;
      }
      if (data.tripType !== 'valencia_tour' && data.outboundDistanceKm <= 0) {
        res.status(400).json({
          error: 'Valid road driving distance calculated by Google Maps is required.',
        });
        return;
      }
      if (data.tripType === 'return') {
        if (!data.returnDate) {
          res.status(400).json({ error: 'Return date is required for return trips.' });
          return;
        }
        if (data.returnDate < data.outboundDate) {
          res.status(400).json({ error: 'Return date cannot be earlier than departure date.' });
          return;
        }
      }

      let [vehicle] = await db
        .select()
        .from(vehicles)
        .where(and(eq(vehicles.id, data.vehicleId), eq(vehicles.enabled, true)))
        .limit(1);

      if (!vehicle || Number(vehicle.seats) < Number(data.passengers)) {
        const allEnabledVehicles = await db
          .select()
          .from(vehicles)
          .where(eq(vehicles.enabled, true));
        const fitting = allEnabledVehicles
          .filter((v) => Number(v.seats) >= Number(data.passengers))
          .sort((a, b) => Number(a.seats) - Number(b.seats));
        if (fitting.length > 0) {
          vehicle = fitting[0];
        } else if (!vehicle) {
          res.status(404).json({ error: 'Selected coach is not available.' });
          return;
        }
      }

      // Prevent double booking against existing vehicle_availability blocks
      const spanEnd =
        data.tripType === 'return' && data.returnDate ? data.returnDate : data.outboundDate;
      const existingBlocks = await db
        .select()
        .from(vehicleAvailability)
        .where(eq(vehicleAvailability.vehicleId, vehicle.id));
      const hasConflict = existingBlocks.some((blk) =>
        hasDateRangeOverlap(data.outboundDate, spanEnd, blk.startDate, blk.endDate)
      );
      if (hasConflict) {
        res.status(409).json({
          error:
            'This coach is already reserved or unavailable for the selected dates. Please choose another coach.',
        });
        return;
      }

      const [pricingRow] = await db.select().from(pricingSettings).limit(1);
      const pricing = pricingRow
        ? mapPricing(pricingRow)
        : {
            id: 1,
            oneWayRatePerKm: 3.00,
            returnRatePerKm: 1.50,
            defaultDowntimeFee: 400.00,
            downtimePricingMode: 'fixed' as const,
            valenciaHalfDayDurationHours: 5,
            valenciaHalfDayPrice: 500.00,
            valenciaFullDayDurationHours: 10,
            valenciaFullDayPrice: 1000.00,
            depotEnabled: true,
            depotAddress: 'Parking - Valencia',
            depotLat: 39.440861,
            depotLng: -0.424505,
            oneWayDeadheadOutbound: true,
            oneWayDeadheadReturn: false,
            returnDeadheadOutbound: true,
            returnDeadheadReturn: false,
          };

      const mappedVehicle = mapVehicle(vehicle);
      const calcDeadheadOut =
        pricing.depotEnabled &&
        (data.tripType === 'return' ? pricing.returnDeadheadOutbound : pricing.oneWayDeadheadOutbound)
          ? data.deadheadOutboundKm
          : 0;
      const calcDeadheadRet =
        pricing.depotEnabled &&
        (data.tripType === 'return' ? pricing.returnDeadheadReturn : pricing.oneWayDeadheadReturn)
          ? data.deadheadReturnKm
          : 0;
      const calc = calculateQuotationPrice({
        tripType: data.tripType,
        outboundDistanceKm: data.outboundDistanceKm,
        returnDistanceKm:
          data.tripType === 'return'
            ? data.returnDistanceKm ?? data.outboundDistanceKm
            : 0,
        deadheadOutboundKm: calcDeadheadOut,
        deadheadReturnKm: calcDeadheadRet,
        deadheadDurationHours:
          (calcDeadheadOut > 0 || calcDeadheadRet > 0) &&
          data.deadheadDurationMinutes &&
          data.deadheadDurationMinutes > 0
            ? data.deadheadDurationMinutes / 60
            : undefined,
        durationHours:
          data.durationMinutes && data.durationMinutes > 0
            ? data.durationMinutes / 60
            : undefined,
        outboundDate: data.outboundDate,
        returnDate: data.tripType === 'return' ? data.returnDate : null,
        tourPackage: data.tripType === 'valencia_tour' ? data.tourPackage ?? 'half_day' : null,
        wheelchairCount: data.wheelchairCount,
        extraSuitcaseCount: data.extraSuitcaseCount,
        pricing,
        vehicle: mappedVehicle,
        vehicleDowntimeFee: mappedVehicle.downtimeFee,
      });

      const normalizedEmail = data.customer.email.toLowerCase();
      const reference = generateQuotationReference();
      const destinationValue =
        data.tripType === 'valencia_tour'
          ? data.destination?.trim() || 'Valencia City Tour'
          : data.destination || '';

      // Atomic MySQL transaction: upsert customer -> insert booking -> insert quotation snapshot
      const { customer, booking, snapshot } = await db.transaction(async (tx) => {
        const [existingCustomer] = await tx
          .select()
          .from(customers)
          .where(eq(customers.email, normalizedEmail))
          .limit(1);

        let customerId: number;
        if (existingCustomer) {
          customerId = existingCustomer.id;
          await tx
            .update(customers)
            .set({
              fullName: data.customer.fullName,
              phone: data.customer.phone,
              companyName: data.customer.companyName || null,
              preferredLanguage: data.language,
            })
            .where(eq(customers.id, customerId));
        } else {
          const [custInsert] = await tx.insert(customers).values({
            fullName: data.customer.fullName,
            email: normalizedEmail,
            phone: data.customer.phone,
            companyName: data.customer.companyName || null,
            preferredLanguage: data.language,
          });
          customerId = Number(custInsert.insertId);
        }

        const [savedCustomer] = await tx
          .select()
          .from(customers)
          .where(eq(customers.id, customerId))
          .limit(1);
        if (!savedCustomer) {
          throw new Error('Failed to retrieve customer record after save.');
        }

        const [bookingInsert] = await tx.insert(bookings).values({
          reference,
          customerId: savedCustomer.id,
          vehicleId: vehicle.id,
          tripType: data.tripType,
          tourPackage: data.tripType === 'valencia_tour' ? data.tourPackage ?? 'half_day' : null,
          departureLocation: data.departureLocation,
          destination: destinationValue,
          intermediateStops: JSON.stringify(data.intermediateStops),
          outboundDate: data.outboundDate,
          outboundTime: data.outboundTime,
          returnDate: data.tripType === 'return' ? data.returnDate ?? null : null,
          returnTime: data.tripType === 'return' ? data.returnTime ?? null : null,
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
          fixedTourPrice:
            calc.fixedTourPrice !== null ? calc.fixedTourPrice.toFixed(2) : null,
          tourDurationHours: calc.tourDurationHours,
          totalAmount: calc.totalAmount.toFixed(2),
          currency: 'EUR',
          status: 'new',
          comments: data.comments || null,
          language: data.language,
          routePolyline: data.routePolyline || null,
        });

        const bookingId = Number(bookingInsert.insertId);
        const [savedBooking] = await tx
          .select()
          .from(bookings)
          .where(eq(bookings.id, bookingId))
          .limit(1);
        if (!savedBooking) {
          throw new Error('Failed to retrieve booking record after save.');
        }

        const builtSnapshot = buildSnapshotFromEntities(savedBooking, savedCustomer, vehicle, pricing);

        await tx.insert(quotations).values({
          bookingId: savedBooking.id,
          reference: savedBooking.reference,
          version: 1,
          snapshot: JSON.stringify(builtSnapshot),
          totalAmount: calc.totalAmount.toFixed(2),
          currency: 'EUR',
          language: data.language,
        });

        return { customer: savedCustomer, booking: savedBooking, snapshot: builtSnapshot };
      });

      // Automatically send the quotation PDF by email to both the customer and the owner
      let emailDelivery: {
        status: 'sent' | 'queued_no_smtp' | 'failed';
        recipientEmail: string;
        ownerCopyEmail: string | null;
        message: string;
      } | null = null;
      let finalBooking = booking;

      try {
        const ownerCopyEmail = await resolveOwnerNotificationEmail();
        const pdfBuffer = await generateQuotationPdfBuffer(snapshot);
        const result = await sendQuotationEmail(customer.email, snapshot, pdfBuffer, {
          ownerCopyEmail,
        });

        const loggedRecipients =
          ownerCopyEmail && ownerCopyEmail !== customer.email.toLowerCase()
            ? `${customer.email} (CC: ${ownerCopyEmail})`
            : customer.email;

        await db.insert(emailLogs).values({
          bookingId: booking.id,
          quotationReference: booking.reference,
          recipientEmail: loggedRecipients,
          subject: `AUTOCARES REHENE Quotation ${booking.reference}`,
          status: result.status,
          errorMessage: result.errorMessage ?? null,
        });

        if (result.status === 'sent' && booking.status === 'new') {
          await db
            .update(bookings)
            .set({ status: 'quotation_sent', updatedAt: new Date() })
            .where(eq(bookings.id, booking.id));
          const [sentUpdated] = await db
            .select()
            .from(bookings)
            .where(eq(bookings.id, booking.id))
            .limit(1);
          if (sentUpdated) finalBooking = sentUpdated;
        }

        emailDelivery = {
          status: result.status,
          recipientEmail: customer.email,
          ownerCopyEmail,
          message:
            result.errorMessage ||
            (ownerCopyEmail
              ? `Quotation sent to ${customer.email} and copied to ${ownerCopyEmail}.`
              : `Quotation sent to ${customer.email}.`),
        };
      } catch (emailErr) {
        console.error('Automatic quotation email dispatch failed:', emailErr);
      }

      res.status(201).json({
        reference: finalBooking.reference,
        booking: mapBookingRow(finalBooking, customer, vehicle),
        quotation: snapshot,
        emailDelivery,
      });
    } catch (err) {
      console.error('POST /api/bookings failed:', err);
      res.status(500).json({ error: 'Unable to save booking quotation. Please try again.' });
    }
  });

  app.get('/api/quotations/:reference', async (req, res) => {
    try {
      const ref = req.params.reference.trim();
      const resolved = await resolveQuotationSnapshotAndStatus(ref);
      if (!resolved) {
        res.status(404).json({ error: 'Quotation not found.' });
        return;
      }
      res.json({
        quotation: resolved.snapshot,
        status: resolved.status,
        paymentStatus: (await (async () => {
          const [bk] = await db
            .select({ id: bookings.id, paymentStatus: bookings.paymentStatus })
            .from(bookings)
            .where(eq(bookings.reference, ref))
            .limit(1);
          return bk?.paymentStatus || 'unpaid';
        })()),
      });
    } catch (err) {
      console.error('GET /api/quotations/:reference failed:', err);
      res.status(500).json({ error: 'Failed to load quotation.' });
    }
  });

  app.get('/api/quotations/:reference/pdf', async (req, res) => {
    try {
      const ref = req.params.reference.trim();
      const resolved = await resolveQuotationSnapshotAndStatus(ref);
      if (!resolved) {
        res.status(404).json({ error: 'Quotation not found.' });
        return;
      }
      const snapshot: QuotationSnapshot = { ...resolved.snapshot };
      const rawLangParam = String(req.query['lang'] ?? '').trim().toLowerCase().slice(0, 2);
      if (rawLangParam === 'en' || rawLangParam === 'fr' || rawLangParam === 'es') {
        snapshot.language = rawLangParam;
      }

      const pdfBuffer = await generateQuotationPdfBuffer(snapshot);
      const disposition = req.query['download'] === '1' ? 'attachment' : 'inline';
      const safeFileRef = ref.replace(/[^A-Za-z0-9_-]/g, '');

      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader(
        'Content-Disposition',
        `${disposition}; filename="AUTOCARES-REHENE-${safeFileRef}.pdf"`
      );
      res.setHeader('Cache-Control', 'no-store');
      res.send(pdfBuffer);
    } catch (err) {
      console.error('GET /api/quotations/:reference/pdf failed:', err);
      res.status(500).json({ error: 'Failed to generate quotation PDF.' });
    }
  });

  app.post('/api/quotations/:reference/email', emailRateLimit, async (req, res) => {
    try {
      const ref = req.params.reference.trim();
      const resolved = await resolveQuotationSnapshotAndStatus(ref);
      if (!resolved) {
        res.status(404).json({ error: 'Quotation not found.' });
        return;
      }
      const snapshot: QuotationSnapshot = { ...resolved.snapshot };

      const rawLangOverride = String(req.body?.language ?? '').trim().toLowerCase().slice(0, 2);
      if (rawLangOverride === 'en' || rawLangOverride === 'fr' || rawLangOverride === 'es') {
        snapshot.language = rawLangOverride;
      }

      const recipient =
        typeof req.body?.email === 'string' && z.string().email().safeParse(req.body.email).success
          ? req.body.email.trim().toLowerCase()
          : snapshot.customer.email;

      const ownerCopyEmail = await resolveOwnerNotificationEmail();
      const pdfBuffer = await generateQuotationPdfBuffer(snapshot);
      const result = await sendQuotationEmail(recipient, snapshot, pdfBuffer, {
        ownerCopyEmail,
      });

      const loggedRecipients =
        ownerCopyEmail && ownerCopyEmail !== recipient.toLowerCase()
          ? `${recipient} (CC: ${ownerCopyEmail})`
          : recipient;

      const [booking] = await db
        .select()
        .from(bookings)
        .where(eq(bookings.reference, ref))
        .limit(1);

      if (booking) {
        await db.insert(emailLogs).values({
          bookingId: booking.id,
          quotationReference: booking.reference,
          recipientEmail: loggedRecipients,
          subject: `AUTOCARES REHENE Quotation ${booking.reference}`,
          status: result.status,
          errorMessage: result.errorMessage ?? null,
        });

        if (result.status === 'sent' && booking.status === 'new') {
          await db
            .update(bookings)
            .set({ status: 'quotation_sent', updatedAt: new Date() })
            .where(eq(bookings.id, booking.id));
        }
      }

      res.json({
        status: result.status,
        recipientEmail: recipient,
        ownerCopyEmail,
        message:
          result.errorMessage ||
          (ownerCopyEmail && ownerCopyEmail !== recipient.toLowerCase()
            ? `Quotation email sent to ${recipient} (and copied to ${ownerCopyEmail}).`
            : 'Quotation email sent successfully.'),
      });
    } catch (err) {
      console.error('POST /api/quotations/:reference/email failed:', err);
      res.status(500).json({ error: 'Failed to process quotation email.' });
    }
  });

  // =========================================================================
  // STRIPE PAYMENTS API (PUBLIC CHECKOUT + AUTHORITATIVE VERIFICATION)
  // =========================================================================

  const paymentRateLimit = createRateLimiter(15 * 60 * 1000, 40);

  app.get('/api/payments/config', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json(getStripePublicConfig());
  });

  app.get('/api/payments/booking/:reference', async (req, res) => {
    try {
      const ref = req.params.reference.trim();
      const resolved = await resolveQuotationSnapshotAndStatus(ref);
      if (!resolved) {
        res.status(404).json({ error: 'Booking not found.' });
        return;
      }
      const [booking] = await db
        .select()
        .from(bookings)
        .where(eq(bookings.reference, ref))
        .limit(1);
      const payment = booking ? await getLatestPaymentForBooking(booking.id) : null;
      const latestEmails = booking
        ? await db
            .select()
            .from(emailLogs)
            .where(eq(emailLogs.bookingId, booking.id))
            .orderBy(desc(emailLogs.id))
            .limit(5)
        : [];
      res.setHeader('Cache-Control', 'no-store');
      res.json({
        booking: resolved.snapshot,
        bookingStatus: resolved.status,
        paymentStatus: (booking?.paymentStatus as PaymentStatus) || payment?.status || 'unpaid',
        payment,
        emailSent: latestEmails.some((e) => e.status === 'sent'),
        stripe: getStripePublicConfig(),
      });
    } catch (err) {
      console.error('GET /api/payments/booking/:reference failed:', err);
      res.status(500).json({ error: 'Failed to load booking payment details.' });
    }
  });

  const paymentInitSchema = z.object({
    reference: z.string().trim().min(4).max(80),
    acceptedTerms: z.boolean().refine((v) => v === true, {
      message: 'Please accept the Terms and Conditions before proceeding.',
    }),
    billingName: z.string().trim().max(200).nullable().optional(),
    billingEmail: z.string().trim().email().max(200).nullable().optional(),
    billingPhone: z.string().trim().max(60).nullable().optional(),
    billingAddress: z.string().trim().max(500).nullable().optional(),
  });

  app.post('/api/payments/create-checkout-session', paymentRateLimit, async (req, res) => {
    try {
      const parsed = paymentInitSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({
          error: parsed.error.issues[0]?.message || 'Invalid checkout request.',
        });
        return;
      }
      const result = await createOrReuseCheckoutSession({
        reference: parsed.data.reference,
        siteOrigin: resolveSiteOrigin(req),
        billingName: parsed.data.billingName,
        billingEmail: parsed.data.billingEmail,
        billingPhone: parsed.data.billingPhone,
        billingAddress: parsed.data.billingAddress,
      });
      res.json(result);
    } catch (err) {
      const status = (err as { statusCode?: number })?.statusCode || 500;
      console.error('POST /api/payments/create-checkout-session failed:', err);
      res.status(status).json({
        error: err instanceof Error ? err.message : 'Unable to start Stripe Checkout.',
      });
    }
  });

  app.post('/api/payments/create-intent', paymentRateLimit, async (req, res) => {
    try {
      const parsed = paymentInitSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({
          error: parsed.error.issues[0]?.message || 'Invalid payment request.',
        });
        return;
      }
      const result = await createOrReusePaymentIntent({
        reference: parsed.data.reference,
        billingName: parsed.data.billingName,
        billingEmail: parsed.data.billingEmail,
        billingPhone: parsed.data.billingPhone,
        billingAddress: parsed.data.billingAddress,
      });
      res.json(result);
    } catch (err) {
      const status = (err as { statusCode?: number })?.statusCode || 500;
      console.error('POST /api/payments/create-intent failed:', err);
      res.status(status).json({
        error: err instanceof Error ? err.message : 'Unable to initialize Stripe PaymentElement.',
      });
    }
  });

  app.get('/api/payments/verify', async (req, res) => {
    try {
      const ref = String(req.query['ref'] ?? '').trim();
      const sessionId = String(req.query['session_id'] ?? '').trim() || null;
      const paymentIntentId = String(req.query['payment_intent'] ?? '').trim() || null;
      if (!ref) {
        res.status(400).json({ error: 'Booking reference is required.' });
        return;
      }
      const verified = await verifyAuthoritativePaymentStatus({
        reference: ref,
        sessionId,
        paymentIntentId,
        siteOrigin: resolveSiteOrigin(req),
        resolveSnapshot: resolveQuotationSnapshotAndStatus,
        resolveOwnerEmail: resolveOwnerNotificationEmail,
      });
      const resolved = await resolveQuotationSnapshotAndStatus(ref);
      const [booking] = await db
        .select()
        .from(bookings)
        .where(eq(bookings.reference, ref))
        .limit(1);
      const latestEmails = booking
        ? await db
            .select()
            .from(emailLogs)
            .where(eq(emailLogs.bookingId, booking.id))
            .orderBy(desc(emailLogs.id))
            .limit(5)
        : [];
      res.setHeader('Cache-Control', 'no-store');
      res.json({
        booking: resolved?.snapshot || null,
        bookingStatus: resolved?.status || null,
        paymentStatus: verified.bookingPaymentStatus,
        payment: verified.payment,
        emailSent: latestEmails.some((e) => e.status === 'sent'),
      });
    } catch (err) {
      const status = (err as { statusCode?: number })?.statusCode || 500;
      console.error('GET /api/payments/verify failed:', err);
      res.status(status).json({
        error: err instanceof Error ? err.message : 'Failed to verify payment status.',
      });
    }
  });

  app.post('/api/payments/cancel', async (req, res) => {
    try {
      const ref = String(req.body?.reference ?? '').trim();
      const sessionId = String(req.body?.sessionId ?? '').trim() || null;
      if (!ref) {
        res.status(400).json({ error: 'Booking reference is required.' });
        return;
      }
      const [booking] = await db
        .select()
        .from(bookings)
        .where(eq(bookings.reference, ref))
        .limit(1);
      if (!booking) {
        res.status(404).json({ error: 'Booking not found.' });
        return;
      }
      if (
        booking.paymentStatus !== 'paid' &&
        booking.paymentStatus !== 'partially_refunded' &&
        booking.paymentStatus !== 'refunded'
      ) {
        if (sessionId) {
          await db
            .update(payments)
            .set({ status: 'cancelled', updatedAt: new Date() })
            .where(eq(payments.stripeSessionId, sessionId));
        }
        await db
          .update(bookings)
          .set({ paymentStatus: 'cancelled', updatedAt: new Date() })
          .where(eq(bookings.id, booking.id));
      }
      res.json({ ok: true });
    } catch (err) {
      console.error('POST /api/payments/cancel failed:', err);
      res.status(500).json({ error: 'Failed to update cancelled payment.' });
    }
  });

  app.get('/api/bookings/:reference/confirmation-pdf', async (req, res) => {
    try {
      const ref = req.params.reference.trim();
      const resolved = await resolveQuotationSnapshotAndStatus(ref);
      if (!resolved) {
        res.status(404).json({ error: 'Booking not found.' });
        return;
      }
      const snapshot: QuotationSnapshot = { ...resolved.snapshot };
      const rawLang = String(req.query['lang'] ?? '').trim().toLowerCase().slice(0, 2);
      if (rawLang === 'en' || rawLang === 'fr' || rawLang === 'es') {
        snapshot.language = rawLang;
      }
      const [booking] = await db
        .select()
        .from(bookings)
        .where(eq(bookings.reference, ref))
        .limit(1);
      const payment = booking ? await getLatestPaymentForBooking(booking.id) : null;
      const pdfBuffer = await generateQuotationPdfBuffer(
        snapshot,
        payment
          ? {
              status: payment.status,
              transactionId: payment.transactionId || payment.stripePaymentIntentId,
              paymentMethodLabel: formatPaymentMethodLabel(
                payment.paymentMethodType,
                payment.cardBrand,
                payment.cardLast4
              ),
              paidAt: payment.completedAt || payment.createdAt,
              amountPaid: payment.amount,
              refundedAmount: payment.refundedAmount,
            }
          : null
      );
      const safeFileRef = ref.replace(/[^A-Za-z0-9_-]/g, '');
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader(
        'Content-Disposition',
        `attachment; filename="AUTOCARES-REHENE-Confirmation-${safeFileRef}.pdf"`
      );
      res.setHeader('Cache-Control', 'no-store');
      res.send(pdfBuffer);
    } catch (err) {
      console.error('GET /api/bookings/:reference/confirmation-pdf failed:', err);
      res.status(500).json({ error: 'Failed to generate confirmation PDF.' });
    }
  });

  // =========================================================================
  // OWNER ADMIN — PAYMENT MANAGEMENT & REFUNDS
  // =========================================================================

  app.get('/api/owner/payments', requireOwnerAuth, async (_req, res) => {
    try {
      const allPayments = await db.select().from(payments).orderBy(desc(payments.id));
      const allCustomers = await db.select().from(customers);
      const allRefunds = await db.select().from(paymentRefunds).orderBy(desc(paymentRefunds.id));

      const custMap = new Map(allCustomers.map((c) => [c.id, c]));
      const refundMap = new Map<number, (typeof paymentRefunds.$inferSelect)[]>();
      for (const r of allRefunds) {
        const list = refundMap.get(r.paymentId) || [];
        list.push(r);
        refundMap.set(r.paymentId, list);
      }

      const mapped = allPayments.map((p) =>
        mapPaymentRow(p, custMap.get(p.customerId) || null, refundMap.get(p.id) || [])
      );
      const totalCollected = mapped
        .filter((p) => p.status === 'paid' || p.status === 'partially_refunded' || p.status === 'refunded')
        .reduce((sum, p) => sum + p.amount, 0);
      const totalRefunded = mapped.reduce((sum, p) => sum + p.refundedAmount, 0);

      res.json({
        payments: mapped,
        stats: {
          totalTransactions: mapped.length,
          paidCount: mapped.filter((p) => p.status === 'paid').length,
          pendingCount: mapped.filter((p) => p.status === 'pending' || p.status === 'processing').length,
          failedCount: mapped.filter((p) => p.status === 'failed').length,
          cancelledCount: mapped.filter((p) => p.status === 'cancelled').length,
          refundedCount: mapped.filter((p) => p.status === 'refunded' || p.status === 'partially_refunded').length,
          totalCollected: Math.round(totalCollected * 100) / 100,
          totalRefunded: Math.round(totalRefunded * 100) / 100,
          netRevenue: Math.round((totalCollected - totalRefunded) * 100) / 100,
        },
        stripe: getStripePublicConfig(),
      });
    } catch (err) {
      console.error('GET /api/owner/payments failed:', err);
      res.status(500).json({ error: 'Failed to load payments.' });
    }
  });

  app.post('/api/owner/payments/:id/refund', requireOwnerAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const paymentId = Number(req.params.id);
      if (!Number.isInteger(paymentId) || paymentId <= 0) {
        res.status(400).json({ error: 'Invalid payment ID.' });
        return;
      }
      const schema = z.object({
        amount: z.number().positive().max(500000).nullable().optional(),
        reason: z.string().trim().max(400).nullable().optional(),
      });
      const parsed = schema.safeParse(req.body || {});
      if (!parsed.success) {
        res.status(400).json({ error: 'Invalid refund request.' });
        return;
      }
      const result = await issueAdminRefund({
        paymentId,
        amountEur: parsed.data.amount ?? null,
        reason: parsed.data.reason ?? null,
        adminEmail: req.owner!.email,
        resolveSnapshot: resolveQuotationSnapshotAndStatus,
        resolveOwnerEmail: resolveOwnerNotificationEmail,
      });
      res.json(result);
    } catch (err) {
      const status = (err as { statusCode?: number })?.statusCode || 500;
      console.error('POST /api/owner/payments/:id/refund failed:', err);
      res.status(status).json({
        error: err instanceof Error ? err.message : 'Refund failed.',
      });
    }
  });

  app.get('/api/owner/payments/export.csv', requireOwnerAuth, async (_req, res) => {
    try {
      const allPayments = await db.select().from(payments).orderBy(desc(payments.id));
      const allCustomers = await db.select().from(customers);
      const custMap = new Map(allCustomers.map((c) => [c.id, c]));

      const csvCell = (val: unknown) => {
        const s = String(val ?? '');
        return `"${s.replace(/"/g, '""')}"`;
      };

      const header = [
        'Payment ID',
        'Booking Reference',
        'Customer Name',
        'Customer Email',
        'Status',
        'Amount (EUR)',
        'Refunded (EUR)',
        'Currency',
        'Method',
        'Card Brand',
        'Last4',
        'Transaction ID',
        'PaymentIntent ID',
        'Created At',
        'Completed At',
      ].join(',');

      const lines = allPayments.map((p) => {
        const c = custMap.get(p.customerId);
        return [
          p.id,
          csvCell(p.bookingReference),
          csvCell(c?.fullName || p.billingName || ''),
          csvCell(c?.email || p.billingEmail || ''),
          csvCell(p.status),
          Number(p.amount).toFixed(2),
          Number(p.refundedAmount || 0).toFixed(2),
          csvCell(p.currency),
          csvCell(p.paymentMethodType || ''),
          csvCell(p.cardBrand || ''),
          csvCell(p.cardLast4 || ''),
          csvCell(p.transactionId || ''),
          csvCell(p.stripePaymentIntentId || ''),
          csvCell(safeToIsoString(p.createdAt)),
          csvCell(p.completedAt ? safeToIsoString(p.completedAt) : ''),
        ].join(',');
      });

      const csv = '\uFEFF' + [header, ...lines].join('\r\n');
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', 'attachment; filename="autocares-rehene-payments.csv"');
      res.send(csv);
    } catch (err) {
      console.error('GET /api/owner/payments/export.csv failed:', err);
      res.status(500).json({ error: 'Failed to export CSV.' });
    }
  });

  // =========================================================================
  // OWNER AUTHENTICATION API
  // =========================================================================

  app.get('/api/auth/status', async (_req, res) => {
    try {
      const [{ value: ownerCount }] = await db
        .select({ value: count() })
        .from(users)
        .where(eq(users.role, 'owner'));
      res.json({
        hasOwners: Number(ownerCount) > 0,
        envConfigured: Boolean(
          process.env['OWNER_INITIAL_EMAIL'] && process.env['OWNER_INITIAL_PASSWORD']
        ),
      });
    } catch (err) {
      console.error('GET /api/auth/status failed:', err);
      res.status(503).json({ error: 'Unable to check authentication status.' });
    }
  });

  app.post('/api/auth/claim', async (req, res) => {
    try {
      const schema = z.object({
        email: z.string().trim().email().max(200),
        password: z.string().min(8).max(128),
        name: z.string().trim().min(1).max(100).optional(),
      });
      const parsed = schema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({
          error: 'Please enter a valid email and a password of at least 8 characters.',
        });
        return;
      }

      const [{ value: ownerCount }] = await db
        .select({ value: count() })
        .from(users)
        .where(eq(users.role, 'owner'));

      if (Number(ownerCount) > 0 || (process.env['OWNER_INITIAL_EMAIL'] && process.env['OWNER_INITIAL_PASSWORD'])) {
        res.status(403).json({
          error: 'An owner account is already configured. Please sign in instead.',
        });
        return;
      }

      const [insertRes] = await db.insert(users).values({
        email: parsed.data.email.toLowerCase(),
        name: parsed.data.name || 'Owner',
        passwordHash: hashPassword(parsed.data.password),
        role: 'owner',
        mustChangePassword: false,
      });

      const [created] = await db
        .select()
        .from(users)
        .where(eq(users.id, Number(insertRes.insertId)))
        .limit(1);

      const token = createOwnerToken({
        userId: created.id,
        email: created.email,
        role: created.role,
        mustChangePassword: Boolean(created.mustChangePassword),
        authMethod: 'password',
      });

      res.status(201).json({
        token,
        user: {
          id: created.id,
          email: created.email,
          name: created.name,
          mustChangePassword: Boolean(created.mustChangePassword),
        },
      });
    } catch (err) {
      console.error('POST /api/auth/claim failed:', err);
      res.status(500).json({ error: 'Failed to create initial owner account.' });
    }
  });

  const loginFailures = new Map<string, { count: number; resetAt: number }>();
  const LOGIN_WINDOW_MS = 15 * 60 * 1000;
  const MAX_LOGIN_FAILURES = 15;

  app.post('/api/auth/login', async (req, res) => {
    try {
      const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
      const now = Date.now();
      const failureRecord = loginFailures.get(clientIp);
      if (failureRecord && now < failureRecord.resetAt && failureRecord.count >= MAX_LOGIN_FAILURES) {
        res.status(429).json({
          error: 'Too many failed sign-in attempts. Please wait a few minutes and try again.',
        });
        return;
      }

      const schema = z.object({
        email: z.string().trim().email().max(200),
        password: z.string().min(1).max(128),
      });
      const parsed = schema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: 'Valid email and password are required.' });
        return;
      }

      const email = parsed.data.email.trim().toLowerCase();
      const [user] = await db.select().from(users).where(eq(users.email, email)).limit(1);

      if (
        !user ||
        user.role !== 'owner' ||
        !user.passwordHash ||
        !verifyPassword(parsed.data.password, user.passwordHash)
      ) {
        const nextCount =
          failureRecord && now < failureRecord.resetAt ? failureRecord.count + 1 : 1;
        loginFailures.set(clientIp, {
          count: nextCount,
          resetAt: failureRecord && now < failureRecord.resetAt ? failureRecord.resetAt : now + LOGIN_WINDOW_MS,
        });
        res.status(401).json({ error: 'Invalid email or password.' });
        return;
      }

      loginFailures.delete(clientIp);

      const token = createOwnerToken({
        userId: user.id,
        email: user.email,
        role: user.role,
        mustChangePassword: Boolean(user.mustChangePassword),
        authMethod: 'password',
      });

      res.json({
        token,
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
          mustChangePassword: Boolean(user.mustChangePassword),
        },
      });
    } catch (err) {
      console.error('POST /api/auth/login failed:', err);
      res.status(500).json({ error: 'Authentication failed.' });
    }
  });

  app.post(
    '/api/auth/change-password',
    requireOwnerAuth,
    async (req: AuthenticatedRequest, res) => {
      try {
        const schema = z.object({
          newPassword: z.string().min(8).max(128),
        });
        const parsed = schema.safeParse(req.body);
        if (!parsed.success) {
          res.status(400).json({ error: 'Password must be at least 8 characters long.' });
          return;
        }

        await db
          .update(users)
          .set({
            passwordHash: hashPassword(parsed.data.newPassword),
            mustChangePassword: false,
            updatedAt: new Date(),
          })
          .where(eq(users.id, req.owner!.userId));

        const [updated] = await db
          .select()
          .from(users)
          .where(eq(users.id, req.owner!.userId))
          .limit(1);

        const token = createOwnerToken({
          userId: updated.id,
          email: updated.email,
          role: updated.role,
          mustChangePassword: false,
          authMethod: 'password',
        });

        res.json({
          token,
          user: {
            id: updated.id,
            email: updated.email,
            name: updated.name,
            mustChangePassword: false,
          },
        });
      } catch (err) {
        console.error('POST /api/auth/change-password failed:', err);
        res.status(500).json({ error: 'Failed to update password.' });
      }
    }
  );

  // =========================================================================
  // PROTECTED OWNER DASHBOARD API
  // =========================================================================

  app.get('/api/owner/overview', requireOwnerAuth, async (_req, res) => {
    try {
      const allBookings = await db.select().from(bookings);
      const allVehicles = await db.select().from(vehicles);
      const vehicleMap: Record<number, string> = {};
      for (const v of allVehicles) vehicleMap[v.id] = v.name;

      let totalValue = 0;
      let newRequests = 0;
      let confirmed = 0;
      let pending = 0;
      let cancelled = 0;
      const monthlyCounts: Record<string, { month: string; count: number; value: number }> = {};
      const busCounts: Record<number, { vehicleId: number; name: string; count: number; value: number }> = {};

      for (const b of allBookings) {
        const amt = Number(b.totalAmount);
        if (b.status !== 'cancelled') totalValue += amt;
        if (b.status === 'new') newRequests++;
        if (b.status === 'confirmed' || b.status === 'completed') confirmed++;
        if (b.status === 'pending' || b.status === 'quotation_sent') pending++;
        if (b.status === 'cancelled') cancelled++;

        const monthKey = b.outboundDate.slice(0, 7);
        if (!monthlyCounts[monthKey]) {
          monthlyCounts[monthKey] = { month: monthKey, count: 0, value: 0 };
        }
        monthlyCounts[monthKey].count += 1;
        if (b.status !== 'cancelled') monthlyCounts[monthKey].value += amt;

        if (!busCounts[b.vehicleId]) {
          busCounts[b.vehicleId] = {
            vehicleId: b.vehicleId,
            name: vehicleMap[b.vehicleId] || `Vehicle #${b.vehicleId}`,
            count: 0,
            value: 0,
          };
        }
        busCounts[b.vehicleId].count += 1;
        if (b.status !== 'cancelled') busCounts[b.vehicleId].value += amt;
      }

      res.json({
        totalBookings: allBookings.length,
        newRequests,
        confirmed,
        pending,
        cancelled,
        totalQuotationValue: Math.round(totalValue * 100) / 100,
        monthlyStats: Object.values(monthlyCounts).sort((a, b) => a.month.localeCompare(b.month)),
        topBuses: Object.values(busCounts)
          .sort((a, b) => b.count - a.count)
          .slice(0, 6),
      });
    } catch (err) {
      console.error('GET /api/owner/overview failed:', err);
      res.status(500).json({ error: 'Failed to load dashboard overview.' });
    }
  });

  app.get('/api/owner/bookings', requireOwnerAuth, async (_req, res) => {
    try {
      const allBookings = await db
        .select()
        .from(bookings)
        .orderBy(desc(bookings.createdAt));
      const allCustomers = await db.select().from(customers);
      const allVehicles = await db.select().from(vehicles);
      const allLogs = await db.select().from(emailLogs).orderBy(desc(emailLogs.sentAt));

      const custMap: Record<number, CustomerRow> = {};
      for (const c of allCustomers) custMap[c.id] = c;
      const vehMap: Record<number, VehicleRow> = {};
      for (const v of allVehicles) vehMap[v.id] = v;
      const logMap: Record<number, EmailLogRow[]> = {};
      for (const l of allLogs) {
        if (!logMap[l.bookingId]) logMap[l.bookingId] = [];
        logMap[l.bookingId].push(l);
      }

      res.json({
        bookings: allBookings.map((b) =>
          mapBookingRow(b, custMap[b.customerId], vehMap[b.vehicleId], logMap[b.id] || [])
        ),
      });
    } catch (err) {
      console.error('GET /api/owner/bookings failed:', err);
      res.status(500).json({ error: 'Failed to load bookings.' });
    }
  });

  app.patch('/api/owner/bookings/:id', requireOwnerAuth, async (req, res) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        res.status(400).json({ error: 'Invalid booking ID.' });
        return;
      }
      const parsed = bookingPatchSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({
          error: 'Invalid booking update payload.',
          details: parsed.error.flatten().fieldErrors,
        });
        return;
      }

      const [existing] = await db.select().from(bookings).where(eq(bookings.id, id)).limit(1);
      if (!existing) {
        res.status(404).json({ error: 'Booking not found.' });
        return;
      }

      const patch = parsed.data;
      const nextVehicleId = patch.vehicleId ?? existing.vehicleId;
      const [vehicle] = await db
        .select()
        .from(vehicles)
        .where(eq(vehicles.id, nextVehicleId))
        .limit(1);
      if (!vehicle) {
        res.status(404).json({ error: 'Selected vehicle not found.' });
        return;
      }

      const [pricingRow] = await db.select().from(pricingSettings).limit(1);
      const pricing = mapPricing(pricingRow);

      const nextOutboundDate = patch.outboundDate ?? existing.outboundDate;
      const nextReturnDate =
        patch.returnDate !== undefined ? patch.returnDate : existing.returnDate;
      const nextOutboundKm =
        patch.outboundDistanceKm !== undefined
          ? patch.outboundDistanceKm
          : Number(existing.outboundDistanceKm);
      const nextReturnKm =
        patch.returnDistanceKm !== undefined
          ? patch.returnDistanceKm
          : Number(existing.returnDistanceKm);
      const nextDowntimeOverride =
        patch.downtimeOverride !== undefined
          ? patch.downtimeOverride
          : existing.downtimeOverride !== null
            ? Number(existing.downtimeOverride)
            : null;
      const nextStatus = patch.status ?? existing.status;

      // Double-booking prevention when confirming a booking
      if (nextStatus === 'confirmed') {
        const spanEnd =
          existing.tripType === 'return' && nextReturnDate ? nextReturnDate : nextOutboundDate;
        const blocks = await db
          .select()
          .from(vehicleAvailability)
          .where(eq(vehicleAvailability.vehicleId, vehicle.id));
        const conflicting = blocks.some(
          (blk: any) =>
            blk.bookingId !== existing.id &&
            hasDateRangeOverlap(nextOutboundDate, spanEnd, blk.startDate, blk.endDate)
        );
        if (conflicting) {
          res.status(409).json({
            error:
              'Cannot confirm: this vehicle already has a confirmed booking or block on overlapping dates.',
          });
          return;
        }
      }

      const nextTollsAndParking =
        patch.tollsAndParking !== undefined
          ? patch.tollsAndParking ?? 0
          : Number(existing.tollsAndParking || 0);
      const mappedEditVehicle = mapVehicle(vehicle);
      const calc = calculateQuotationPrice({
        tripType: existing.tripType as TripType,
        outboundDistanceKm: nextOutboundKm,
        returnDistanceKm: nextReturnKm,
        deadheadOutboundKm: Number(existing.deadheadOutboundKm || 0),
        deadheadReturnKm: Number(existing.deadheadReturnKm || 0),
        deadheadDurationHours:
          Number(existing.deadheadDurationHours || 0) > 0
            ? Number(existing.deadheadDurationHours)
            : undefined,
        durationHours: Number(existing.durationHours || 0) > 0 ? Number(existing.durationHours) : undefined,
        outboundDate: nextOutboundDate,
        returnDate: nextReturnDate,
        tourPackage: (existing.tourPackage as TourPackage | null) ?? null,
        wheelchairCount: Number(existing.wheelchairCount || 0),
        extraSuitcaseCount: Number(existing.extraSuitcaseCount || 0),
        pricing,
        vehicle: mappedEditVehicle,
        vehicleDowntimeFee: mappedEditVehicle.downtimeFee,
        downtimeOverride: nextDowntimeOverride,
        tollsAndParkingOverride: nextTollsAndParking,
      });

      const finalTotal =
        patch.totalAmountOverride !== undefined && patch.totalAmountOverride !== null
          ? patch.totalAmountOverride
          : calc.totalAmount;

      await db
        .update(bookings)
        .set({
          status: nextStatus,
          vehicleId: nextVehicleId,
          departureLocation: patch.departureLocation ?? existing.departureLocation,
          destination: patch.destination ?? existing.destination,
          outboundDate: nextOutboundDate,
          outboundTime: patch.outboundTime ?? existing.outboundTime,
          returnDate: nextReturnDate,
          returnTime: patch.returnTime !== undefined ? patch.returnTime : existing.returnTime,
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
          downtimeOverride:
            nextDowntimeOverride !== null ? nextDowntimeOverride.toFixed(2) : null,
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
          comments: patch.comments !== undefined ? patch.comments : existing.comments,
          updatedAt: new Date(),
        })
        .where(eq(bookings.id, id));

      const [updated] = await db
        .select()
        .from(bookings)
        .where(eq(bookings.id, id))
        .limit(1);

      // Sync vehicle_availability block for confirmed bookings across full multi-day span
      await db.delete(vehicleAvailability).where(eq(vehicleAvailability.bookingId, id));
      if (nextStatus === 'confirmed') {
        const spanEnd =
          updated.tripType === 'return' && updated.returnDate
            ? updated.returnDate
            : updated.outboundDate;
        await db.insert(vehicleAvailability).values({
          vehicleId: updated.vehicleId,
          startDate: updated.outboundDate,
          endDate: spanEnd,
          reason: 'booking',
          bookingId: updated.id,
          notes: `Confirmed booking ${updated.reference}`,
        });
      }

      const [customer] = await db
        .select()
        .from(customers)
        .where(eq(customers.id, updated.customerId))
        .limit(1);

      const snapshot = buildSnapshotFromEntities(updated, customer, vehicle, pricing);
      await db
        .update(quotations)
        .set({
          snapshot: JSON.stringify(snapshot),
          totalAmount: finalTotal.toFixed(2),
          updatedAt: new Date(),
        })
        .where(eq(quotations.bookingId, updated.id));

      res.json({ booking: mapBookingRow(updated, customer, vehicle) });
    } catch (err) {
      console.error('PATCH /api/owner/bookings/:id failed:', err);
      res.status(500).json({ error: 'Failed to update booking.' });
    }
  });

  app.delete('/api/owner/bookings/:id', requireOwnerAuth, async (req, res) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        res.status(400).json({ error: 'Invalid booking ID.' });
        return;
      }
      await db.delete(bookings).where(eq(bookings.id, id));
      res.json({ deleted: true });
    } catch (err) {
      console.error('DELETE /api/owner/bookings/:id failed:', err);
      res.status(500).json({ error: 'Failed to delete booking.' });
    }
  });

  // Pricing management
  app.get('/api/owner/pricing', requireOwnerAuth, async (_req, res) => {
    try {
      const [row] = await db.select().from(pricingSettings).limit(1);
      res.json({ pricing: mapPricing(row) });
    } catch (err) {
      console.error('GET /api/owner/pricing failed:', err);
      res.status(500).json({ error: 'Failed to load pricing settings.' });
    }
  });

  app.put('/api/owner/pricing', requireOwnerAuth, async (req, res) => {
    try {
      const parsed = pricingUpdateSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({
          error: 'Invalid pricing values.',
          details: parsed.error.flatten().fieldErrors,
        });
        return;
      }
      const d = parsed.data;
      const [existing] = await db.select().from(pricingSettings).limit(1);
      if (!existing) {
        const [insertRes] = await db.insert(pricingSettings).values({
          oneWayRatePerKm: d.oneWayRatePerKm.toFixed(2),
          returnRatePerKm: d.returnRatePerKm.toFixed(2),
          defaultDowntimeFee: d.defaultDowntimeFee.toFixed(2),
          downtimePricingMode: d.downtimePricingMode as DowntimePricingMode,
          valenciaHalfDayDurationHours: d.valenciaHalfDayDurationHours,
          valenciaHalfDayPrice: d.valenciaHalfDayPrice.toFixed(2),
          valenciaFullDayDurationHours: d.valenciaFullDayDurationHours,
          valenciaFullDayPrice: d.valenciaFullDayPrice.toFixed(2),
          depotEnabled: d.depotEnabled,
          depotAddress: d.depotAddress,
          depotLat: d.depotLat !== undefined && d.depotLat !== null ? d.depotLat.toFixed(7) : null,
          depotLng: d.depotLng !== undefined && d.depotLng !== null ? d.depotLng.toFixed(7) : null,
          oneWayDeadheadOutbound: d.oneWayDeadheadOutbound,
          oneWayDeadheadReturn: d.oneWayDeadheadReturn,
          returnDeadheadOutbound: d.returnDeadheadOutbound,
          returnDeadheadReturn: d.returnDeadheadReturn,
        });
        const [created] = await db
          .select()
          .from(pricingSettings)
          .where(eq(pricingSettings.id, Number(insertRes.insertId)))
          .limit(1);
        res.json({ pricing: mapPricing(created) });
        return;
      }

      await db
        .update(pricingSettings)
        .set({
          oneWayRatePerKm: d.oneWayRatePerKm.toFixed(2),
          returnRatePerKm: d.returnRatePerKm.toFixed(2),
          defaultDowntimeFee: d.defaultDowntimeFee.toFixed(2),
          downtimePricingMode: d.downtimePricingMode as DowntimePricingMode,
          valenciaHalfDayDurationHours: d.valenciaHalfDayDurationHours,
          valenciaHalfDayPrice: d.valenciaHalfDayPrice.toFixed(2),
          valenciaFullDayDurationHours: d.valenciaFullDayDurationHours,
          valenciaFullDayPrice: d.valenciaFullDayPrice.toFixed(2),
          depotEnabled: d.depotEnabled,
          depotAddress: d.depotAddress,
          depotLat: d.depotLat !== undefined && d.depotLat !== null ? d.depotLat.toFixed(7) : null,
          depotLng: d.depotLng !== undefined && d.depotLng !== null ? d.depotLng.toFixed(7) : null,
          oneWayDeadheadOutbound: d.oneWayDeadheadOutbound,
          oneWayDeadheadReturn: d.oneWayDeadheadReturn,
          returnDeadheadOutbound: d.returnDeadheadOutbound,
          returnDeadheadReturn: d.returnDeadheadReturn,
          updatedAt: new Date(),
        })
        .where(eq(pricingSettings.id, existing.id));

      const [updated] = await db
        .select()
        .from(pricingSettings)
        .where(eq(pricingSettings.id, existing.id))
        .limit(1);

      res.json({ pricing: mapPricing(updated) });
    } catch (err) {
      console.error('PUT /api/owner/pricing failed:', err);
      res.status(500).json({ error: 'Failed to update pricing settings.' });
    }
  });

  // Fleet management
  app.get('/api/owner/vehicles', requireOwnerAuth, async (_req, res) => {
    try {
      const rows = await db.select().from(vehicles);
      res.json({
        vehicles: rows
          .map(mapVehicle)
          .sort((a: any, b: any) => a.seats - b.seats || a.sortOrder - b.sortOrder),
      });
    } catch (err) {
      console.error('GET /api/owner/vehicles failed:', err);
      res.status(500).json({ error: 'Failed to load fleet.' });
    }
  });

  app.post('/api/owner/vehicles', requireOwnerAuth, async (req, res) => {
    try {
      const parsed = vehicleUpsertSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({
          error: 'Invalid vehicle details.',
          details: parsed.error.flatten().fieldErrors,
        });
        return;
      }
      const d = parsed.data;
      const photosList = d.photos.length > 0 ? d.photos : [d.mainPhoto];
      if (!photosList.includes(d.mainPhoto)) photosList.unshift(d.mainPhoto);

      const [insertRes] = await db.insert(vehicles).values({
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
        oneWayRatePerKm: d.oneWayRatePerKm !== undefined && d.oneWayRatePerKm !== null ? d.oneWayRatePerKm.toFixed(4) : null,
        returnRatePerKm: d.returnRatePerKm !== undefined && d.returnRatePerKm !== null ? d.returnRatePerKm.toFixed(4) : null,
        hourlyRate: d.hourlyRate !== undefined && d.hourlyRate !== null ? d.hourlyRate.toFixed(2) : null,
        mixedHourlyRate: d.mixedHourlyRate !== undefined && d.mixedHourlyRate !== null ? d.mixedHourlyRate.toFixed(2) : null,
        mixedKmRate: d.mixedKmRate !== undefined && d.mixedKmRate !== null ? d.mixedKmRate.toFixed(4) : null,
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
        sortOrder: d.sortOrder ?? 10,
      });

      const [created] = await db
        .select()
        .from(vehicles)
        .where(eq(vehicles.id, Number(insertRes.insertId)))
        .limit(1);

      res.status(201).json({ vehicle: mapVehicle(created) });
    } catch (err) {
      console.error('POST /api/owner/vehicles failed:', err);
      res.status(500).json({ error: 'Failed to add vehicle.' });
    }
  });

  app.patch('/api/owner/vehicles/:id', requireOwnerAuth, async (req, res) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        res.status(400).json({ error: 'Invalid vehicle ID.' });
        return;
      }
      const parsed = vehicleUpsertSchema.partial().safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({
          error: 'Invalid vehicle update.',
          details: parsed.error.flatten().fieldErrors,
        });
        return;
      }
      const [existing] = await db.select().from(vehicles).where(eq(vehicles.id, id)).limit(1);
      if (!existing) {
        res.status(404).json({ error: 'Vehicle not found.' });
        return;
      }

      const d = parsed.data;
      const nextMainPhoto = d.mainPhoto ?? existing.mainPhoto;
      let nextPhotos = d.photos ?? parseJsonStringArray(existing.photos);
      if (nextPhotos.length === 0) nextPhotos = [nextMainPhoto];
      if (!nextPhotos.includes(nextMainPhoto)) {
        nextPhotos = [nextMainPhoto, ...nextPhotos];
      }

      await db
        .update(vehicles)
        .set({
          name: d.name ?? existing.name,
          category: d.category ?? existing.category,
          seats: d.seats ?? existing.seats,
          luggageCapacity:
            d.luggageCapacity !== undefined ? d.luggageCapacity : existing.luggageCapacity,
          transmission: d.transmission !== undefined ? d.transmission : existing.transmission,
          doors: d.doors !== undefined ? d.doors : existing.doors,
          description: d.description !== undefined ? d.description : existing.description,
          features: JSON.stringify(d.features ?? parseJsonStringArray(existing.features)),
          mainPhoto: nextMainPhoto,
          photos: JSON.stringify(nextPhotos),
          downtimeFee:
            d.downtimeFee !== undefined ? d.downtimeFee.toFixed(2) : existing.downtimeFee,
          pricingMode: d.pricingMode ?? existing.pricingMode,
          oneWayRatePerKm:
            d.oneWayRatePerKm !== undefined
              ? d.oneWayRatePerKm !== null
                ? d.oneWayRatePerKm.toFixed(4)
                : null
              : existing.oneWayRatePerKm,
          returnRatePerKm:
            d.returnRatePerKm !== undefined
              ? d.returnRatePerKm !== null
                ? d.returnRatePerKm.toFixed(4)
                : null
              : existing.returnRatePerKm,
          hourlyRate:
            d.hourlyRate !== undefined
              ? d.hourlyRate !== null
                ? d.hourlyRate.toFixed(2)
                : null
              : existing.hourlyRate,
          mixedHourlyRate:
            d.mixedHourlyRate !== undefined
              ? d.mixedHourlyRate !== null
                ? d.mixedHourlyRate.toFixed(2)
                : null
              : existing.mixedHourlyRate,
          mixedKmRate:
            d.mixedKmRate !== undefined
              ? d.mixedKmRate !== null
                ? d.mixedKmRate.toFixed(4)
                : null
              : existing.mixedKmRate,
          downtimePricingMode:
            d.downtimePricingMode !== undefined ? d.downtimePricingMode : existing.downtimePricingMode,
          wheelchairSurchargePercent:
            d.wheelchairSurchargePercent !== undefined
              ? d.wheelchairSurchargePercent.toFixed(2)
              : existing.wheelchairSurchargePercent,
          wheelchairSurchargeBase:
            d.wheelchairSurchargeBase ?? existing.wheelchairSurchargeBase,
          extraSuitcaseFee:
            d.extraSuitcaseFee !== undefined
              ? d.extraSuitcaseFee.toFixed(2)
              : existing.extraSuitcaseFee,
          marginPercent:
            d.marginPercent !== undefined
              ? d.marginPercent.toFixed(2)
              : existing.marginPercent,
          vatPercent:
            d.vatPercent !== undefined
              ? d.vatPercent.toFixed(2)
              : existing.vatPercent,
          tollsAndParking:
            d.tollsAndParking !== undefined
              ? d.tollsAndParking.toFixed(2)
              : existing.tollsAndParking,
          observatorioTier:
            d.observatorioTier !== undefined ? d.observatorioTier : existing.observatorioTier,
          observatorioScenario:
            d.observatorioScenario !== undefined ? d.observatorioScenario : existing.observatorioScenario,
          enabled: d.enabled !== undefined ? d.enabled : existing.enabled,
          sortOrder: d.sortOrder !== undefined ? d.sortOrder : existing.sortOrder,
          updatedAt: new Date(),
        })
        .where(eq(vehicles.id, id));

      const [updated] = await db
        .select()
        .from(vehicles)
        .where(eq(vehicles.id, id))
        .limit(1);

      res.json({ vehicle: mapVehicle(updated) });
    } catch (err) {
      console.error('PATCH /api/owner/vehicles/:id failed:', err);
      res.status(500).json({ error: 'Failed to update vehicle.' });
    }
  });

  app.delete('/api/owner/vehicles/:id', requireOwnerAuth, async (req, res) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        res.status(400).json({ error: 'Invalid vehicle ID.' });
        return;
      }
      const related = await db
        .select({ value: count() })
        .from(bookings)
        .where(eq(bookings.vehicleId, id));
      if (Number(related[0]?.value || 0) > 0) {
        // Disable instead of breaking historical booking FK references
        await db
          .update(vehicles)
          .set({ enabled: false, updatedAt: new Date() })
          .where(eq(vehicles.id, id));
        res.json({
          deleted: false,
          disabled: true,
          message:
            'Vehicle has existing booking history and has been disabled from customer booking.',
        });
        return;
      }
      await db.delete(vehicles).where(eq(vehicles.id, id));
      res.json({ deleted: true });
    } catch (err) {
      console.error('DELETE /api/owner/vehicles/:id failed:', err);
      res.status(500).json({ error: 'Failed to delete vehicle.' });
    }
  });

  // Secure image upload for vehicle photographs
  app.post('/api/owner/uploads', requireOwnerAuth, async (req, res) => {
    try {
      const dataUrl = req.body?.dataUrl;
      if (typeof dataUrl !== 'string') {
        res.status(400).json({ error: 'Image dataUrl is required.' });
        return;
      }
      const match = dataUrl.match(/^data:(image\/(?:jpeg|jpg|png|webp|avif));base64,([A-Za-z0-9+/=]+)$/);
      if (!match) {
        res.status(400).json({
          error: 'Unsupported image format. Please upload JPG, PNG, WEBP, or AVIF.',
        });
        return;
      }
      const mime = match[1];
      const buf = Buffer.from(match[2], 'base64');
      if (buf.length > 6 * 1024 * 1024) {
        res.status(400).json({ error: 'Image must be smaller than 6 MB.' });
        return;
      }
      const extMap: Record<string, string> = {
        'image/jpeg': 'jpg',
        'image/jpg': 'jpg',
        'image/png': 'png',
        'image/webp': 'webp',
        'image/avif': 'avif',
      };
      const filename = `coach-${crypto.randomUUID()}.${extMap[mime] || 'jpg'}`;
      const targetPath = path.resolve(UPLOADS_DIR, filename);
      if (!targetPath.startsWith(UPLOADS_DIR + path.sep)) {
        res.status(400).json({ error: 'Invalid upload path.' });
        return;
      }
      fs.writeFileSync(targetPath, buf);
      res.status(201).json({ url: `/uploads/${filename}` });
    } catch (err) {
      console.error('POST /api/owner/uploads failed:', err);
      res.status(500).json({ error: 'Failed to upload image.' });
    }
  });

  // Availability Calendar management
  app.get('/api/owner/availability', requireOwnerAuth, async (_req, res) => {
    try {
      const blocks = await db.select().from(vehicleAvailability);
      const activeBookings = await db
        .select()
        .from(bookings)
        .where(ne(bookings.status, 'cancelled'));
      const allCustomers = await db.select().from(customers);
      const allVehicles = await db.select().from(vehicles);
      const custMap: Record<number, CustomerRow> = {};
      for (const c of allCustomers) custMap[c.id] = c;
      const vehMap: Record<number, VehicleRow> = {};
      for (const v of allVehicles) vehMap[v.id] = v;

      res.json({
        blocks: blocks.map((b) => ({
          id: b.id,
          vehicleId: b.vehicleId,
          startDate: b.startDate,
          endDate: b.endDate,
          reason: b.reason,
          bookingId: b.bookingId ?? null,
          notes: b.notes ?? null,
        })),
        bookings: activeBookings.map((b) =>
          mapBookingRow(b, custMap[b.customerId], vehMap[b.vehicleId])
        ),
      });
    } catch (err) {
      console.error('GET /api/owner/availability failed:', err);
      res.status(500).json({ error: 'Failed to load availability calendar.' });
    }
  });

  app.post('/api/owner/availability', requireOwnerAuth, async (req, res) => {
    try {
      const parsed = availabilityBlockSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: 'Invalid availability block parameters.' });
        return;
      }
      const d = parsed.data;
      if (d.endDate < d.startDate) {
        res.status(400).json({ error: 'End date must be on or after start date.' });
        return;
      }

      const [insertRes] = await db.insert(vehicleAvailability).values({
        vehicleId: d.vehicleId,
        startDate: d.startDate,
        endDate: d.endDate,
        reason: d.reason,
        bookingId: null,
        notes: d.notes || null,
      });

      const [created] = await db
        .select()
        .from(vehicleAvailability)
        .where(eq(vehicleAvailability.id, Number(insertRes.insertId)))
        .limit(1);

      res.status(201).json({ block: created });
    } catch (err) {
      console.error('POST /api/owner/availability failed:', err);
      res.status(500).json({ error: 'Failed to create availability block.' });
    }
  });

  app.delete('/api/owner/availability/:id', requireOwnerAuth, async (req, res) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        res.status(400).json({ error: 'Invalid block ID.' });
        return;
      }
      await db.delete(vehicleAvailability).where(eq(vehicleAvailability.id, id));
      res.json({ deleted: true });
    } catch (err) {
      console.error('DELETE /api/owner/availability/:id failed:', err);
      res.status(500).json({ error: 'Failed to remove availability block.' });
    }
  });

  // =========================================================================
  // VITE DEV / PROD STATIC SERVING
  // =========================================================================

  if (process.env['NODE_ENV'] !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(
      '/assets',
      express.static(path.join(distDir, 'assets'), {
        maxAge: '365d',
        immutable: true,
        etag: true,
      })
    );
    app.use(
      express.static(distDir, {
        maxAge: '1h',
        etag: true,
      })
    );
    app.get('*', (_req, res) => {
      res.setHeader('Cache-Control', 'no-cache');
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const server = app.listen(PORT, '0.0.0.0', () => {
    console.log(`AUTOCARES REHENE platform listening on http://0.0.0.0:${PORT}`);
  });

  const shutdown = (signal: string) => {
    console.log(`[server] Received ${signal}, shutting down gracefully...`);
    server.close(async () => {
      await closeDatabasePool().catch(() => {});
      process.exit(0);
    });
  };
  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

startServer().catch((err) => {
  console.error('Fatal server startup error:', err);
  process.exit(1);
});
