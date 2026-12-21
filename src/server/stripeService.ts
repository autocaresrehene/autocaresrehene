import crypto from 'node:crypto';
import Stripe from 'stripe';
import { and, desc, eq, inArray } from 'drizzle-orm';
import {
  bookings,
  customers,
  db,
  emailLogs,
  paymentRefunds,
  payments,
  stripeWebhookEvents,
  vehicleAvailability,
  vehicles,
} from '../db/index.ts';
import type {
  PaymentRecord,
  PaymentRefundRecord,
  PaymentStatus,
  QuotationSnapshot,
} from '../types/booking.ts';
import {
  sendPaymentFailedEmail,
  sendPaymentReceiptEmail,
  sendRefundConfirmationEmail,
} from './emailService.ts';
import { generateQuotationPdfBuffer } from './pdfGenerator.ts';

let stripeInstance: Stripe | null = null;
let lastKeyFingerprint = '';

export function isStripeConfigured(): boolean {
  const secret = process.env['STRIPE_SECRET_KEY']?.trim() || '';
  return secret.startsWith('sk_');
}

export function getStripeMode(): 'test' | 'live' | null {
  const secret = process.env['STRIPE_SECRET_KEY']?.trim() || '';
  if (secret.startsWith('sk_test_')) return 'test';
  if (secret.startsWith('sk_live_')) return 'live';
  return null;
}

export function getStripePublicConfig() {
  const publishableKey = process.env['STRIPE_PUBLISHABLE_KEY']?.trim() || '';
  const configured = isStripeConfigured() && publishableKey.startsWith('pk_');
  return {
    configured,
    publishableKey: configured ? publishableKey : null,
    currency: 'EUR' as const,
    mode: getStripeMode(),
    hostedCheckoutAvailable: isStripeConfigured(),
  };
}

export function getStripeClient(): Stripe {
  const secret = process.env['STRIPE_SECRET_KEY']?.trim();
  if (!secret || !secret.startsWith('sk_')) {
    throw new Error(
      'Stripe is not configured. Set STRIPE_SECRET_KEY and STRIPE_PUBLISHABLE_KEY in your environment variables.'
    );
  }
  const fp = secret.slice(0, 14);
  if (!stripeInstance || lastKeyFingerprint !== fp) {
    stripeInstance = new Stripe(secret, {
      maxNetworkRetries: 2,
      timeout: 15_000,
    });
    lastKeyFingerprint = fp;
  }
  return stripeInstance;
}

export function euroToCents(amountEur: number): number {
  const safe = Number(amountEur);
  if (!Number.isFinite(safe) || safe <= 0) return 0;
  return Math.round((safe + Number.EPSILON) * 100);
}

export function formatPaymentMethodLabel(
  methodType?: string | null,
  brand?: string | null,
  last4?: string | null
): string | null {
  const cleanBrand = brand ? brand.charAt(0).toUpperCase() + brand.slice(1) : null;
  if (cleanBrand && last4) return `${cleanBrand} •••• ${last4}`;
  if (methodType === 'apple_pay') return 'Apple Pay';
  if (methodType === 'google_pay') return 'Google Pay';
  if (methodType === 'link') return 'Link';
  if (methodType) return methodType.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
  return null;
}

function safeToIso(val: unknown): string {
  if (!val) return new Date().toISOString();
  if (val instanceof Date) return val.toISOString();
  try {
    const d = new Date(String(val));
    if (!Number.isNaN(d.getTime())) return d.toISOString();
  } catch {}
  return new Date().toISOString();
}

export function mapPaymentRow(
  row: typeof payments.$inferSelect,
  customer?: { fullName?: string | null; email?: string | null; phone?: string | null } | null,
  refundRows?: (typeof paymentRefunds.$inferSelect)[]
): PaymentRecord {
  const mappedRefunds: PaymentRefundRecord[] | undefined = refundRows?.map((r) => ({
    id: r.id,
    paymentId: r.paymentId,
    bookingId: r.bookingId,
    stripeRefundId: r.stripeRefundId,
    amount: Number(r.amount),
    currency: r.currency,
    reason: r.reason ?? null,
    status: r.status,
    createdByEmail: r.createdByEmail ?? null,
    createdAt: safeToIso(r.createdAt),
  }));
  return {
    id: row.id,
    bookingId: row.bookingId,
    customerId: row.customerId,
    bookingReference: row.bookingReference,
    stripeCustomerId: row.stripeCustomerId ?? null,
    stripeSessionId: row.stripeSessionId ?? null,
    stripePaymentIntentId: row.stripePaymentIntentId ?? null,
    transactionId: row.transactionId ?? null,
    amount: Number(row.amount),
    refundedAmount: Number(row.refundedAmount || 0),
    currency: row.currency || 'EUR',
    status: (row.status as PaymentStatus) || 'pending',
    paymentMethodType: row.paymentMethodType ?? null,
    cardBrand: row.cardBrand ?? null,
    cardLast4: row.cardLast4 ?? null,
    failureReason: row.failureReason ?? null,
    receiptUrl: row.receiptUrl ?? null,
    billingName: row.billingName ?? null,
    billingEmail: row.billingEmail ?? null,
    billingAddress: row.billingAddress ?? null,
    createdAt: safeToIso(row.createdAt),
    completedAt: row.completedAt ? safeToIso(row.completedAt) : null,
    updatedAt: safeToIso(row.updatedAt),
    customerName: customer?.fullName ?? row.billingName ?? null,
    customerEmail: customer?.email ?? row.billingEmail ?? null,
    customerPhone: customer?.phone ?? null,
    ...(mappedRefunds ? { refunds: mappedRefunds } : {}),
  };
}

