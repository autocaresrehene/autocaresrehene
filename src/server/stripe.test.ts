import test from 'node:test';
import assert from 'node:assert/strict';
import Stripe from 'stripe';
import {
  euroToCents,
  formatPaymentMethodLabel,
  resolveNextPaymentStatus,
} from './stripeService.ts';

test('euroToCents converts euro amounts accurately without floating point drift', () => {
  assert.equal(euroToCents(19.99), 1999);
  assert.equal(euroToCents(1.15), 115);
  assert.equal(euroToCents(2345.5), 234550);
  assert.equal(euroToCents(0), 0);
  assert.equal(euroToCents(-25), 0);
  assert.equal(euroToCents(Number.NaN), 0);
});

test('formatPaymentMethodLabel formats card brand, last4, and digital wallets cleanly', () => {
  assert.equal(formatPaymentMethodLabel('card', 'visa', '4242'), 'Visa •••• 4242');
  assert.equal(formatPaymentMethodLabel('card', 'mastercard', '4444'), 'Mastercard •••• 4444');
  assert.equal(formatPaymentMethodLabel('apple_pay', null, null), 'Apple Pay');
  assert.equal(formatPaymentMethodLabel('google_pay', null, null), 'Google Pay');
  assert.equal(formatPaymentMethodLabel('link', null, null), 'Link');
  assert.equal(formatPaymentMethodLabel('sepa_debit', null, null), 'Sepa Debit');
  assert.equal(formatPaymentMethodLabel(null, null, null), null);
});

test('resolveNextPaymentStatus prevents stale webhook regressions from paid/refunded states', () => {
  assert.equal(resolveNextPaymentStatus('refunded', 'paid'), 'refunded');
  assert.equal(resolveNextPaymentStatus('refunded', 'failed'), 'refunded');
  assert.equal(resolveNextPaymentStatus('partially_refunded', 'paid'), 'partially_refunded');
  assert.equal(resolveNextPaymentStatus('partially_refunded', 'refunded'), 'refunded');
  assert.equal(resolveNextPaymentStatus('paid', 'pending'), 'paid');
  assert.equal(resolveNextPaymentStatus('paid', 'failed'), 'paid');
  assert.equal(resolveNextPaymentStatus('paid', 'cancelled'), 'paid');
  assert.equal(resolveNextPaymentStatus('paid', 'partially_refunded'), 'partially_refunded');
  assert.equal(resolveNextPaymentStatus('paid', 'refunded'), 'refunded');
  assert.equal(resolveNextPaymentStatus('pending', 'paid'), 'paid');
  assert.equal(resolveNextPaymentStatus('failed', 'paid'), 'paid');
  assert.equal(resolveNextPaymentStatus('unpaid', 'processing'), 'processing');
});

test('Stripe SDK webhook signature verification accepts valid HMAC and rejects tampered payloads', () => {
  const stripe = new Stripe('sk_test_placeholder_for_signature_unit_test_only');
  const webhookSecret = 'whsec_unit_test_secret_123456';
  const payloadObj = {
    id: 'evt_test_sig_001',
    object: 'event',
    type: 'payment_intent.succeeded',
    data: {
      object: {
        id: 'pi_test_001',
        amount_received: 50000,
        currency: 'eur',
      },
    },
  };
  const payload = JSON.stringify(payloadObj);

  const validHeader = stripe.webhooks.generateTestHeaderString({
    payload,
    secret: webhookSecret,
  });

  const verified = stripe.webhooks.constructEvent(Buffer.from(payload, 'utf8'), validHeader, webhookSecret);
  assert.equal(verified.id, 'evt_test_sig_001');
  assert.equal(verified.type, 'payment_intent.succeeded');

  // Tampered payload must be rejected
  const tamperedPayload = payload.replace('50000', '100');
  assert.throws(() => {
    stripe.webhooks.constructEvent(Buffer.from(tamperedPayload, 'utf8'), validHeader, webhookSecret);
  });

  // Wrong secret must be rejected
  assert.throws(() => {
    stripe.webhooks.constructEvent(Buffer.from(payload, 'utf8'), validHeader, 'whsec_wrong_secret');
  });
});
