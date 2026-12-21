import type {
  AvailabilityBlock,
  DowntimePricingMode,
  ObservatorioScenario,
  ObservatorioTier,
  PricingSettings,
  TourPackage,
  TripType,
  Vehicle,
  VehiclePricingMode,
  WheelchairSurchargeBase,
} from '../types/booking';

export interface ObservatorioPreset {
  tier: Exclude<ObservatorioTier, 'custom'>;
  scenario: Exclude<ObservatorioScenario, 'custom'>;
  label: string;
  scenarioLabel: string;
  hourlyRate: number;
  kmRate: number;
  mixedHourlyRate: number;
  mixedKmRate: number;
  annualCost: number;
}

/**
 * Official cost rates from MITMS Observatorio de Costes del Transporte de Viajeros
 * en Autocar nº 47 (1 Oct 2026). All values are break-even COST ex-VAT, ex-tolls.
 */
export const OBSERVATORIO_PRESETS: ObservatorioPreset[] = [
  // > 55 seats
  { tier: 'over_55', scenario: 'media', label: 'Autocar > 55 plazas', scenarioLabel: 'Media nacional', hourlyRate: 79.11, kmRate: 1.8986, mixedHourlyRate: 44.93, mixedKmRate: 0.8203, annualCost: 142398.32 },
  { tier: 'over_55', scenario: 'alto', label: 'Autocar > 55 plazas', scenarioLabel: 'Coste personal más alto', hourlyRate: 84.83, kmRate: 2.036, mixedHourlyRate: 49.87, mixedKmRate: 0.8391, annualCost: 152700.62 },
  { tier: 'over_55', scenario: 'bajo', label: 'Autocar > 55 plazas', scenarioLabel: 'Coste personal más bajo', hourlyRate: 71.96, kmRate: 1.7269, mixedHourlyRate: 38.76, mixedKmRate: 0.7968, annualCost: 129520.44 },
  // 39–55 seats
  { tier: '39_55', scenario: 'media', label: 'Autocar 39–55 plazas', scenarioLabel: 'Media nacional', hourlyRate: 68.56, kmRate: 1.8987, mixedHourlyRate: 42.09, mixedKmRate: 0.733, annualCost: 123413.72 },
  { tier: '39_55', scenario: 'alto', label: 'Autocar 39–55 plazas', scenarioLabel: 'Coste personal más alto', hourlyRate: 74.29, kmRate: 2.0572, mixedHourlyRate: 47.03, mixedKmRate: 0.7547, annualCost: 133716.02 },
  { tier: '39_55', scenario: 'bajo', label: 'Autocar 39–55 plazas', scenarioLabel: 'Coste personal más bajo', hourlyRate: 61.41, kmRate: 1.7006, mixedHourlyRate: 35.92, mixedKmRate: 0.7058, annualCost: 110535.84 },
  // 26–38 seats
  { tier: '26_38', scenario: 'media', label: 'Autocar 26–38 plazas', scenarioLabel: 'Media nacional', hourlyRate: 51.72, kmRate: 1.8619, mixedHourlyRate: 36.41, mixedKmRate: 0.5512, annualCost: 93093.22 },
  { tier: '26_38', scenario: 'alto', label: 'Autocar 26–38 plazas', scenarioLabel: 'Coste personal más alto', hourlyRate: 56.91, kmRate: 2.0489, mixedHourlyRate: 41.29, mixedKmRate: 0.5625, annualCost: 102442.89 },
  { tier: '26_38', scenario: 'bajo', label: 'Autocar 26–38 plazas', scenarioLabel: 'Coste personal más bajo', hourlyRate: 45.23, kmRate: 1.6281, mixedHourlyRate: 30.31, mixedKmRate: 0.5371, annualCost: 81406.13 },
  // 10–25 seats
  { tier: '10_25', scenario: 'media', label: 'Microbús 10–25 plazas', scenarioLabel: 'Media nacional', hourlyRate: 39.85, kmRate: 1.7932, mixedHourlyRate: 31.22, mixedKmRate: 0.3881, annualCost: 71727.42 },
  { tier: '10_25', scenario: 'alto', label: 'Microbús 10–25 plazas', scenarioLabel: 'Coste personal más alto', hourlyRate: 44.87, kmRate: 2.019, mixedHourlyRate: 36.09, mixedKmRate: 0.3952, annualCost: 80759.55 },
  { tier: '10_25', scenario: 'bajo', label: 'Microbús 10–25 plazas', scenarioLabel: 'Coste personal más bajo', hourlyRate: 33.58, kmRate: 1.5109, mixedHourlyRate: 25.15, mixedKmRate: 0.3793, annualCost: 60437.26 },
];