/**
 * Computes authoritative server-side payment status transition without allowing
 * stale webhooks to regress a paid or refunded payment back to pending/failed.
 */
export function resolveNextPaymentStatus(
  current: PaymentStatus,
  incoming: PaymentStatus
): PaymentStatus {
  if (current === 'refunded') return 'refunded';
  if (current === 'partially_refunded' && incoming !== 'refunded') {
    return current;
  }
  if (
    current === 'paid' &&
    (incoming === 'pending' || incoming === 'processing' || incoming === 'cancelled' || incoming === 'failed')
  ) {
    return 'paid';
  }
  return incoming;
}

export async function getLatestPaymentForBooking(bookingId: number): Promise<PaymentRecord | null> {
  const rows = await db
    .select()
    .from(payments)
    .where(eq(payments.bookingId, bookingId))
    .orderBy(desc(payments.id))
    .limit(5);
  if (rows.length === 0) return null;
  // Prefer paid/refunded record over later failed/cancelled attempts
  const authoritative =
    rows.find((r) => r.status === 'paid' || r.status === 'partially_refunded' || r.status === 'refunded') ||
    rows[0];
  const refunds = await db
    .select()
    .from(paymentRefunds)
    .where(eq(paymentRefunds.paymentId, authoritative.id))
    .orderBy(desc(paymentRefunds.id));
  return mapPaymentRow(authoritative, null, refunds);
}

async function blockVehicleForConfirmedBooking(bookingId: number): Promise<void> {
  const [booking] = await db.select().from(bookings).where(eq(bookings.id, bookingId)).limit(1);
  if (!booking) return;
  const spanEnd =
    booking.tripType === 'return' && booking.returnDate ? booking.returnDate : booking.outboundDate;
  await db.delete(vehicleAvailability).where(eq(vehicleAvailability.bookingId, booking.id));
  await db.insert(vehicleAvailability).values({
    vehicleId: booking.vehicleId,
    startDate: booking.outboundDate,
    endDate: spanEnd,
    reason: 'booking',
    bookingId: booking.id,
    notes: `Paid & confirmed booking ${booking.reference}`,
  });
}

async function extractChargeDetails(
  stripe: Stripe,
  paymentIntentId: string | null
): Promise<{
  transactionId: string | null;
  paymentMethodType: string | null;
  cardBrand: string | null;
  cardLast4: string | null;
  receiptUrl: string | null;
  failureReason: string | null;
}> {
  if (!paymentIntentId) {
    return {
      transactionId: null,
      paymentMethodType: null,
      cardBrand: null,
      cardLast4: null,
      receiptUrl: null,
      failureReason: null,
    };
  }
  try {
    const pi = await stripe.paymentIntents.retrieve(paymentIntentId, {
      expand: ['latest_charge'],
    });
    const charge =
      pi.latest_charge && typeof pi.latest_charge === 'object' ? (pi.latest_charge as Stripe.Charge) : null;
    const pmDetails = charge?.payment_method_details;
    const walletType = pmDetails?.card?.wallet?.type || null;
    const methodType = walletType || pmDetails?.type || pi.payment_method_types?.[0] || null;
    return {
      transactionId: charge?.id || pi.id,
      paymentMethodType: methodType,
      cardBrand: pmDetails?.card?.brand || null,
      cardLast4: pmDetails?.card?.last4 || null,
      receiptUrl: charge?.receipt_url || null,
      failureReason: pi.last_payment_error?.message || null,
    };
  } catch (err) {
    console.warn('[stripe] Failed to expand PaymentIntent details:', err);
    return {
      transactionId: paymentIntentId,
      paymentMethodType: null,
      cardBrand: null,
      cardLast4: null,
      receiptUrl: null,
      failureReason: null,
    };
  }
}

export interface SnapshotResolverFn {
  (reference: string): Promise<{ snapshot: QuotationSnapshot; status: string } | null>;
}

export interface OwnerEmailResolverFn {
  (): Promise<string | null>;
}

