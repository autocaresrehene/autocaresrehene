export type Language = 'en' | 'fr' | 'es';

export type TripType = 'one_way' | 'return' | 'valencia_tour';

export type TourPackage = 'half_day' | 'full_day';

export type DowntimePricingMode = 'fixed' | 'per_idle_day';

export type VehiclePricingMode = 'per_km' | 'mixed' | 'per_hour';

export type WheelchairSurchargeBase = 'base_only' | 'total';

export type ObservatorioTier = 'over_55' | '39_55' | '26_38' | '10_25' | 'custom';

export type ObservatorioScenario = 'bajo' | 'media' | 'alto' | 'custom';

export type PaymentStatus =
  | 'unpaid'
  | 'pending'
  | 'processing'
  | 'paid'
  | 'failed'
  | 'cancelled'
  | 'refunded'
  | 'partially_refunded';

export type BookingStatus =
  | 'new'
  | 'pending'
  | 'quotation_sent'
  | 'confirmed'
  | 'completed'
  | 'cancelled';

export interface Vehicle {
  id: number;
  name: string;
  category: string;
  seats: number;
  luggageCapacity: number | null;
  transmission: string | null;
  doors: number | null;
  description: string | null;
  features: string[];
  mainPhoto: string;
  photos: string[];
  downtimeFee: number;
  // Per-bus customizable pricing configuration
  pricingMode: VehiclePricingMode;
  oneWayRatePerKm: number | null;
  returnRatePerKm: number | null;
  hourlyRate: number | null;
  mixedHourlyRate: number | null;
  mixedKmRate: number | null;
  downtimePricingMode: DowntimePricingMode | null;
  wheelchairSurchargePercent: number;
  wheelchairSurchargeBase: WheelchairSurchargeBase;
  extraSuitcaseFee: number;
  marginPercent: number;
  vatPercent: number;
  tollsAndParking: number;
  observatorioTier: ObservatorioTier | null;
  observatorioScenario: ObservatorioScenario | null;
  enabled: boolean;
  sortOrder: number;
}

export interface PricingSettings {
  id: number;
  oneWayRatePerKm: number;
  returnRatePerKm: number;
  defaultDowntimeFee: number;
  downtimePricingMode: DowntimePricingMode;
  valenciaHalfDayDurationHours: number;
  valenciaHalfDayPrice: number;
  valenciaFullDayDurationHours: number;
  valenciaFullDayPrice: number;
  // Bus Parking / Depot positioning (deadhead) settings
  depotEnabled: boolean;
  depotAddress: string;
  depotLat: number | null;
  depotLng: number | null;
  oneWayDeadheadOutbound: boolean; // Parking -> Pickup
  oneWayDeadheadReturn: boolean;   // Destination -> Parking
  returnDeadheadOutbound: boolean; // Parking -> Pickup
  returnDeadheadReturn: boolean;   // Pickup -> Parking
}

export interface AvailabilityBlock {
  id: number;
  vehicleId: number;
  startDate: string;
  endDate: string;
  reason: 'manual_block' | 'maintenance' | 'booking';
  bookingId: number | null;
  notes: string | null;
}

export interface CustomerInfo {
  id?: number;
  fullName: string;
  email: string;
  phone: string;
  companyName?: string | null;
  preferredLanguage?: Language;
}

export interface QuotationSnapshot {
  reference: string;
  quotationDate: string;
  tripType: TripType;
  tourPackage: TourPackage | null;
  tourDurationHours: number | null;
  departureLocation: string;
  destination: string;
  intermediateStops: string[];
  outboundDate: string;
  outboundTime: string;
  returnDate: string | null;
  returnTime: string | null;
  passengers: number;
  luggageCount: number;
  wheelchairCount: number;
  extraSuitcaseCount: number;
  vehicleName: string;
  vehicleCategory: string;
  vehicleSeats: number;
  outboundDistanceKm: number;
  returnDistanceKm: number;
  totalDistanceKm: number;
  depotAddress: string | null;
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
  downtimePricingMode: DowntimePricingMode;
  fixedTourPrice: number | null;
  totalAmount: number;
  currency: string;
  customer: CustomerInfo;
  comments: string | null;
  status?: BookingStatus;
  paymentStatus?: PaymentStatus;
  language: Language;
}

export interface BookingRecord {
  id: number;
  reference: string;
  customerId: number;
  vehicleId: number;
  tripType: TripType;
  tourPackage: TourPackage | null;
  departureLocation: string;
  destination: string;
  intermediateStops: string[];
  outboundDate: string;
  outboundTime: string;
  returnDate: string | null;
  returnTime: string | null;
  passengers: number;
  luggageCount: number;
  wheelchairCount: number;
  extraSuitcaseCount: number;
  outboundDistanceKm: number;
  returnDistanceKm: number;
  totalDistanceKm: number;
  depotAddress: string | null;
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
  downtimeOverride: number | null;
  wheelchairSurchargePercent: number;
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
  currency: string;
  status: BookingStatus;
  paymentStatus?: PaymentStatus;
  comments: string | null;
  language: Language;
  routePolyline: string | null;
  createdAt: string;
  updatedAt: string;
  customer?: CustomerInfo;
  vehicle?: Vehicle;
  emailLogs?: EmailLogRecord[];
}

export interface EmailLogRecord {
  id: number;
  bookingId: number;
  quotationReference: string;
  recipientEmail: string;
  subject: string;
  status: 'sent' | 'queued_no_smtp' | 'failed';
  errorMessage: string | null;
  sentAt: string;
}

export interface PaymentRefundRecord {
  id: number;
  paymentId: number;
  bookingId: number;
  stripeRefundId: string;
  amount: number;
  currency: string;
  reason: string | null;
  status: string;
  createdByEmail: string | null;
  createdAt: string;
}

export interface PaymentRecord {
  id: number;
  bookingId: number;
  customerId: number;
  bookingReference: string;
  stripeCustomerId: string | null;
  stripeSessionId: string | null;
  stripePaymentIntentId: string | null;
  transactionId: string | null;
  amount: number;
  refundedAmount: number;
  currency: string;
  status: PaymentStatus;
  paymentMethodType: string | null;
  cardBrand: string | null;
  cardLast4: string | null;
  failureReason: string | null;
  receiptUrl: string | null;
  billingName: string | null;
  billingEmail: string | null;
  billingAddress: string | null;
  createdAt: string;
  completedAt: string | null;
  updatedAt: string;
  customerName?: string | null;
  customerEmail?: string | null;
  customerPhone?: string | null;
  refunds?: PaymentRefundRecord[];
}

export interface PaymentSummaryForPdf {
  status: PaymentStatus;
  transactionId: string | null;
  paymentMethodLabel: string | null;
  paidAt: string | null;
  amountPaid: number;
  refundedAmount: number;
}

export interface RouteEndpoint {
  address: string;
  placeId?: string;
  lat?: number;
  lng?: number;
}