export function findObservatorioPreset(
  tier: ObservatorioTier,
  scenario: ObservatorioScenario
): ObservatorioPreset | undefined {
  return OBSERVATORIO_PRESETS.find((p) => p.tier === tier && p.scenario === scenario);
}

export function suggestObservatorioTier(seats: number): Exclude<ObservatorioTier, 'custom'> {
  if (seats > 55) return 'over_55';
  if (seats >= 39) return '39_55';
  if (seats >= 26) return '26_38';
  return '10_25';
}

export type VehiclePricingOverride = Partial<
  Pick<
    Vehicle,
    | 'pricingMode'
    | 'oneWayRatePerKm'
    | 'returnRatePerKm'
    | 'hourlyRate'
    | 'mixedHourlyRate'
    | 'mixedKmRate'
    | 'downtimeFee'
    | 'downtimePricingMode'
    | 'wheelchairSurchargePercent'
    | 'wheelchairSurchargeBase'
    | 'extraSuitcaseFee'
    | 'marginPercent'
    | 'vatPercent'
    | 'tollsAndParking'
  >
>;

export interface PriceCalculationInput {
  tripType: TripType;
  outboundDistanceKm: number;
  returnDistanceKm?: number;
  deadheadOutboundKm?: number;
  deadheadReturnKm?: number;
  deadheadDurationHours?: number;
  durationHours?: number;
  outboundDate: string;
  returnDate?: string | null;
  tourPackage?: TourPackage | null;
  wheelchairCount?: number;
  extraSuitcaseCount?: number;
  pricing: Pick<
    PricingSettings,
    | 'oneWayRatePerKm'
    | 'returnRatePerKm'
    | 'defaultDowntimeFee'
    | 'downtimePricingMode'
    | 'valenciaHalfDayDurationHours'
    | 'valenciaHalfDayPrice'
    | 'valenciaFullDayDurationHours'
    | 'valenciaFullDayPrice'
  >;
  vehicle?: VehiclePricingOverride | null;
  vehicleDowntimeFee?: number | null;
  downtimeOverride?: number | null;
  tollsAndParkingOverride?: number | null;
}

export interface PriceCalculationResult {
  outboundDistanceKm: number;
  returnDistanceKm: number;
  totalDistanceKm: number;
  deadheadOutboundKm: number;
  deadheadReturnKm: number;
  deadheadKm: number;
  deadheadDurationHours: number;
  deadheadCharge: number;
  durationHours: number;
  idleDays: number;
  pricingMode: VehiclePricingMode;
  ratePerKm: number;
  hourlyRate: number;
  mixedKmRate: number;
  basePrice: number;
  downtimeCharge: number;
  downtimePricingMode: DowntimePricingMode;
  wheelchairSurchargePercent: number;
  wheelchairSurchargeBase: WheelchairSurchargeBase;
  wheelchairSurcharge: number;
  extraSuitcaseFee: number;
  extraSuitcaseCharge: number;
  tollsAndParking: number;
  marginPercent: number;
  marginAmount: number;
  subtotalExVat: number;
  vatPercent: number;
  vatAmount: number;
  fixedTourPrice: number | null;
  tourDurationHours: number | null;
  totalAmount: number;
}