export async function finalizePaidPayment(params: {
  paymentRowId: number;
  stripePaymentIntentId?: string | null;
  stripeCustomerId?: string | null;
  eventId?: string | null;
  resolveSnapshot: SnapshotResolverFn;
  resolveOwnerEmail: OwnerEmailResolverFn;
}): Promise<PaymentRecord | null> {
  const [existing] = await db
    .select()
    .from(payments)
    .where(eq(payments.id, params.paymentRowId))
    .limit(1);
  if (!existing) return null;

  const alreadyPaid =
    existing.status === 'paid' ||
    existing.status === 'partially_refunded' ||
    existing.status === 'refunded';

  const piId = params.stripePaymentIntentId || existing.stripePaymentIntentId || null;
  const details = isStripeConfigured()
    ? await extractChargeDetails(getStripeClient(), piId)
    : {
        transactionId: piId || existing.transactionId,
        paymentMethodType: existing.paymentMethodType,
        cardBrand: existing.cardBrand,
        cardLast4: existing.cardLast4,
        receiptUrl: existing.receiptUrl,
        failureReason: null,
      };

  const nextStatus = resolveNextPaymentStatus(existing.status as PaymentStatus, 'paid');
  const completedAt = existing.completedAt || new Date();

  await db
    .update(payments)
    .set({
      status: nextStatus,
      stripePaymentIntentId: piId,
      stripeCustomerId: params.stripeCustomerId || existing.stripeCustomerId,
      transactionId: details.transactionId || existing.transactionId,
      paymentMethodType: details.paymentMethodType || existing.paymentMethodType,
      cardBrand: details.cardBrand || existing.cardBrand,
      cardLast4: details.cardLast4 || existing.cardLast4,
      receiptUrl: details.receiptUrl || existing.receiptUrl,
      failureReason: null,
      completedAt,
      lastWebhookEventId: params.eventId || existing.lastWebhookEventId,
      updatedAt: new Date(),
    })
    .where(eq(payments.id, existing.id));

  await db
    .update(bookings)
    .set({
      paymentStatus: nextStatus,
      status: 'confirmed',
      updatedAt: new Date(),
    })
    .where(eq(bookings.id, existing.bookingId));

  // Block vehicle dates against double bookings upon payment confirmation
  try {
    await blockVehicleForConfirmedBooking(existing.bookingId);
  } catch (blkErr) {
    console.error('[stripe] Failed to create availability block:', blkErr);
  }

  // Send receipt & booking confirmation email ONCE when transitioning to paid
  if (!alreadyPaid) {
    try {
      const resolved = await params.resolveSnapshot(existing.bookingReference);
      const ownerCopyEmail = await params.resolveOwnerEmail();
      if (resolved) {
        const methodLabel = formatPaymentMethodLabel(
          details.paymentMethodType,
          details.cardBrand,
          details.cardLast4
        );
        const pdfBuffer = await generateQuotationPdfBuffer(resolved.snapshot, {
          status: nextStatus,
          transactionId: details.transactionId || piId,
          paymentMethodLabel: methodLabel,
          paidAt: completedAt.toISOString(),
          amountPaid: Number(existing.amount),
          refundedAmount: Number(existing.refundedAmount || 0),
        });
        const emailResult = await sendPaymentReceiptEmail(
          resolved.snapshot.customer.email,
          resolved.snapshot,
          pdfBuffer,
          {
            ownerCopyEmail,
            transactionId: details.transactionId || piId || existing.bookingReference,
            amountPaid: Number(existing.amount),
            paidAtIso: completedAt.toISOString(),
            paymentMethodLabel: methodLabel,
            receiptUrl: details.receiptUrl,
          }
        );
        await db.insert(emailLogs).values({
          bookingId: existing.bookingId,
          quotationReference: existing.bookingReference,
          recipientEmail:
            ownerCopyEmail && ownerCopyEmail !== resolved.snapshot.customer.email.toLowerCase()
              ? `${resolved.snapshot.customer.email} (CC: ${ownerCopyEmail})`
              : resolved.snapshot.customer.email,
          subject: `Payment Receipt & Booking Confirmation ${existing.bookingReference}`,
          status: emailResult.status,
          errorMessage: emailResult.errorMessage ?? null,
        });
      }
    } catch (mailErr) {
      console.error('[stripe] Payment receipt email failed:', mailErr);
    }
  }

  return getLatestPaymentForBooking(existing.bookingId);
}

export async function markPaymentFailed(params: {
  paymentRowId: number;
  failureReason?: string | null;
  eventId?: string | null;
  siteOrigin: string;
  resolveSnapshot: SnapshotResolverFn;
  resolveOwnerEmail: OwnerEmailResolverFn;
}): Promise<PaymentRecord | null> {
  const [existing] = await db
    .select()
    .from(payments)
    .where(eq(payments.id, params.paymentRowId))
    .limit(1);
  if (!existing) return null;

  const nextStatus = resolveNextPaymentStatus(existing.status as PaymentStatus, 'failed');
  if (nextStatus !== 'failed') {
    return getLatestPaymentForBooking(existing.bookingId);
  }

  const alreadyFailed = existing.status === 'failed';
  await db
    .update(payments)
    .set({
      status: 'failed',
      failureReason: params.failureReason || existing.failureReason || 'Payment declined',
      lastWebhookEventId: params.eventId || existing.lastWebhookEventId,
      updatedAt: new Date(),
    })
    .where(eq(payments.id, existing.id));

  await db
    .update(bookings)
    .set({ paymentStatus: 'failed', updatedAt: new Date() })
    .where(eq(bookings.id, existing.bookingId));

  if (!alreadyFailed) {
    try {
      const resolved = await params.resolveSnapshot(existing.bookingReference);
      const ownerCopyEmail = await params.resolveOwnerEmail();
      if (resolved) {
        const retryUrl = `${params.siteOrigin}/checkout?ref=${encodeURIComponent(existing.bookingReference)}`;
        await sendPaymentFailedEmail(resolved.snapshot.customer.email, resolved.snapshot, {
          ownerCopyEmail,
          amount: Number(existing.amount),
          failureReason: params.failureReason || null,
          retryUrl,
        });
      }
    } catch (mailErr) {
      console.error('[stripe] Payment failed notification error:', mailErr);
    }
  }

  return getLatestPaymentForBooking(existing.bookingId);
}

