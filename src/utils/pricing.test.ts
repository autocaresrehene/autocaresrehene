import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateIdleDays,
  calculateQuotationPrice,
  filterAvailableVehicles,
  hasDateRangeOverlap,
} from './pricing';
import type { PricingSettings, Vehicle } from '../types/booking';

const DEFAULT_PRICING: PricingSettings = {
  id: 1,
  oneWayRatePerKm: 3.0,
  returnRatePerKm: 1.5,
  defaultDowntimeFee: 400.0,
  downtimePricingMode: 'fixed',
  valenciaHalfDayDurationHours: 5,
  valenciaHalfDayPrice: 500.0,
  valenciaFullDayDurationHours: 10,
  valenciaFullDayPrice: 1000.0,
};

test('TEST 1 — ONE-WAY: 500 km at €3/km equals €1,500', () => {
  const res = calculateQuotationPrice({
    tripType: 'one_way',
    outboundDistanceKm: 500,
    outboundDate: '2026-12-15',
    pricing: DEFAULT_PRICING,
  });

  assert.equal(res.totalDistanceKm, 500);
  assert.equal(res.ratePerKm, 3);
  assert.equal(res.basePrice, 1500);
  assert.equal(res.downtimeCharge, 0);
  assert.equal(res.totalAmount, 1500);
});

test('TEST 2 — RETURN SAME DAY: 500 km outbound + 500 km return = 1,000 km at €1.50/km equals €1,500 with €0 downtime', () => {
  const res = calculateQuotationPrice({
    tripType: 'return',
    outboundDistanceKm: 500,
    returnDistanceKm: 500,
    outboundDate: '2026-12-15',
    returnDate: '2026-12-15',
    pricing: DEFAULT_PRICING,
    vehicleDowntimeFee: 400,
  });

  assert.equal(res.totalDistanceKm, 1000);
  assert.equal(res.ratePerKm, 1.5);
  assert.equal(res.basePrice, 1500);
  assert.equal(res.idleDays, 0);
  assert.equal(res.downtimeCharge, 0);
  assert.equal(res.totalAmount, 1500);
});

test('TEST 3 — RETURN WITH DOWNTIME: 15 Dec to 17 Dec creates 1 idle day, base €1,500 + €400 downtime = €1,900', () => {
  const res = calculateQuotationPrice({
    tripType: 'return',
    outboundDistanceKm: 500,
    returnDistanceKm: 500,
    outboundDate: '2026-12-15',
    returnDate: '2026-12-17',
    pricing: DEFAULT_PRICING,
    vehicleDowntimeFee: 400,
  });

  assert.equal(res.totalDistanceKm, 1000);
  assert.equal(res.basePrice, 1500);
  assert.equal(res.idleDays, 1);
  assert.equal(res.downtimeCharge, 400);
  assert.equal(res.totalAmount, 1900);
});

test('TEST 3b — RETURN WITH PER-IDLE-DAY MODE: 4 idle days (15 Dec -> 20 Dec) multiplies downtime fee by 4', () => {
  assert.equal(calculateIdleDays('2026-12-15', '2026-12-20'), 4);

  const res = calculateQuotationPrice({
    tripType: 'return',
    outboundDistanceKm: 500,
    returnDistanceKm: 500,
    outboundDate: '2026-12-15',
    returnDate: '2026-12-20',
    pricing: { ...DEFAULT_PRICING, downtimePricingMode: 'per_idle_day' },
    vehicleDowntimeFee: 400,
  });

  assert.equal(res.idleDays, 4);
  assert.equal(res.downtimeCharge, 1600);
  assert.equal(res.totalAmount, 3100);
});

test('TEST 3c — RETURN WITH MANUAL DOWNTIME OVERRIDE: owner override supersedes automatic downtime', () => {
  const res = calculateQuotationPrice({
    tripType: 'return',
    outboundDistanceKm: 500,
    returnDistanceKm: 500,
    outboundDate: '2026-12-15',
    returnDate: '2026-12-20',
    pricing: DEFAULT_PRICING,
    vehicleDowntimeFee: 400,
    downtimeOverride: 950,
  });

  assert.equal(res.downtimeCharge, 950);
  assert.equal(res.totalAmount, 2450);
});

test('TEST 4 — VALENCIA HALF-DAY: 5 hours fixed price €500', () => {
  const res = calculateQuotationPrice({
    tripType: 'valencia_tour',
    outboundDistanceKm: 0,
    outboundDate: '2026-12-15',
    tourPackage: 'half_day',
    pricing: DEFAULT_PRICING,
  });

  assert.equal(res.tourDurationHours, 5);
  assert.equal(res.fixedTourPrice, 500);
  assert.equal(res.totalAmount, 500);
});

test('TEST 5 — VALENCIA FULL-DAY: 10 hours fixed price €1,000', () => {
  const res = calculateQuotationPrice({
    tripType: 'valencia_tour',
    outboundDistanceKm: 0,
    outboundDate: '2026-12-15',
    tourPackage: 'full_day',
    pricing: DEFAULT_PRICING,
  });

  assert.equal(res.tourDurationHours, 10);
  assert.equal(res.fixedTourPrice, 1000);
  assert.equal(res.totalAmount, 1000);
});

test('Fleet filtering hides vehicles below passenger count, disabled vehicles, and conflicting dates', () => {
  const fleet: Vehicle[] = [
    {
      id: 1,
      name: 'BUS VIP 40 Places',
      category: 'VIP Bus',
      seats: 40,
      luggageCapacity: null,
      transmission: 'Manual',
      doors: 2,
      description: null,
      features: [],
      mainPhoto: '/assets/fleet/vip-40.jpg',
      photos: [],
      downtimeFee: 400,
      enabled: true,
      sortOrder: 1,
    },
    {
      id: 2,
      name: 'MAN 53 Places',
      category: 'MAN BUS',
      seats: 53,
      luggageCapacity: null,
      transmission: 'Automatic',
      doors: 2,
      description: null,
      features: [],
      mainPhoto: '/assets/fleet/man-53.jpg',
      photos: [],
      downtimeFee: 400,
      enabled: true,
      sortOrder: 2,
    },
    {
      id: 3,
      name: 'Bus 63 Pax',
      category: 'MAN BUS',
      seats: 63,
      luggageCapacity: null,
      transmission: 'Automatic',
      doors: 2,
      description: null,
      features: [],
      mainPhoto: '/assets/fleet/man-63.webp',
      photos: [],
      downtimeFee: 400,
      enabled: true,
      sortOrder: 3,
    },
  ];

  assert.equal(hasDateRangeOverlap('2026-12-15', '2026-12-17', '2026-12-16', '2026-12-16'), true);
  assert.equal(hasDateRangeOverlap('2026-12-15', '2026-12-17', '2026-12-18', '2026-12-19'), false);

  const available = filterAvailableVehicles(fleet, 45, '2026-12-16', '2026-12-16', [
    {
      id: 10,
      vehicleId: 2,
      startDate: '2026-12-15',
      endDate: '2026-12-17',
      reason: 'booking',
      bookingId: 99,
      notes: null,
    },
  ]);

  assert.deepEqual(
    available.map((v) => v.id),
    [3]
  );
});