export function roundCurrency(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function roundDistance(km: number): number {
  return Math.round((Math.max(0, km) + Number.EPSILON) * 100) / 100;
}

export function roundRate(rate: number): number {
  return Math.round((Math.max(0, rate) + Number.EPSILON) * 10000) / 10000;
}

/**
 * Parses a YYYY-MM-DD calendar date into a UTC midnight timestamp (ms).
 * Returns null if the string is not a valid ISO calendar date.
 */
export function parseIsoDateUtc(dateStr: string | null | undefined): number | null {
  if (!dateStr || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return null;
  const [y, m, d] = dateStr.split('-').map(Number);
  const utc = Date.UTC(y, m - 1, d);
  const check = new Date(utc);
  if (
    check.getUTCFullYear() !== y ||
    check.getUTCMonth() !== m - 1 ||
    check.getUTCDate() !== d
  ) {
    return null;
  }
  return utc;
}

/**
 * Calculates the exact number of idle days between outbound and return travel dates,
 * strictly excluding both the outbound and return travel dates.
 */
export function calculateIdleDays(
  outboundDate: string,
  returnDate: string | null | undefined
): number {
  const startMs = parseIsoDateUtc(outboundDate);
  const endMs = parseIsoDateUtc(returnDate);
  if (startMs === null || endMs === null) return 0;
  const diffDays = Math.round((endMs - startMs) / (24 * 60 * 60 * 1000));
  if (diffDays <= 1) return 0;
  return diffDays - 1;
}

/**
 * Computes the complete booking quotation using per-bus rules (with global fallbacks):
 * - Pricing modes: `per_km`, `per_hour`, or `mixed` (hour + km)
 * - Wheelchair surcharge: STRICTLY FLAT percentage once per booking (1, 5, or 20 users = same %)
 *   applied to either `base_only` or `total` (`basePrice + downtimeCharge`)
 * - Extra suitcases: per-bus configurable unit fee
 * - Tolls & parking, commercial margin %, and VAT/IVA % (all editable per bus)
 */
export function calculateQuotationPrice(
  input: PriceCalculationInput
): PriceCalculationResult {
  const { tripType, pricing, vehicle } = input;
  const wcCount = Math.max(0, Number(input.wheelchairCount || 0));
  const scCount = Math.max(0, Number(input.extraSuitcaseCount || 0));

  const pricingMode: VehiclePricingMode =
    vehicle?.pricingMode === 'mixed' || vehicle?.pricingMode === 'per_hour'
      ? vehicle.pricingMode
      : 'per_km';

  const downtimePricingMode: DowntimePricingMode =
    vehicle?.downtimePricingMode === 'per_idle_day' || vehicle?.downtimePricingMode === 'fixed'
      ? vehicle.downtimePricingMode
      : pricing.downtimePricingMode === 'per_idle_day'
        ? 'per_idle_day'
        : 'fixed';

  const wcPercent =
    vehicle?.wheelchairSurchargePercent !== undefined && vehicle?.wheelchairSurchargePercent !== null
      ? Math.max(0, Number(vehicle.wheelchairSurchargePercent))
      : 30;
  const wcBase: WheelchairSurchargeBase =
    vehicle?.wheelchairSurchargeBase === 'total' ? 'total' : 'base_only';

  const extraSuitcaseFee =
    vehicle?.extraSuitcaseFee !== undefined && vehicle?.extraSuitcaseFee !== null
      ? roundCurrency(Math.max(0, Number(vehicle.extraSuitcaseFee)))
      : 5;

  const marginPercent =
    vehicle?.marginPercent !== undefined && vehicle?.marginPercent !== null
      ? Math.max(0, Number(vehicle.marginPercent))
      : 0;

  const vatPercent =
    vehicle?.vatPercent !== undefined && vehicle?.vatPercent !== null
      ? Math.max(0, Number(vehicle.vatPercent))
      : 0;

  const tollsAndParking =
    input.tollsAndParkingOverride !== undefined && input.tollsAndParkingOverride !== null
      ? roundCurrency(Math.max(0, Number(input.tollsAndParkingOverride)))
      : vehicle?.tollsAndParking !== undefined && vehicle?.tollsAndParking !== null
        ? roundCurrency(Math.max(0, Number(vehicle.tollsAndParking)))
        : 0;

  const finalizeTotals = (
    basePrice: number,
    downtimeCharge: number,
    extra: Pick<
      PriceCalculationResult,
      | 'outboundDistanceKm'
      | 'returnDistanceKm'
      | 'totalDistanceKm'
      | 'deadheadOutboundKm'
      | 'deadheadReturnKm'
      | 'deadheadKm'
      | 'deadheadDurationHours'
      | 'deadheadCharge'
      | 'durationHours'
      | 'idleDays'
      | 'pricingMode'
      | 'ratePerKm'
      | 'hourlyRate'
      | 'mixedKmRate'
      | 'fixedTourPrice'
      | 'tourDurationHours'
    >
  ): PriceCalculationResult => {
    // STRICTLY FLAT percentage once per booking (whether 1, 5, or 20 wheelchair users)
    const wcTarget = wcBase === 'total' ? basePrice + downtimeCharge : basePrice;
    const wheelchairSurcharge =
      wcCount > 0 && wcPercent > 0 ? roundCurrency(wcTarget * (wcPercent / 100)) : 0;

    const extraSuitcaseCharge = roundCurrency(scCount * extraSuitcaseFee);
    const preMarginSubtotal = roundCurrency(
      basePrice +
        extra.deadheadCharge +
        downtimeCharge +
        wheelchairSurcharge +
        extraSuitcaseCharge +
        tollsAndParking
    );
    const marginAmount =
      marginPercent > 0 ? roundCurrency(preMarginSubtotal * (marginPercent / 100)) : 0;
    const subtotalExVat = roundCurrency(preMarginSubtotal + marginAmount);
    const vatAmount = vatPercent > 0 ? roundCurrency(subtotalExVat * (vatPercent / 100)) : 0;
    const totalAmount = roundCurrency(subtotalExVat + vatAmount);

    return {
      ...extra,
      basePrice: roundCurrency(basePrice),
      downtimeCharge: roundCurrency(downtimeCharge),
      downtimePricingMode,
      wheelchairSurchargePercent: wcPercent,
      wheelchairSurchargeBase: wcBase,
      wheelchairSurcharge,
      extraSuitcaseFee,
      extraSuitcaseCharge,
      tollsAndParking,
      marginPercent,
      marginAmount,
      subtotalExVat,
      vatPercent,
      vatAmount,
      totalAmount,
    };
  };

  if (tripType === 'valencia_tour') {
    const pkg: TourPackage = input.tourPackage === 'full_day' ? 'full_day' : 'half_day';
    const fixedTourPrice = roundCurrency(
      pkg === 'full_day' ? pricing.valenciaFullDayPrice : pricing.valenciaHalfDayPrice
    );
    const tourDurationHours =
      pkg === 'full_day'
        ? pricing.valenciaFullDayDurationHours
        : pricing.valenciaHalfDayDurationHours;

    return finalizeTotals(fixedTourPrice, 0, {
      outboundDistanceKm: 0,
      returnDistanceKm: 0,
      totalDistanceKm: 0,
      deadheadOutboundKm: 0,
      deadheadReturnKm: 0,
      deadheadKm: 0,
      deadheadDurationHours: 0,
      deadheadCharge: 0,
      durationHours: tourDurationHours,
      idleDays: 0,
      pricingMode: 'per_km',
      ratePerKm: 0,
      hourlyRate: 0,
      mixedKmRate: 0,
      fixedTourPrice,
      tourDurationHours,
    });
  }

  const outboundKm = roundDistance(input.outboundDistanceKm);
  const returnKm =
    tripType === 'return'
      ? roundDistance(input.returnDistanceKm !== undefined ? input.returnDistanceKm : outboundKm)
      : 0;
  const totalDistanceKm = roundDistance(outboundKm + returnKm);

  // Estimate duration from distance (~75 km/h avg) only if caller did not supply route duration
  const durationHours =
    input.durationHours !== undefined && input.durationHours !== null && Number(input.durationHours) > 0
      ? roundCurrency(Number(input.durationHours))
      : totalDistanceKm > 0
        ? roundCurrency(totalDistanceKm / 75)
        : 0;

  const effectiveOneWayRate =
    vehicle?.oneWayRatePerKm !== undefined && vehicle?.oneWayRatePerKm !== null && Number(vehicle.oneWayRatePerKm) > 0
      ? roundRate(Number(vehicle.oneWayRatePerKm))
      : roundRate(Number(pricing.oneWayRatePerKm));

  const effectiveReturnRate =
    vehicle?.returnRatePerKm !== undefined && vehicle?.returnRatePerKm !== null && Number(vehicle.returnRatePerKm) > 0
      ? roundRate(Number(vehicle.returnRatePerKm))
      : roundRate(Number(pricing.returnRatePerKm));

  const effectiveKmRate = tripType === 'return' ? effectiveReturnRate : effectiveOneWayRate;

  const effectiveHourlyRate =
    vehicle?.hourlyRate !== undefined && vehicle?.hourlyRate !== null && Number(vehicle.hourlyRate) > 0
      ? roundRate(Number(vehicle.hourlyRate))
      : 0;

  const effectiveMixedHourlyRate =
    vehicle?.mixedHourlyRate !== undefined && vehicle?.mixedHourlyRate !== null && Number(vehicle.mixedHourlyRate) > 0
      ? roundRate(Number(vehicle.mixedHourlyRate))
      : effectiveHourlyRate;

  const effectiveMixedKmRate =
    vehicle?.mixedKmRate !== undefined && vehicle?.mixedKmRate !== null && Number(vehicle.mixedKmRate) >= 0
      ? roundRate(Number(vehicle.mixedKmRate))
      : 0;

  let basePrice = 0;
  let deadheadCharge = 0;
  let usedRatePerKm = effectiveKmRate;
  let usedHourlyRate = 0;
  let usedMixedKmRate = 0;

  const deadheadOutboundKm = roundDistance(input.deadheadOutboundKm || 0);
  const deadheadReturnKm = roundDistance(input.deadheadReturnKm || 0);
  const deadheadKm = roundDistance(deadheadOutboundKm + deadheadReturnKm);
  const deadheadDurationHours =
    input.deadheadDurationHours !== undefined &&
    input.deadheadDurationHours !== null &&
    Number(input.deadheadDurationHours) > 0
      ? roundCurrency(Number(input.deadheadDurationHours))
      : deadheadKm > 0
        ? roundCurrency(deadheadKm / 75)
        : 0;

  if (pricingMode === 'per_hour' && effectiveHourlyRate > 0) {
    basePrice = roundCurrency(durationHours * effectiveHourlyRate);
    deadheadCharge = deadheadDurationHours > 0 ? roundCurrency(deadheadDurationHours * effectiveHourlyRate) : 0;
    usedRatePerKm = 0;
    usedHourlyRate = effectiveHourlyRate;
  } else if (pricingMode === 'mixed' && (effectiveMixedHourlyRate > 0 || effectiveMixedKmRate > 0)) {
    basePrice = roundCurrency(
      durationHours * effectiveMixedHourlyRate + totalDistanceKm * effectiveMixedKmRate
    );
    deadheadCharge =
      deadheadKm > 0 || deadheadDurationHours > 0
        ? roundCurrency(
            deadheadDurationHours * effectiveMixedHourlyRate + deadheadKm * effectiveMixedKmRate
          )
        : 0;
    usedRatePerKm = 0;
    usedHourlyRate = effectiveMixedHourlyRate;
    usedMixedKmRate = effectiveMixedKmRate;
  } else {
    basePrice = roundCurrency(totalDistanceKm * effectiveKmRate);
    deadheadCharge = deadheadKm > 0 ? roundCurrency(deadheadKm * effectiveKmRate) : 0;
    usedRatePerKm = effectiveKmRate;
  }

  let idleDays = 0;
  let downtimeCharge = 0;
  if (tripType === 'return') {
    idleDays = calculateIdleDays(input.outboundDate, input.returnDate);
    const effectiveVehicleFee =
      vehicle?.downtimeFee !== undefined && vehicle?.downtimeFee !== null
        ? Number(vehicle.downtimeFee)
        : input.vehicleDowntimeFee !== undefined && input.vehicleDowntimeFee !== null
          ? Number(input.vehicleDowntimeFee)
          : Number(pricing.defaultDowntimeFee);

    if (input.downtimeOverride !== undefined && input.downtimeOverride !== null) {
      downtimeCharge = roundCurrency(Math.max(0, Number(input.downtimeOverride)));
    } else if (idleDays > 0) {
      downtimeCharge =
        downtimePricingMode === 'per_idle_day'
          ? roundCurrency(effectiveVehicleFee * idleDays)
          : roundCurrency(effectiveVehicleFee);
    }
  }

  return finalizeTotals(basePrice, downtimeCharge, {
    outboundDistanceKm: outboundKm,
    returnDistanceKm: returnKm,
    totalDistanceKm,
    deadheadOutboundKm,
    deadheadReturnKm,
    deadheadKm,
    deadheadDurationHours,
    deadheadCharge,
    durationHours,
    idleDays,
    pricingMode:
      pricingMode === 'per_hour' && effectiveHourlyRate > 0
        ? 'per_hour'
        : pricingMode === 'mixed' && (effectiveMixedHourlyRate > 0 || effectiveMixedKmRate > 0)
          ? 'mixed'
          : 'per_km',
    ratePerKm: usedRatePerKm,
    hourlyRate: usedHourlyRate,
    mixedKmRate: usedMixedKmRate,
    fixedTourPrice: null,
    tourDurationHours: null,
  });
}

/**
 * Checks whether two inclusive YYYY-MM-DD date intervals overlap.
 */
export function hasDateRangeOverlap(
  startA: string,
  endA: string,
  startB: string,
  endB: string
): boolean {
  const a1 = parseIsoDateUtc(startA);
  const a2 = parseIsoDateUtc(endA || startA);
  const b1 = parseIsoDateUtc(startB);
  const b2 = parseIsoDateUtc(endB || startB);
  if (a1 === null || a2 === null || b1 === null || b2 === null) return false;
  return a1 <= b2 && b1 <= a2;
}

/**
 * Filters vehicles suitable for the requested passenger count and date span,
 * excluding disabled vehicles and vehicles with overlapping availability blocks.
 */
export function filterAvailableVehicles(
  vehicles: Vehicle[],
  passengers: number | '',
  startDate?: string,
  endDate?: string | null,
  blocks: AvailabilityBlock[] = []
): Vehicle[] {
  const effectiveEnd = endDate || startDate;
  const pax = typeof passengers === 'number' && passengers > 0 ? passengers : 1;
  return vehicles
    .filter((v) => v.enabled && Number(v.seats) >= pax)
    .filter((v) => {
      if (!startDate || !effectiveEnd) return true;
      const conflicting = blocks.some(
        (b) =>
          b.vehicleId === v.id &&
          hasDateRangeOverlap(startDate, effectiveEnd, b.startDate, b.endDate)
      );
      return !conflicting;
    })
    .sort((a, b) => a.seats - b.seats || a.sortOrder - b.sortOrder);
}

export function formatEur(amount: number, locale = 'en-IE'): string {
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency: 'EUR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function generateQuotationReference(date = new Date()): string {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
  const day = String(date.getUTCDate()).padStart(2, '0');
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  if (typeof globalThis.crypto !== 'undefined' && globalThis.crypto.getRandomValues) {
    const bytes = new Uint8Array(6);
    globalThis.crypto.getRandomValues(bytes);
    for (let i = 0; i < bytes.length; i += 1) {
      suffix += alphabet[bytes[i] % alphabet.length];
    }
  } else {
    for (let i = 0; i < 6; i += 1) {
      suffix += alphabet[Math.floor(Math.random() * alphabet.length)];
    }
  }
  return `AR-${year}${month}${day}-${suffix}`;
}

export function buildWhatsAppUrl(params: {
  reference?: string;
  tripType?: string;
  departure?: string;
  destination?: string;
  date?: string;
  passengers?: number;
  language?: 'es' | 'en' | 'fr';
  customMessage?: string;
}): string {
  const phone = '34692380185';
  const lang = params.language === 'en' || params.language === 'fr' ? params.language : 'es';
  let message = params.customMessage;
  if (!message) {
    if (params.reference) {
      const parts =
        lang === 'en'
          ? [`Hello AUTOCARES REHENE, I have generated quotation ${params.reference}. I would like to discuss my bus rental booking.`]
          : lang === 'fr'
            ? [`Bonjour AUTOCARES REHENE, j'ai généré le devis ${params.reference}. Je souhaite discuter de ma réservation d'autocar.`]
            : [`Hola AUTOCARES REHENE, he generado el presupuesto ${params.reference}. Me gustaría consultar mi reserva de autocar.`];

      if (params.departure && params.destination) {
        parts.push(
          lang === 'en'
            ? `Route: ${params.departure} -> ${params.destination}`
            : lang === 'fr'
              ? `Itinéraire : ${params.departure} -> ${params.destination}`
              : `Ruta: ${params.departure} -> ${params.destination}`
        );
      } else if (params.departure) {
        parts.push(
          lang === 'en'
            ? `Location: ${params.departure}`
            : lang === 'fr'
              ? `Lieu : ${params.departure}`
              : `Salida: ${params.departure}`
        );
      }
      if (params.date) {
        parts.push(
          lang === 'en'
            ? `Date: ${params.date}`
            : lang === 'fr'
              ? `Date : ${params.date}`
              : `Fecha: ${params.date}`
        );
      }
      if (params.passengers) {
        parts.push(
          lang === 'en'
            ? `Passengers: ${params.passengers}`
            : lang === 'fr'
              ? `Passagers : ${params.passengers}`
              : `Pasajeros: ${params.passengers}`
        );
      }
      message = parts.join('\n');
    } else {
      message =
        lang === 'en'
          ? 'Hello AUTOCARES REHENE, I would like to enquire about renting a bus or coach.'
          : lang === 'fr'
            ? "Bonjour AUTOCARES REHENE, je souhaite obtenir un devis pour la location d'un autocar."
            : 'Hola AUTOCARES REHENE, me gustaría pedir información para alquilar un autocar.';
    }
  }
  return `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
}