export async function createOrReuseCheckoutSession(params: {
  reference: string;
  siteOrigin: string;
  billingName?: string | null;
  billingEmail?: string | null;
  billingPhone?: string | null;
  billingAddress?: string | null;
}): Promise<{ sessionId: string; url: string; paymentId: number; amount: number; currency: string }> {
  const stripe = getStripeClient();
  const [booking] = await db
    .select()
    .from(bookings)
    .where(eq(bookings.reference, params.reference))
    .limit(1);
  if (!booking) {
    throw Object.assign(new Error('Booking not found.'), { statusCode: 404 });
  }
  const existingPaid = await db
    .select()
    .from(payments)
    .where(
      and(
        eq(payments.bookingId, booking.id),
        inArray(payments.status, ['paid', 'partially_refunded', 'refunded'])
      )
    )
    .limit(1);
  if (existingPaid.length > 0) {
    throw Object.assign(new Error('This booking has already been paid.'), { statusCode: 409 });
  }

  const [customer] = await db
    .select()
    .from(customers)
    .where(eq(customers.id, booking.customerId))
    .limit(1);
  const [vehicle] = await db
    .select()
    .from(vehicles)
    .where(eq(vehicles.id, booking.vehicleId))
    .limit(1);

  const amountEur = Number(booking.totalAmount);
  const amountCents = euroToCents(amountEur);
  if (amountCents < 50) {
    throw Object.assign(new Error('Invalid booking amount for online payment.'), { statusCode: 400 });
  }

  // Reuse an open valid Checkout session for this booking to avoid duplicate sessions
  const recentSessions = await db
    .select()
    .from(payments)
    .where(and(eq(payments.bookingId, booking.id), eq(payments.status, 'pending')))
    .orderBy(desc(payments.id))
    .limit(3);

  for (const prev of recentSessions) {
    if (prev.stripeSessionId && prev.amountCents === amountCents) {
      try {
        const s = await stripe.checkout.sessions.retrieve(prev.stripeSessionId);
        if (s.status === 'open' && s.url) {
          return {
            sessionId: s.id,
            url: s.url,
            paymentId: prev.id,
            amount: amountEur,
            currency: 'EUR',
          };
        }
      } catch {}
    }
  }

  const idempotencyKey = `ar-cs-${booking.reference}-${amountCents}-${crypto.randomUUID().slice(0, 8)}`;
  const customerEmail = (params.billingEmail || customer?.email || '').trim().toLowerCase() || undefined;
  const routeText = booking.destination
    ? `${booking.departureLocation} → ${booking.destination}`
    : booking.departureLocation;

  const session = await stripe.checkout.sessions.create(
    {
      mode: 'payment',
      currency: 'eur',
      customer_email: customerEmail,
      client_reference_id: booking.reference,
      billing_address_collection: 'auto',
      phone_number_collection: { enabled: true },
      payment_intent_data: {
        description: `AUTOCARES REHENE — ${booking.reference}`,
        metadata: {
          booking_id: String(booking.id),
          booking_reference: booking.reference,
          customer_id: String(booking.customerId),
        },
      },
      line_items: [
        {
          price_data: {
            currency: 'eur',
            unit_amount: amountCents,
            product_data: {
              name: `AUTOCARES REHENE — ${booking.reference}`,
              description: `${vehicle?.name || 'Private Coach'} | ${routeText} | ${booking.outboundDate}`.slice(0, 480),
            },
          },
          quantity: 1,
        },
      ],
      metadata: {
        booking_id: String(booking.id),
        booking_reference: booking.reference,
        customer_id: String(booking.customerId),
      },
      success_url: `${params.siteOrigin}/payment-success?ref=${encodeURIComponent(booking.reference)}&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${params.siteOrigin}/payment-cancelled?ref=${encodeURIComponent(booking.reference)}&session_id={CHECKOUT_SESSION_ID}`,
    },
    { idempotencyKey }
  );

  if (!session.url) {
    throw new Error('Stripe did not return a checkout URL.');
  }

  const [ins] = await db.insert(payments).values({
    bookingId: booking.id,
    customerId: booking.customerId,
    bookingReference: booking.reference,
    stripeCustomerId: typeof session.customer === 'string' ? session.customer : null,
    stripeSessionId: session.id,
    stripePaymentIntentId:
      typeof session.payment_intent === 'string' ? session.payment_intent : null,
    amountCents,
    amount: amountEur.toFixed(2),
    refundedAmount: '0.00',
    currency: 'EUR',
    status: 'pending',
    billingName: params.billingName || customer?.fullName || null,
    billingEmail: customerEmail || null,
    billingAddress: params.billingAddress || null,
    idempotencyKey,
  });

  await db
    .update(bookings)
    .set({ paymentStatus: 'pending', updatedAt: new Date() })
    .where(eq(bookings.id, booking.id));

  return {
    sessionId: session.id,
    url: session.url,
    paymentId: Number(ins.insertId),
    amount: amountEur,
    currency: 'EUR',
  };
}

