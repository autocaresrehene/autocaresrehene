import crypto from 'node:crypto';
import { count, eq } from 'drizzle-orm';
import { db, pricingSettings, users, vehicles } from './index.ts';

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `scrypt:${salt}:${hash}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const parts = stored.split(':');
  if (parts.length !== 3 || parts[0] !== 'scrypt') return false;
  const [, salt, originalHash] = parts;
  const derived = crypto.scryptSync(password, salt, 64);
  const original = Buffer.from(originalHash, 'hex');
  if (derived.length !== original.length) return false;
  return crypto.timingSafeEqual(derived, original);
}

/**
 * Official fleet catalog imported directly from https://autocaresrehene.com/bus-hire/
 * Only verified names, categories, seat counts, transmission, door counts, and official photos.
 */
const INITIAL_FLEET = [
  {
    name: 'BUS VIP 40 Places',
    category: 'VIP Bus',
    seats: 40,
    luggageCapacity: null,
    transmission: 'Manual',
    doors: 2,
    description: 'VIP 40-seat private coach from the AUTOCARES REHENE fleet.',
    features: ['40 seats', 'Manual transmission', '2 doors'],
    mainPhoto: '/assets/fleet/vip-40.jpg',
    photos: ['/assets/fleet/vip-40.jpg'],
    downtimeFee: '400.00',
    enabled: true,
    sortOrder: 1,
  },
  {
    name: 'BUS VIP 49 Places',
    category: 'VIP Bus',
    seats: 49,
    luggageCapacity: null,
    transmission: 'Manual',
    doors: 2,
    description: 'VIP 49-seat private coach from the AUTOCARES REHENE fleet.',
    features: ['49 seats', 'Manual transmission', '2 doors'],
    mainPhoto: '/assets/fleet/vip-49.avif',
    photos: ['/assets/fleet/vip-49.avif'],
    downtimeFee: '400.00',
    enabled: true,
    sortOrder: 2,
  },
  {
    name: 'MAN 53 Places',
    category: 'MAN BUS',
    seats: 53,
    luggageCapacity: null,
    transmission: 'Automatic',
    doors: 2,
    description: 'MAN 53-seat touring coach from the AUTOCARES REHENE fleet.',
    features: ['53 seats', 'Automatic transmission', '2 doors'],
    mainPhoto: '/assets/fleet/man-53.jpg',
    photos: ['/assets/fleet/man-53.jpg'],
    downtimeFee: '400.00',
    enabled: true,
    sortOrder: 3,
  },
  {
    name: 'Bus 59 Places',
    category: 'MAN BUS',
    seats: 59,
    luggageCapacity: null,
    transmission: 'Automatic',
    doors: 2,
    description: 'MAN 59-seat high-capacity coach from the AUTOCARES REHENE fleet.',
    features: ['59 seats', 'Automatic transmission', '2 doors'],
    mainPhoto: '/assets/fleet/man-59.jpg',
    photos: ['/assets/fleet/man-59.jpg'],
    downtimeFee: '400.00',
    enabled: true,
    sortOrder: 4,
  },
  {
    name: 'Bus 63 Pax',
    category: 'MAN BUS',
    seats: 63,
    luggageCapacity: null,
    transmission: 'Automatic',
    doors: 2,
    description: 'MAN 63-passenger executive coach from the AUTOCARES REHENE fleet.',
    features: ['63 seats', 'Automatic transmission', '2 doors'],
    mainPhoto: '/assets/fleet/man-63.webp',
    photos: ['/assets/fleet/man-63.webp'],
    downtimeFee: '400.00',
    enabled: true,
    sortOrder: 5,
  },
  {
    name: 'Double-Decker bus with 77 seats',
    category: 'Double-Decker',
    seats: 77,
    luggageCapacity: null,
    transmission: 'Automatic',
    doors: 2,
    description: 'Double-Decker 77-seat touring coach from the AUTOCARES REHENE fleet.',
    features: ['77 seats', 'Double-Decker', 'Automatic transmission', '2 doors'],
    mainPhoto: '/assets/fleet/double-decker-77.webp',
    photos: ['/assets/fleet/double-decker-77.webp'],
    downtimeFee: '400.00',
    enabled: true,
    sortOrder: 6,
  },
  {
    name: 'Double-Decker bus with 89 seats',
    category: 'Double-Decker',
    seats: 89,
    luggageCapacity: null,
    transmission: 'Automatic',
    doors: 2,
    description: 'Double-Decker 89-seat grand coach from the AUTOCARES REHENE fleet.',
    features: ['89 seats', 'Double-Decker', 'Automatic transmission', '2 doors'],
    mainPhoto: '/assets/fleet/double-decker-89.webp',
    photos: ['/assets/fleet/double-decker-89.webp'],
    downtimeFee: '400.00',
    enabled: true,
    sortOrder: 7,
  },
  {
    name: 'AYATS 93 Places',
    category: 'AYATS BUS',
    seats: 93,
    luggageCapacity: null,
    transmission: 'Automatic',
    doors: 2,
    description: 'AYATS 93-seat flagship double-decker coach from the AUTOCARES REHENE fleet.',
    features: ['93 seats', 'AYATS flagship', 'Automatic transmission', '2 doors'],
    mainPhoto: '/assets/fleet/ayats-93.avif',
    photos: ['/assets/fleet/ayats-93.avif'],
    downtimeFee: '400.00',
    enabled: true,
    sortOrder: 8,
  },
];

let bootstrapPromise: Promise<void> | null = null;

/**
 * Lazily ensures baseline pricing_settings, official fleet vehicles, and
 * environment-configured initial owner exist. Called on incoming requests,
 * never eagerly on server boot.
 */
export function ensureDatabaseBootstrapped(): Promise<void> {
  if (!bootstrapPromise) {
    bootstrapPromise = (async () => {
      const [{ value: pricingCount }] = await db.select({ value: count() }).from(pricingSettings);
      if (pricingCount === 0) {
        await db.insert(pricingSettings).values({
          oneWayRatePerKm: '3.00',
          returnRatePerKm: '1.50',
          defaultDowntimeFee: '400.00',
          downtimePricingMode: 'fixed',
          valenciaHalfDayDurationHours: 5,
          valenciaHalfDayPrice: '500.00',
          valenciaFullDayDurationHours: 10,
          valenciaFullDayPrice: '1000.00',
        });
      }

      const [{ value: vehicleCount }] = await db.select({ value: count() }).from(vehicles);
      if (vehicleCount === 0) {
        await db.insert(vehicles).values(INITIAL_FLEET);
      }

      const initialEmail = (process.env['OWNER_INITIAL_EMAIL']?.trim() || 'autocaresrehene.es@gmail.com').toLowerCase();
      const initialPassword = process.env['OWNER_INITIAL_PASSWORD'] || 'ABzaki@123';

      const existing = await db
        .select()
        .from(users)
        .where(eq(users.email, initialEmail))
        .limit(1);

      if (existing.length === 0) {
        await db.insert(users).values({
          email: initialEmail,
          name: 'Owner',
          passwordHash: hashPassword(initialPassword),
          role: 'owner',
          mustChangePassword: false,
        });
      } else {
        await db
          .update(users)
          .set({
            passwordHash: hashPassword(initialPassword),
            role: 'owner',
          })
          .where(eq(users.email, initialEmail));
      }
    })().catch((err) => {
      bootstrapPromise = null;
      throw err;
    });
  }
  return bootstrapPromise;
}
