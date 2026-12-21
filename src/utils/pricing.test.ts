import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateIdleDays,
  calculateQuotationPrice,
  filterAvailableVehicles,
  findObservatorioPreset,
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
  depotEnabled: true,
  depotAddress: 'Parking - Valencia',
  depotLat: 39.440861,
  depotLng: -0.424505,
  oneWayDeadheadOutbound: true,
  oneWayDeadheadReturn: false,
  returnDeadheadOutbound: true,
  returnDeadheadReturn: false,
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
  const vehicleDefaults = {
    pricingMode: 'per_km' as const,
    oneWayRatePerKm: null,
    returnRatePerKm: null,
    hourlyRate: null,
    mixedHourlyRate: null,
    mixedKmRate: null,
    downtimePricingMode: null,
    wheelchairSurchargePercent: 30,
    wheelchairSurchargeBase: 'base_only' as const,
    extraSuitcaseFee: 5,
    marginPercent: 0,
    vatPercent: 0,
    tollsAndParking: 0,
    observatorioTier: null,
    observatorioScenario: null,
  };
  const fleet: Vehicle[] = [
    {
      ...vehicleDefaults,
      id: 1,
      name: 'VIP Executive 40',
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
      ...vehicleDefaults,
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
      ...vehicleDefaults,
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

test('WHEELCHAIR FLAT 30%: 1, 5, and 20 wheelchair users charge the exact same flat percentage', () => {
  for (const wcCount of [1, 5, 20]) {
    const oneWay = calculateQuotationPrice({
      tripType: 'one_way',
      outboundDistanceKm: 100,
      outboundDate: '2026-12-21',
      wheelchairCount: wcCount,
      pricing: DEFAULT_PRICING,
    });
    assert.equal(oneWay.basePrice, 300);
    assert.equal(oneWay.wheelchairSurcharge, 90);
    assert.equal(oneWay.totalAmount, 390);

    const retBaseOnly = calculateQuotationPrice({
      tripType: 'return',
      outboundDistanceKm: 200,
      returnDistanceKm: 200,
      outboundDate: '2026-12-21',
      returnDate: '2026-12-23',
      wheelchairCount: wcCount,
      pricing: DEFAULT_PRICING,
      vehicle: { wheelchairSurchargePercent: 30, wheelchairSurchargeBase: 'base_only', downtimeFee: 400 },
    });
    assert.equal(retBaseOnly.basePrice, 600);
    assert.equal(retBaseOnly.downtimeCharge, 400);
    assert.equal(retBaseOnly.wheelchairSurcharge, 180); // 30% of €600 base only

    const retTotal = calculateQuotationPrice({
      tripType: 'return',
      outboundDistanceKm: 200,
      returnDistanceKm: 200,
      outboundDate: '2026-12-21',
      returnDate: '2026-12-23',
      wheelchairCount: wcCount,
      pricing: DEFAULT_PRICING,
      vehicle: { wheelchairSurchargePercent: 30, wheelchairSurchargeBase: 'total', downtimeFee: 400 },
    });
    assert.equal(retTotal.wheelchairSurcharge, 300); // 30% of €1,000 (base + downtime)
  }
});

test('PER-BUS RATES: different buses apply custom one-way, return, suitcase fee, and downtime mode', () => {
  const busA = calculateQuotationPrice({
    tripType: 'return',
    outboundDistanceKm: 100,
    returnDistanceKm: 100,
    outboundDate: '2026-12-21',
    returnDate: '2026-12-24', // 2 idle days
    extraSuitcaseCount: 4,
    pricing: DEFAULT_PRICING,
    vehicle: {
      pricingMode: 'per_km',
      returnRatePerKm: 1.7006,
      downtimeFee: 300,
      downtimePricingMode: 'per_idle_day',
      extraSuitcaseFee: 8,
    },
  });
  assert.equal(busA.ratePerKm, 1.7006);
  assert.equal(busA.basePrice, 340.12);
  assert.equal(busA.downtimeCharge, 600);
  assert.equal(busA.extraSuitcaseCharge, 32);
  assert.equal(busA.totalAmount, 972.12);
});

test('EXCEL OBSERVATORIO CALCULADORA MATCH: 39-55 Media nacional, 8h, 250 km, 15% margin, 10% IVA', () => {
  const preset = findObservatorioPreset('39_55', 'media');
  assert.ok(preset);

  const mixed = calculateQuotationPrice({
    tripType: 'one_way',
    outboundDistanceKm: 250,
    durationHours: 8,
    outboundDate: '2026-12-21',
    pricing: DEFAULT_PRICING,
    vehicle: {
      pricingMode: 'mixed',
      mixedHourlyRate: preset.mixedHourlyRate,
      mixedKmRate: preset.mixedKmRate,
      marginPercent: 15,
      vatPercent: 10,
      tollsAndParking: 25,
    },
  });

  // 8 * 42.09 = 336.72; 250 * 0.7330 = 183.25; total cost = 519.97 (+ 25 tolls = 544.97)
  assert.equal(mixed.pricingMode, 'mixed');
  assert.equal(mixed.basePrice, 519.97);
  assert.equal(mixed.tollsAndParking, 25);
  assert.equal(mixed.marginAmount, 81.75);
  assert.equal(mixed.subtotalExVat, 626.72);
  assert.equal(mixed.vatAmount, 62.67);
  assert.equal(mixed.totalAmount, 689.39);

  // Without tolls, matches Excel's €520.00 cost -> €598.00 ex-VAT (rounding diff €0.03 from PDF rounded rates)
  const noTolls = calculateQuotationPrice({
    tripType: 'one_way',
    outboundDistanceKm: 250,
    durationHours: 8,
    outboundDate: '2026-12-21',
    pricing: DEFAULT_PRICING,
    vehicle: {
      pricingMode: 'mixed',
      mixedHourlyRate: preset.mixedHourlyRate,
      mixedKmRate: preset.mixedKmRate,
      marginPercent: 15,
      vatPercent: 0,
    },
  });
  assert.equal(noTolls.subtotalExVat, 597.97);
});

test('PER-HOUR MODE: calculates durationHours * hourlyRate', () => {
  const res = calculateQuotationPrice({
    tripType: 'one_way',
    outboundDistanceKm: 120,
    durationHours: 6,
    outboundDate: '2026-12-21',
    pricing: DEFAULT_PRICING,
    vehicle: {
      pricingMode: 'per_hour',
      hourlyRate: 79.11,
      marginPercent: 10,
      vatPercent: 10,
    },
  });
  assert.equal(res.pricingMode, 'per_hour');
  assert.equal(res.basePrice, 474.66);
  assert.equal(res.marginAmount, 47.47);
  assert.equal(res.subtotalExVat, 522.13);
  assert.equal(res.vatAmount, 52.21);
  assert.equal(res.totalAmount, 574.34);
});

test('PARKING DEADHEAD: adds positioning km and charge for per_km and mixed modes', () => {
  const perKm = calculateQuotationPrice({
    tripType: 'one_way',
    outboundDistanceKm: 100,
    deadheadOutboundKm: 20,
    deadheadReturnKm: 0,
    outboundDate: '2026-12-21',
    pricing: DEFAULT_PRICING,
  });
  assert.equal(perKm.basePrice, 300);
  assert.equal(perKm.deadheadKm, 20);
  assert.equal(perKm.deadheadCharge, 60);
  assert.equal(perKm.totalAmount, 360);

  const mixed = calculateQuotationPrice({
    tripType: 'return',
    outboundDistanceKm: 200,
    returnDistanceKm: 200,
    durationHours: 6,
    deadheadOutboundKm: 15,
    deadheadReturnKm: 15,
    deadheadDurationHours: 0.5,
    outboundDate: '2026-12-21',
    returnDate: '2026-12-21',
    pricing: DEFAULT_PRICING,
    vehicle: { pricingMode: 'mixed', mixedHourlyRate: 42, mixedKmRate: 0.7 },
  });
  // customer: 6*42 + 400*0.7 = 252 + 280 = 532; deadhead: 0.5*42 + 30*0.7 = 21 + 21 = 42
  assert.equal(mixed.basePrice, 532);
  assert.equal(mixed.deadheadKm, 30);
  assert.equal(mixed.deadheadCharge, 42);
  assert.equal(mixed.totalAmount, 574);
});