export async function createOrReusePaymentIntent(params: {
  reference: string;
  billingName?: string | null;
  billingEmail?: string | null;
  billingPhone?: string | null;
  billingAddress?: string | null;
}): Promise<{
  clientSecret: string;
  paymentIntentId: string;
  paymentId: number;
  amount: number;
  currency: string;
}> {
  const stripe = getStripeClient();
  const [booking] = await db
    .select()
    .from(bookings)
    .where(eq(bookings.reference, params.reference))
    .limit(1);
  if (!booking) {
    throw Object.assign(new Error('Booking not found.'), { statusCode: 404 });
  }

  const existingPaid = await db
    .select()
    .from(payments)
    .where(
      and(
        eq(payments.bookingId, booking.id),
        inArray(payments.status, ['paid', 'partially_refunded', 'refunded'])
      )
    )
    .limit(1);
  if (existingPaid.length > 0) {
    throw Object.assign(new Error('This booking has already been paid.'), { statusCode: 409 });
  }

  const [customer] = await db
    .select()
    .from(customers)
    .where(eq(customers.id, booking.customerId))
    .limit(1);

  const amountEur = Number(booking.totalAmount);
  const amountCents = euroToCents(amountEur);
  if (amountCents < 50) {
    throw Object.assign(new Error('Invalid booking amount for online payment.'), { statusCode: 400 });
  }

  // Reuse an active PaymentIntent for this booking & exact amount (prevents duplicate charges!)
  const recentIntents = await db
    .select()
    .from(payments)
    .where(and(eq(payments.bookingId, booking.id), eq(payments.status, 'pending')))
    .orderBy(desc(payments.id))
    .limit(3);

  for (const prev of recentIntents) {
    if (prev.stripePaymentIntentId && !prev.stripeSessionId && prev.amountCents === amountCents) {
      try {
        const pi = await stripe.paymentIntents.retrieve(prev.stripePaymentIntentId);
        if (
          pi.client_secret &&
          (pi.status === 'requires_payment_method' ||
            pi.status === 'requires_confirmation' ||
            pi.status === 'requires_action')
        ) {
          return {
            clientSecret: pi.client_secret,
            paymentIntentId: pi.id,
            paymentId: prev.id,
            amount: amountEur,
            currency: 'EUR',
          };
        }
      } catch {}
    }
  }

  const email = (params.billingEmail || customer?.email || '').trim().toLowerCase() || undefined;
  const idempotencyKey = `ar-pi-${booking.reference}-${amountCents}-${crypto.randomUUID().slice(0, 8)}`;

  const pi = await stripe.paymentIntents.create(
    {
      amount: amountCents,
      currency: 'eur',
      automatic_payment_methods: { enabled: true },
      receipt_email: email,
      description: `AUTOCARES REHENE — ${booking.reference}`,
      metadata: {
        booking_id: String(booking.id),
        booking_reference: booking.reference,
        customer_id: String(booking.customerId),
      },
    },
    { idempotencyKey }
  );

  if (!pi.client_secret) {
    throw new Error('Stripe did not return a PaymentIntent client secret.');
  }

  const [ins] = await db.insert(payments).values({
    bookingId: booking.id,
    customerId: booking.customerId,
    bookingReference: booking.reference,
    stripePaymentIntentId: pi.id,
    transactionId: pi.id,
    amountCents,
    amount: amountEur.toFixed(2),
    refundedAmount: '0.00',
    currency: 'EUR',
    status: 'pending',
    billingName: params.billingName || customer?.fullName || null,
    billingEmail: email || null,
    billingAddress: params.billingAddress || null,
    idempotencyKey,
  });

  await db
    .update(bookings)
    .set({ paymentStatus: 'pending', updatedAt: new Date() })
    .where(eq(bookings.id, booking.id));

  return {
    clientSecret: pi.client_secret,
    paymentIntentId: pi.id,
    paymentId: Number(ins.insertId),
    amount: amountEur,
    currency: 'EUR',
  };
}

