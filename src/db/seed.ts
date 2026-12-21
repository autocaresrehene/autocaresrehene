import crypto from 'node:crypto';
import { count, eq } from 'drizzle-orm';
import {
  db,
  ensureMysqlSchemaReady,
  pricingSettings,
  users,
  vehicles,
} from './index.ts';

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
 */
const INITIAL_FLEET = [
  {
    name: 'VIP Executive 40',
    category: 'VIP Bus',
    seats: 40,
    luggageCapacity: null,
    transmission: 'Manual',
    doors: 2,
    description: 'VIP 40-seat private coach from the AUTOCARES REHENE fleet.',
    features: JSON.stringify(['40 seats', 'Manual transmission', '2 doors']),
    mainPhoto: '/assets/fleet/vip-40.jpg',
    photos: JSON.stringify(['/assets/fleet/vip-40.jpg']),
    downtimeFee: '400.00',
    enabled: true,
    sortOrder: 1,
  },
  {
    name: 'VIP Executive 49',
    category: 'VIP Bus',
    seats: 49,
    luggageCapacity: null,
    transmission: 'Manual',
    doors: 2,
    description: 'VIP 49-seat private coach from the AUTOCARES REHENE fleet.',
    features: JSON.stringify(['49 seats', 'Manual transmission', '2 doors']),
    mainPhoto: '/assets/fleet/vip-49.avif',
    photos: JSON.stringify(['/assets/fleet/vip-49.avif']),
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
    features: JSON.stringify(['53 seats', 'Automatic transmission', '2 doors']),
    mainPhoto: '/assets/fleet/man-53.jpg',
    photos: JSON.stringify(['/assets/fleet/man-53.jpg']),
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
    features: JSON.stringify(['59 seats', 'Automatic transmission', '2 doors']),
    mainPhoto: '/assets/fleet/man-59.jpg',
    photos: JSON.stringify(['/assets/fleet/man-59.jpg']),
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
    features: JSON.stringify(['63 seats', 'Automatic transmission', '2 doors']),
    mainPhoto: '/assets/fleet/man-63.webp',
    photos: JSON.stringify(['/assets/fleet/man-63.webp']),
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
    features: JSON.stringify(['77 seats', 'Double-Decker', 'Automatic transmission', '2 doors']),
    mainPhoto: '/assets/fleet/double-decker-77.webp',
    photos: JSON.stringify(['/assets/fleet/double-decker-77.webp']),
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
    features: JSON.stringify(['89 seats', 'Double-Decker', 'Automatic transmission', '2 doors']),
    mainPhoto: '/assets/fleet/double-decker-89.webp',
    photos: JSON.stringify(['/assets/fleet/double-decker-89.webp']),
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
    features: JSON.stringify(['93 seats', 'AYATS flagship', 'Automatic transmission', '2 doors']),
    mainPhoto: '/assets/fleet/ayats-93.avif',
    photos: JSON.stringify(['/assets/fleet/ayats-93.avif']),
    downtimeFee: '400.00',
    enabled: true,
    sortOrder: 8,
  },
];

let bootstrapPromise: Promise<void> | null = null;

/**
 * Ensures MySQL schema + forward migrations are applied, baseline pricing_settings
 * and official fleet vehicles exist, and an initial owner is provisioned from
 * OWNER_INITIAL_EMAIL / OWNER_INITIAL_PASSWORD only if no owner exists yet.
 * Never overwrites an existing owner's password on restart.
 */
export function ensureDatabaseBootstrapped(): Promise<void> {
  if (!bootstrapPromise) {
    bootstrapPromise = (async () => {
      await ensureMysqlSchemaReady();

      const [{ value: pricingCount }] = await db
        .select({ value: count() })
        .from(pricingSettings);
      if (Number(pricingCount) === 0) {
        await db.insert(pricingSettings).values({
          oneWayRatePerKm: '3.00',
          returnRatePerKm: '1.50',
          defaultDowntimeFee: '400.00',
          downtimePricingMode: 'fixed',
          valenciaHalfDayDurationHours: 5,
          valenciaHalfDayPrice: '500.00',
          valenciaFullDayDurationHours: 10,
          valenciaFullDayPrice: '1000.00',
          depotEnabled: true,
          depotAddress: 'Parking - Valencia',
          depotLat: '39.4408610',
          depotLng: '-0.4245050',
          oneWayDeadheadOutbound: true,
          oneWayDeadheadReturn: false,
          returnDeadheadOutbound: true,
          returnDeadheadReturn: false,
        });
      }

      const [{ value: vehicleCount }] = await db.select({ value: count() }).from(vehicles);
      if (Number(vehicleCount) === 0) {
        await db.insert(vehicles).values(INITIAL_FLEET);
      }

      const initialEmail = process.env['OWNER_INITIAL_EMAIL']?.trim().toLowerCase() || '';
      const initialPassword = process.env['OWNER_INITIAL_PASSWORD'] || '';

      if (initialEmail && initialPassword) {
        const [{ value: ownerCount }] = await db
          .select({ value: count() })
          .from(users)
          .where(eq(users.role, 'owner'));

        if (Number(ownerCount) === 0) {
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
              mustChangePassword: true,
            });
            console.log(`[seed] Provisioned initial owner account: ${initialEmail}`);
          }
        }
      }
    })().catch((err) => {
      bootstrapPromise = null;
      throw err;
    });
  }
  return bootstrapPromise;
}
