import type {
  AvailabilityBlock,
  DowntimePricingMode,
  PricingSettings,
  TourPackage,
  TripType,
  Vehicle,
} from '../types/booking';

export interface PriceCalculationInput {
  tripType: TripType;
  outboundDistanceKm: number;
  returnDistanceKm?: number;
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
  vehicleDowntimeFee?: number | null;
  downtimeOverride?: number | null;
}

export interface PriceCalculationResult {
  outboundDistanceKm: number;
  returnDistanceKm: number;
  totalDistanceKm: number;
  idleDays: number;
  ratePerKm: number;
  basePrice: number;
  downtimeCharge: number;
  wheelchairSurcharge: number;
  extraSuitcaseCharge: number;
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
 *
 * Examples:
 * - Same day (2026-12-15 -> 2026-12-15): 0 idle days
 * - Next day (2026-12-15 -> 2026-12-16): 0 idle days
 * - 15 Dec -> 17 Dec (parked on 16th): 1 idle day
 * - 15 Dec -> 20 Dec (parked on 16, 17, 18, 19): 4 idle days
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
 * Computes the exact booking quotation according to AUTOCARES REHENE's rules:
 * - One-way: totalDistanceKm * oneWayRatePerKm (€3.00 default)
 * - Return: (outboundKm + returnKm) * returnRatePerKm (€1.50 default) + downtimeCharge
 * - Valencia City Tour: fixed half-day (€500 / 5h) or full-day (€1,000 / 10h)
 */
export function calculateQuotationPrice(
  input: PriceCalculationInput
): PriceCalculationResult {
  const { tripType, pricing } = input;
  const wcCount = Math.max(0, input.wheelchairCount || 0);
  const scCount = Math.max(0, input.extraSuitcaseCount || 0);

  if (tripType === 'valencia_tour') {
    const pkg: TourPackage = input.tourPackage === 'full_day' ? 'full_day' : 'half_day';
    const fixedTourPrice = roundCurrency(
      pkg === 'full_day' ? pricing.valenciaFullDayPrice : pricing.valenciaHalfDayPrice
    );
    const tourDurationHours =
      pkg === 'full_day'
        ? pricing.valenciaFullDayDurationHours
        : pricing.valenciaHalfDayDurationHours;

    const wheelchairSurcharge = wcCount > 0 ? roundCurrency(fixedTourPrice * 0.30) : 0;
    const extraSuitcaseCharge = roundCurrency(scCount * 5);
    const totalAmount = roundCurrency(fixedTourPrice + wheelchairSurcharge + extraSuitcaseCharge);

    return {
      outboundDistanceKm: 0,
      returnDistanceKm: 0,
      totalDistanceKm: 0,
      idleDays: 0,
      ratePerKm: 0,
      basePrice: fixedTourPrice,
      downtimeCharge: 0,
      wheelchairSurcharge,
      extraSuitcaseCharge,
      fixedTourPrice,
      tourDurationHours,
      totalAmount,
    };
  }

  const outboundKm = roundDistance(input.outboundDistanceKm);

  if (tripType === 'one_way') {
    const rate = roundCurrency(pricing.oneWayRatePerKm);
    const basePrice = roundCurrency(outboundKm * rate);
    const wheelchairSurcharge = wcCount > 0 ? roundCurrency(basePrice * 0.30 * wcCount) : 0;
    const extraSuitcaseCharge = roundCurrency(scCount * 5);
    const totalAmount = roundCurrency(basePrice + wheelchairSurcharge + extraSuitcaseCharge);

    return {
      outboundDistanceKm: outboundKm,
      returnDistanceKm: 0,
      totalDistanceKm: outboundKm,
      idleDays: 0,
      ratePerKm: rate,
      basePrice,
      downtimeCharge: 0,
      wheelchairSurcharge,
      extraSuitcaseCharge,
      fixedTourPrice: null,
      tourDurationHours: null,
      totalAmount,
    };
  }

  // Return trip
  const returnKm = roundDistance(
    input.returnDistanceKm !== undefined ? input.returnDistanceKm : outboundKm
  );
  const totalDistanceKm = roundDistance(outboundKm + returnKm);
  const rate = roundCurrency(pricing.returnRatePerKm);
  const basePrice = roundCurrency(totalDistanceKm * rate);

  const idleDays = calculateIdleDays(input.outboundDate, input.returnDate);
  const effectiveVehicleFee =
    input.vehicleDowntimeFee !== undefined && input.vehicleDowntimeFee !== null
      ? Number(input.vehicleDowntimeFee)
      : Number(pricing.defaultDowntimeFee);

  let downtimeCharge = 0;
  if (input.downtimeOverride !== undefined && input.downtimeOverride !== null) {
    downtimeCharge = roundCurrency(Math.max(0, Number(input.downtimeOverride)));
  } else if (idleDays > 0) {
    const mode: DowntimePricingMode =
      pricing.downtimePricingMode === 'per_idle_day' ? 'per_idle_day' : 'fixed';
    downtimeCharge =
      mode === 'per_idle_day'
        ? roundCurrency(effectiveVehicleFee * idleDays)
        : roundCurrency(effectiveVehicleFee);
  }

  const wheelchairSurcharge = wcCount > 0 ? roundCurrency(basePrice * 0.30 * wcCount) : 0;
  const extraSuitcaseCharge = roundCurrency(scCount * 5);
  const totalAmount = roundCurrency(basePrice + downtimeCharge + wheelchairSurcharge + extraSuitcaseCharge);

  return {
    outboundDistanceKm: outboundKm,
    returnDistanceKm: returnKm,
    totalDistanceKm,
    idleDays,
    ratePerKm: rate,
    basePrice,
    downtimeCharge,
    wheelchairSurcharge,
    extraSuitcaseCharge,
    fixedTourPrice: null,
    tourDurationHours: null,
    totalAmount,
  };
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
  customMessage?: string;
}): string {
  const phone = '34692380185';
  let message = params.customMessage;
  if (!message) {
    if (params.reference) {
      const parts = [
        `Hello AUTOCARES REHENE, I have generated quotation ${params.reference}. I would like to discuss my bus rental booking.`,
      ];
      if (params.departure && params.destination) {
        parts.push(`Route: ${params.departure} -> ${params.destination}`);
      } else if (params.departure) {
        parts.push(`Location: ${params.departure}`);
      }
      if (params.date) {
        parts.push(`Date: ${params.date}`);
      }
      if (params.passengers) {
        parts.push(`Passengers: ${params.passengers}`);
      }
      message = parts.join('\n');
    } else {
      message =
        'Hello AUTOCARES REHENE, I would like to enquire about renting a bus or coach.';
    }
  }
  return `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
}