export async function verifyAuthoritativePaymentStatus(params: {
  reference: string;
  sessionId?: string | null;
  paymentIntentId?: string | null;
  siteOrigin: string;
  resolveSnapshot: SnapshotResolverFn;
  resolveOwnerEmail: OwnerEmailResolverFn;
}): Promise<{ payment: PaymentRecord | null; bookingPaymentStatus: PaymentStatus }> {
  const [booking] = await db
    .select()
    .from(bookings)
    .where(eq(bookings.reference, params.reference))
    .limit(1);
  if (!booking) {
    throw Object.assign(new Error('Booking not found.'), { statusCode: 404 });
  }

  // Locate target payment row strictly scoped to this booking
  let targetRow: (typeof payments.$inferSelect) | undefined;
  if (params.sessionId) {
    const [bySession] = await db
      .select()
      .from(payments)
      .where(and(eq(payments.bookingId, booking.id), eq(payments.stripeSessionId, params.sessionId)))
      .limit(1);
    targetRow = bySession;
  } else if (params.paymentIntentId) {
    const [byPi] = await db
      .select()
      .from(payments)
      .where(
        and(
          eq(payments.bookingId, booking.id),
          eq(payments.stripePaymentIntentId, params.paymentIntentId)
        )
      )
      .limit(1);
    targetRow = byPi;
  }

  if (!targetRow) {
    const latest = await getLatestPaymentForBooking(booking.id);
    if (latest) {
      return {
        payment: latest,
        bookingPaymentStatus: (booking.paymentStatus as PaymentStatus) || latest.status,
      };
    }
    return {
      payment: null,
      bookingPaymentStatus: (booking.paymentStatus as PaymentStatus) || 'unpaid',
    };
  }

  // Sync live with Stripe if not yet in a terminal paid/refunded state
  if (
    isStripeConfigured() &&
    targetRow.status !== 'paid' &&
    targetRow.status !== 'refunded' &&
    targetRow.status !== 'partially_refunded'
  ) {
    const stripe = getStripeClient();
    try {
      if (targetRow.stripeSessionId) {
        const session = await stripe.checkout.sessions.retrieve(targetRow.stripeSessionId);
        if (session.payment_status === 'paid') {
          const updated = await finalizePaidPayment({
            paymentRowId: targetRow.id,
            stripePaymentIntentId:
              typeof session.payment_intent === 'string' ? session.payment_intent : null,
            stripeCustomerId: typeof session.customer === 'string' ? session.customer : null,
            resolveSnapshot: params.resolveSnapshot,
            resolveOwnerEmail: params.resolveOwnerEmail,
          });
          return { payment: updated, bookingPaymentStatus: updated?.status || 'paid' };
        }
        if (session.status === 'expired') {
          await db
            .update(payments)
            .set({ status: 'cancelled', updatedAt: new Date() })
            .where(eq(payments.id, targetRow.id));
          await db
            .update(bookings)
            .set({ paymentStatus: 'cancelled', updatedAt: new Date() })
            .where(eq(bookings.id, booking.id));
        }
      } else if (targetRow.stripePaymentIntentId) {
        const pi = await stripe.paymentIntents.retrieve(targetRow.stripePaymentIntentId);
        if (pi.status === 'succeeded') {
          const updated = await finalizePaidPayment({
            paymentRowId: targetRow.id,
            stripePaymentIntentId: pi.id,
            stripeCustomerId: typeof pi.customer === 'string' ? pi.customer : null,
            resolveSnapshot: params.resolveSnapshot,
            resolveOwnerEmail: params.resolveOwnerEmail,
          });
          return { payment: updated, bookingPaymentStatus: updated?.status || 'paid' };
        }
        if (pi.status === 'processing') {
          await db
            .update(payments)
            .set({ status: 'processing', updatedAt: new Date() })
            .where(eq(payments.id, targetRow.id));
          await db
            .update(bookings)
            .set({ paymentStatus: 'processing', updatedAt: new Date() })
            .where(eq(bookings.id, booking.id));
        } else if (pi.status === 'canceled') {
          await db
            .update(payments)
            .set({ status: 'cancelled', updatedAt: new Date() })
            .where(eq(payments.id, targetRow.id));
          await db
            .update(bookings)
            .set({ paymentStatus: 'cancelled', updatedAt: new Date() })
            .where(eq(bookings.id, booking.id));
        } else if (pi.status === 'requires_payment_method' && pi.last_payment_error) {
          const updated = await markPaymentFailed({
            paymentRowId: targetRow.id,
            failureReason: pi.last_payment_error.message || 'Payment declined',
            siteOrigin: params.siteOrigin,
            resolveSnapshot: params.resolveSnapshot,
            resolveOwnerEmail: params.resolveOwnerEmail,
          });
          return { payment: updated, bookingPaymentStatus: updated?.status || 'failed' };
        }
      }
    } catch (err) {
      console.warn('[stripe] Live status verification warning:', err);
    }
  }

  const fresh = await getLatestPaymentForBooking(booking.id);
  const [freshBooking] = await db
    .select({ paymentStatus: bookings.paymentStatus })
    .from(bookings)
    .where(eq(bookings.id, booking.id))
    .limit(1);
  return {
    payment: fresh,
    bookingPaymentStatus: (freshBooking?.paymentStatus as PaymentStatus) || fresh?.status || 'unpaid',
  };
}

