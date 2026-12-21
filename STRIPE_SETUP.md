# Stripe Payment Gateway Setup Guide — AUTOCARES REHENE

This guide explains how to connect **Stripe Test Mode** and later switch safely to **Stripe Live Mode** for the AUTOCARES REHENE platform (`https://getquote.autocaresrehene.com`).

> **Security rule:** Never commit real Stripe keys to Git or share `STRIPE_SECRET_KEY` / `STRIPE_WEBHOOK_SECRET` in frontend code. Only configure them as server environment variables.

---

## 1. Environment Variables Required

Add these three variables in your **Hostinger hPanel** (Websites → Node.js App → Environment Variables) or local `.env`:

```env
STRIPE_PUBLISHABLE_KEY=
STRIPE_SECRET_KEY=
STRIPE_WEBHOOK_SECRET=
```

| Variable | Prefix (Test Mode) | Prefix (Live Mode) | Exposed to Browser? |
| --- | --- | --- | --- |
| `STRIPE_PUBLISHABLE_KEY` | `pk_test_...` | `pk_live_...` | Yes (via `GET /api/payments/config`) |
| `STRIPE_SECRET_KEY` | `sk_test_...` | `sk_live_...` | **NO** (server only) |
| `STRIPE_WEBHOOK_SECRET` | `whsec_...` | `whsec_...` | **NO** (server only) |

---

## 2. Get Your API Keys from Stripe Dashboard

1. Sign in to [Stripe Dashboard](https://dashboard.stripe.com/).
2. Toggle **Test mode** ON (top right switch) first.
3. Go to **Developers → API keys**.
4. Copy:
   - **Publishable key** (`pk_test_...`) → `STRIPE_PUBLISHABLE_KEY`
   - **Secret key** (`sk_test_...`) → `STRIPE_SECRET_KEY`
5. Ensure your Stripe account has **EUR (`€`)** enabled and activate desired payment methods under **Settings → Payment methods**:
   - Cards (Visa, Mastercard, American Express)
   - Apple Pay & Google Pay (requires registering your domain `getquote.autocaresrehene.com` under **Settings → Payment methods → Apple Pay** for Apple Pay)

---

## 3. Configure the Production Webhook Endpoint

Webhooks are the **authoritative source** of payment confirmation, failures, expirations, and refunds.

1. In Stripe Dashboard (Test mode first), go to **Developers → Webhooks → Add endpoint**.
2. Set **Endpoint URL** to:
   ```text
   https://getquote.autocaresrehene.com/api/stripe/webhook
   ```
3. Subscribe to these **8 events**:
   - `checkout.session.completed`
   - `checkout.session.async_payment_succeeded`
   - `checkout.session.async_payment_failed`
   - `checkout.session.expired`
   - `payment_intent.succeeded`
   - `payment_intent.processing`
   - `payment_intent.payment_failed`
   - `charge.refunded`
4. Click **Add endpoint**.
5. Open the created endpoint, click **Reveal** under **Signing secret**, and copy `whsec_...` into `STRIPE_WEBHOOK_SECRET`.
6. Restart/redeploy the Node.js app in Hostinger so the new environment variables take effect.

---

## 4. Database Tables (Auto-Migrated)

On startup, `ensureMysqlSchemaReady()` automatically creates/updates these tables in MySQL (also included in `schema.sql`):

- `payments` — Transaction ledger linked to `bookings` & `customers` (stores Stripe Customer ID, Checkout Session ID, PaymentIntent ID, Charge ID, EUR amount, refunded amount, status, card brand/last4 only — **never** card numbers or CVV).
- `payment_refunds` — Full/partial refund audit log linked to `payments` and admin email.
- `stripe_webhook_events` — Idempotency table storing processed Stripe event IDs (`evt_...`).
- `bookings.payment_status` — Fast lookup column (`unpaid`, `pending`, `processing`, `paid`, `failed`, `cancelled`, `partially_refunded`, `refunded`).

---

## 5. Testing Locally with Stripe CLI

```bash
# Install Stripe CLI and authenticate
stripe login

# Forward Test Mode webhook events to local server
stripe listen --forward-to http://localhost:3000/api/stripe/webhook
```

Copy the printed `whsec_...` signing secret into your local `.env` as `STRIPE_WEBHOOK_SECRET`.

### Stripe Test Cards to Verify Every Flow

| Scenario | Card Number | Expected Outcome |
| --- | --- | --- |
| Successful payment | `4242 4242 4242 4242` | Redirects to `/payment-success`, webhook marks `paid`, confirms booking, blocks coach dates, sends receipt PDF email |
| 3D Secure / SCA required | `4000 0025 0000 3155` | Triggers 3DS challenge modal, completes to `paid` |
| Generic decline | `4000 0000 0000 0002` | Redirects to `/payment-failed`, sends failure email with retry link, does **not** create duplicate booking |
| Insufficient funds | `4000 0000 0000 9995` | Fails cleanly, retry reuses existing booking |
| Cancelled checkout | Close/Cancel on Stripe Checkout | Redirects to `/payment-cancelled`, allows continuing payment |

Use any future expiry date (e.g., `12/30`), any 3-digit CVC (`424`), and any postal code.

---

## 6. Switching from Test Mode to Live Mode

Only switch after completing Test Mode verification:

1. Toggle **Test mode** OFF in Stripe Dashboard.
2. Copy **Live** `pk_live_...` and `sk_live_...` keys.
3. Create a **new Live Webhook endpoint** for `https://getquote.autocaresrehene.com/api/stripe/webhook` subscribing to the same 8 events.
4. Copy the new Live `whsec_...` signing secret.
5. Update `STRIPE_PUBLISHABLE_KEY`, `STRIPE_SECRET_KEY`, and `STRIPE_WEBHOOK_SECRET` in Hostinger hPanel.
6. Ensure **HTTPS** is enforced on `getquote.autocaresrehene.com` and verify Apple Pay domain verification if enabled.
7. Restart the Node.js application and verify `GET /api/payments/config` reports `"mode": "live"` and `"configured": true`.
8. Run a small real transaction and test a partial/full refund from **Owner Dashboard → Pagos / Payments**.

---

## 7. Security & Architecture Summary

- **No frontend amount trust:** Amounts are recalculated from the MySQL booking record on every checkout/intent request.
- **Idempotency & duplicate prevention:** Active sessions/intents are reused for the same booking; paid bookings reject new payment attempts; webhook `event_id` is stored in `stripe_webhook_events`.
- **Raw body HMAC verification:** `POST /api/stripe/webhook` is mounted with `express.raw()` **before** `express.json()` and verified via `stripe.webhooks.constructEvent()`.
- **No silent redirect trust:** `/payment-success` calls `GET /api/payments/verify` and only displays success when the backend confirms `paid` (or refunded).
- **Zero sensitive card storage:** Only brand (`Visa`) and `last4` (`4242`) are saved.
- **Admin refunds & CSV export:** Full/partial refunds via Stripe API with audit history and CSV/Excel download in **Owner Dashboard → Payments**.