export async function processStripeWebhookEvent(params: {
  rawBody: Buffer;
  signature: string | undefined;
  siteOrigin: string;
  resolveSnapshot: SnapshotResolverFn;
  resolveOwnerEmail: OwnerEmailResolverFn;
}): Promise<{ received: boolean; duplicate?: boolean; eventType: string }> {
  const webhookSecret = process.env['STRIPE_WEBHOOK_SECRET']?.trim();
  if (!webhookSecret) {
    throw Object.assign(new Error('STRIPE_WEBHOOK_SECRET is not configured.'), { statusCode: 503 });
  }
  if (!params.signature) {
    throw Object.assign(new Error('Missing Stripe-Signature header.'), { statusCode: 400 });
  }

  const stripe = getStripeClient();
  const event = stripe.webhooks.constructEvent(params.rawBody, params.signature, webhookSecret);

  // Strict webhook idempotency check
  const [seen] = await db
    .select()
    .from(stripeWebhookEvents)
    .where(eq(stripeWebhookEvents.eventId, event.id))
    .limit(1);
  if (seen) {
    return { received: true, duplicate: true, eventType: event.type };
  }

  const findPaymentRow = async (opts: {
    sessionId?: string | null;
    paymentIntentId?: string | null;
    reference?: string | null;
  }) => {
    if (opts.sessionId) {
      const [row] = await db
        .select()
        .from(payments)
        .where(eq(payments.stripeSessionId, opts.sessionId))
        .limit(1);
      if (row) return row;
    }
    if (opts.paymentIntentId) {
      const [row] = await db
        .select()
        .from(payments)
        .where(eq(payments.stripePaymentIntentId, opts.paymentIntentId))
        .limit(1);
      if (row) return row;
    }
    if (opts.reference) {
      const [row] = await db
        .select()
        .from(payments)
        .where(eq(payments.bookingReference, opts.reference))
        .orderBy(desc(payments.id))
        .limit(1);
      if (row) return row;
    }
    return null;
  };

  switch (event.type) {
    case 'checkout.session.completed':
    case 'checkout.session.async_payment_succeeded': {
      const session = event.data.object as Stripe.Checkout.Session;
      const row = await findPaymentRow({
        sessionId: session.id,
        paymentIntentId: typeof session.payment_intent === 'string' ? session.payment_intent : null,
        reference: session.metadata?.['booking_reference'] || session.client_reference_id,
      });
      if (row && session.payment_status === 'paid') {
        await finalizePaidPayment({
          paymentRowId: row.id,
          stripePaymentIntentId:
            typeof session.payment_intent === 'string' ? session.payment_intent : null,
          stripeCustomerId: typeof session.customer === 'string' ? session.customer : null,
          eventId: event.id,
          resolveSnapshot: params.resolveSnapshot,
          resolveOwnerEmail: params.resolveOwnerEmail,
        });
      }
      break;
    }

    case 'checkout.session.async_payment_failed': {
      const session = event.data.object as Stripe.Checkout.Session;
      const row = await findPaymentRow({
        sessionId: session.id,
        reference: session.metadata?.['booking_reference'] || session.client_reference_id,
      });
      if (row) {
        await markPaymentFailed({
          paymentRowId: row.id,
          failureReason: 'Asynchronous payment failed.',
          eventId: event.id,
          siteOrigin: params.siteOrigin,
          resolveSnapshot: params.resolveSnapshot,
          resolveOwnerEmail: params.resolveOwnerEmail,
        });
      }
      break;
    }

    case 'checkout.session.expired': {
      const session = event.data.object as Stripe.Checkout.Session;
      const row = await findPaymentRow({
        sessionId: session.id,
        reference: session.metadata?.['booking_reference'] || session.client_reference_id,
      });
      if (row) {
        const nextStatus = resolveNextPaymentStatus(row.status as PaymentStatus, 'cancelled');
        if (nextStatus === 'cancelled') {
          await db
            .update(payments)
            .set({ status: 'cancelled', lastWebhookEventId: event.id, updatedAt: new Date() })
            .where(eq(payments.id, row.id));
          await db
            .update(bookings)
            .set({ paymentStatus: 'cancelled', updatedAt: new Date() })
            .where(eq(bookings.id, row.bookingId));
        }
      }
      break;
    }

    case 'payment_intent.succeeded': {
      const pi = event.data.object as Stripe.PaymentIntent;
      const row = await findPaymentRow({
        paymentIntentId: pi.id,
        reference: pi.metadata?.['booking_reference'] || null,
      });
      if (row) {
        await finalizePaidPayment({
          paymentRowId: row.id,
          stripePaymentIntentId: pi.id,
          stripeCustomerId: typeof pi.customer === 'string' ? pi.customer : null,
          eventId: event.id,
          resolveSnapshot: params.resolveSnapshot,
          resolveOwnerEmail: params.resolveOwnerEmail,
        });
      }
      break;
    }

    case 'payment_intent.processing': {
      const pi = event.data.object as Stripe.PaymentIntent;
      const row = await findPaymentRow({
        paymentIntentId: pi.id,
        reference: pi.metadata?.['booking_reference'] || null,
      });
      if (row) {
        const nextStatus = resolveNextPaymentStatus(row.status as PaymentStatus, 'processing');
        if (nextStatus === 'processing') {
          await db
            .update(payments)
            .set({ status: 'processing', lastWebhookEventId: event.id, updatedAt: new Date() })
            .where(eq(payments.id, row.id));
          await db
            .update(bookings)
            .set({ paymentStatus: 'processing', updatedAt: new Date() })
            .where(eq(bookings.id, row.bookingId));
        }
      }
      break;
    }

    case 'payment_intent.payment_failed': {
      const pi = event.data.object as Stripe.PaymentIntent;
      const row = await findPaymentRow({
        paymentIntentId: pi.id,
        reference: pi.metadata?.['booking_reference'] || null,
      });
      if (row) {
        await markPaymentFailed({
          paymentRowId: row.id,
          failureReason: pi.last_payment_error?.message || 'Payment declined',
          eventId: event.id,
          siteOrigin: params.siteOrigin,
          resolveSnapshot: params.resolveSnapshot,
          resolveOwnerEmail: params.resolveOwnerEmail,
        });
      }
      break;
    }

    case 'charge.refunded': {
      const charge = event.data.object as Stripe.Charge;
      const piId = typeof charge.payment_intent === 'string' ? charge.payment_intent : null;
      const row = await findPaymentRow({ paymentIntentId: piId });
      if (row) {
        const refundedEur = Math.round(((charge.amount_refunded || 0) / 100) * 100) / 100;
        const totalEur = Number(row.amount);
        const nextStatus: PaymentStatus =
          refundedEur >= totalEur - 0.01 ? 'refunded' : refundedEur > 0 ? 'partially_refunded' : (row.status as PaymentStatus);
        await db
          .update(payments)
          .set({
            refundedAmount: refundedEur.toFixed(2),
            status: nextStatus,
            lastWebhookEventId: event.id,
            updatedAt: new Date(),
          })
          .where(eq(payments.id, row.id));
        await db
          .update(bookings)
          .set({ paymentStatus: nextStatus, updatedAt: new Date() })
          .where(eq(bookings.id, row.bookingId));
      }
      break;
    }

    default:
      break;
  }

  // Record processed event ID so retries are safely skipped
  await db.insert(stripeWebhookEvents).values({
    eventId: event.id,
    eventType: event.type,
  });

  return { received: true, eventType: event.type };
}

export async function issueAdminRefund(params: {
  paymentId: number;
  amountEur?: number | null; // omit or null for full remaining balance
  reason?: string | null;
  adminEmail: string;
  resolveSnapshot: SnapshotResolverFn;
  resolveOwnerEmail: OwnerEmailResolverFn;
}): Promise<{ payment: PaymentRecord; refund: PaymentRefundRecord }> {
  const stripe = getStripeClient();
  const [row] = await db.select().from(payments).where(eq(payments.id, params.paymentId)).limit(1);
  if (!row) {
    throw Object.assign(new Error('Payment record not found.'), { statusCode: 404 });
  }
  if (row.status !== 'paid' && row.status !== 'partially_refunded') {
    throw Object.assign(new Error('Only paid or partially refunded transactions can be refunded.'), {
      statusCode: 400,
    });
  }
  if (!row.stripePaymentIntentId) {
    throw Object.assign(new Error('Missing Stripe PaymentIntent ID for this payment.'), {
      statusCode: 400,
    });
  }

  const totalAmount = Number(row.amount);
  const alreadyRefunded = Number(row.refundedAmount || 0);
  const remaining = Math.round((totalAmount - alreadyRefunded) * 100) / 100;
  if (remaining <= 0) {
    throw Object.assign(new Error('This payment has already been fully refunded.'), {
      statusCode: 400,
    });
  }

  const refundEur =
    params.amountEur !== undefined && params.amountEur !== null
      ? Math.round(Number(params.amountEur) * 100) / 100
      : remaining;

  if (!Number.isFinite(refundEur) || refundEur <= 0 || refundEur > remaining + 0.001) {
    throw Object.assign(
      new Error(`Refund amount must be between €0.01 and €${remaining.toFixed(2)}.`),
      { statusCode: 400 }
    );
  }

  const refundCents = euroToCents(Math.min(refundEur, remaining));
  const stripeRefund = await stripe.refunds.create(
    {
      payment_intent: row.stripePaymentIntentId,
      amount: refundCents,
      reason: 'requested_by_customer',
      metadata: {
        booking_reference: row.bookingReference,
        admin_email: params.adminEmail,
        note: (params.reason || '').slice(0, 200),
      },
    },
    { idempotencyKey: `ar-refund-${row.id}-${refundCents}-${alreadyRefunded.toFixed(2)}` }
  );

  const actualRefundEur = Math.round((stripeRefund.amount / 100) * 100) / 100;
  const newRefundedTotal = Math.round((alreadyRefunded + actualRefundEur) * 100) / 100;
  const nextStatus: PaymentStatus =
    newRefundedTotal >= totalAmount - 0.01 ? 'refunded' : 'partially_refunded';

  const [ins] = await db.insert(paymentRefunds).values({
    paymentId: row.id,
    bookingId: row.bookingId,
    stripeRefundId: stripeRefund.id,
    amount: actualRefundEur.toFixed(2),
    currency: 'EUR',
    reason: params.reason || null,
    status: stripeRefund.status || 'succeeded',
    createdByEmail: params.adminEmail,
  });

  await db
    .update(payments)
    .set({
      refundedAmount: newRefundedTotal.toFixed(2),
      status: nextStatus,
      updatedAt: new Date(),
    })
    .where(eq(payments.id, row.id));

  await db
    .update(bookings)
    .set({
      paymentStatus: nextStatus,
      ...(nextStatus === 'refunded' ? { status: 'cancelled' } : {}),
      updatedAt: new Date(),
    })
    .where(eq(bookings.id, row.bookingId));

  try {
    const resolved = await params.resolveSnapshot(row.bookingReference);
    const ownerCopyEmail = await params.resolveOwnerEmail();
    if (resolved) {
      await sendRefundConfirmationEmail(resolved.snapshot.customer.email, resolved.snapshot, {
        ownerCopyEmail,
        refundId: stripeRefund.id,
        refundAmount: actualRefundEur,
        totalPaid: totalAmount,
        isFullRefund: nextStatus === 'refunded',
        reason: params.reason || null,
      });
    }
  } catch (mailErr) {
    console.error('[stripe] Refund email failed:', mailErr);
  }

  const [createdRefund] = await db
    .select()
    .from(paymentRefunds)
    .where(eq(paymentRefunds.id, Number(ins.insertId)))
    .limit(1);
  const updatedPayment = await getLatestPaymentForBooking(row.bookingId);
  return {
    payment: updatedPayment!,
    refund: {
      id: createdRefund.id,
      paymentId: createdRefund.paymentId,
      bookingId: createdRefund.bookingId,
      stripeRefundId: createdRefund.stripeRefundId,
      amount: Number(createdRefund.amount),
      currency: createdRefund.currency,
      reason: createdRefund.reason ?? null,
      status: createdRefund.status,
      createdByEmail: createdRefund.createdByEmail ?? null,
      createdAt: safeToIso(createdRefund.createdAt),
    },
  };
}
