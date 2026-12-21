import React, { useEffect, useMemo, useState } from 'react';
import { loadStripe, type Stripe } from '@stripe/stripe-js';
import {
  Elements,
  PaymentElement,
  useElements,
  useStripe,
} from '@stripe/react-stripe-js';
import {
  AlertCircle,
  ArrowLeft,
  Bus,
  Calendar,
  CheckCircle2,
  CreditCard,
  ExternalLink,
  Loader2,
  Lock,
  MapPin,
  ShieldCheck,
  Users,
} from 'lucide-react';
import type { Language, PaymentRecord, PaymentStatus, QuotationSnapshot } from '../../types/booking';
import { formatEur } from '../../utils/pricing';

interface CheckoutPageProps {
  reference: string;
  language: Language;
  onNavigate: (path: string) => void;
}

interface StripeConfig {
  configured: boolean;
  publishableKey: string | null;
  currency: 'EUR';
  mode: 'test' | 'live' | null;
  hostedCheckoutAvailable: boolean;
}

const COPY: Record<Language, Record<string, string>> = {
  es: {
    step1: 'Presupuesto',
    step2: 'Pago seguro',
    step3: 'Confirmación',
    title: 'Finalizar pago de tu reserva',
    subtitle: 'Pago cifrado con SSL y protegido por Stripe. Aceptamos Visa, Mastercard, American Express, Apple Pay y Google Pay.',
    backToQuote: 'Volver al presupuesto',
    summaryTitle: 'Resumen de la reserva',
    reference: 'Referencia',
    customer: 'Cliente',
    route: 'Itinerario',
    date: 'Fecha de salida',
    passengers: 'Pasajeros',
    coach: 'Autocar seleccionado',
    deadhead: 'Desplazamiento parking',
    downtime: 'Estancia / inactividad',
    wheelchair: 'Recargo silla de ruedas (fijo)',
    extraSuitcases: 'Maletas extra',
    tolls: 'Peajes y aparcamiento',
    subtotalExVat: 'Subtotal (sin IVA)',
    vat: 'IVA',
    totalPayable: 'Total a pagar',
    paymentTitle: 'Datos de pago',
    email: 'Correo electrónico',
    phone: 'Teléfono de contacto',
    billingName: 'Nombre o empresa de facturación',
    billingAddress: 'Dirección de facturación (opcional)',
    cardSection: 'Método de pago',
    termsPrefix: 'Acepto los',
    termsLink: 'Términos y Condiciones',
    termsAnd: 'y la',
    privacyLink: 'Política de Privacidad',
    payNow: 'PAGAR AHORA',
    paying: 'Procesando pago...',
    hostedBtn: 'Pagar con Stripe Checkout',
    hostedNote: '¿Prefieres la página segura alojada de Stripe? Haz clic arriba.',
    secureBadge: 'Pago 100% seguro · Cifrado SSL 256-bit · Autenticación 3D Secure (SCA)',
    accepted: 'Métodos aceptados',
    termsError: 'Debes aceptar los Términos y Condiciones para continuar.',
    notConfiguredTitle: 'Pasarela Stripe pendiente de configuración',
    notConfiguredBody: 'Añade las claves STRIPE_PUBLISHABLE_KEY, STRIPE_SECRET_KEY y STRIPE_WEBHOOK_SECRET en las variables de entorno del servidor para activar los pagos online.',
    alreadyPaidTitle: 'Esta reserva ya está pagada',
    alreadyPaidBtn: 'Ver confirmación de reserva',
    loadError: 'No se pudo cargar la reserva.',
    testModeBanner: 'MODO PRUEBA STRIPE ACTIVO — No se realizarán cargos reales.',
    orDivider: 'o',
    initPaymentBtn: 'Cargar formulario seguro de tarjeta',
  },
  en: {
    step1: 'Quotation',
    step2: 'Secure Payment',
    step3: 'Confirmation',
    title: 'Complete your booking payment',
    subtitle: 'SSL-encrypted checkout powered by Stripe. Visa, Mastercard, American Express, Apple Pay, and Google Pay accepted.',
    backToQuote: 'Back to quotation',
    summaryTitle: 'Booking Summary',
    reference: 'Reference',
    customer: 'Customer',
    route: 'Route',
    date: 'Travel date',
    passengers: 'Passengers',
    coach: 'Selected coach',
    deadhead: 'Parking positioning',
    downtime: 'Bus downtime',
    wheelchair: 'Wheelchair surcharge (flat)',
    extraSuitcases: 'Extra suitcases',
    tolls: 'Tolls & parking',
    subtotalExVat: 'Subtotal (excl. VAT)',
    vat: 'VAT',
    totalPayable: 'Total payable',
    paymentTitle: 'Payment Details',
    email: 'Customer email',
    phone: 'Contact number',
    billingName: 'Billing name or company',
    billingAddress: 'Billing address (optional)',
    cardSection: 'Payment method',
    termsPrefix: 'I accept the',
    termsLink: 'Terms and Conditions',
    termsAnd: 'and',
    privacyLink: 'Privacy Policy',
    payNow: 'PAY NOW',
    paying: 'Processing payment...',
    hostedBtn: 'Pay via Stripe Hosted Checkout',
    hostedNote: 'Prefer Stripe’s hosted checkout page? Use the option above.',
    secureBadge: '100% Secure Payment · 256-bit SSL · 3D Secure (SCA) Protected',
    accepted: 'Accepted payment methods',
    termsError: 'Please accept the Terms and Conditions before paying.',
    notConfiguredTitle: 'Stripe gateway awaiting configuration',
    notConfiguredBody: 'Add STRIPE_PUBLISHABLE_KEY, STRIPE_SECRET_KEY, and STRIPE_WEBHOOK_SECRET in your server environment variables to activate live/test payments.',
    alreadyPaidTitle: 'This booking has already been paid',
    alreadyPaidBtn: 'View Booking Confirmation',
    loadError: 'Unable to load booking details.',
    testModeBanner: 'STRIPE TEST MODE ACTIVE — No real charges will be made.',
    orDivider: 'or',
    initPaymentBtn: 'Load secure card form',
  },
  fr: {
    step1: 'Devis',
    step2: 'Paiement sécurisé',
    step3: 'Confirmation',
    title: 'Finaliser le paiement de votre réservation',
    subtitle: 'Paiement chiffré SSL propulsé par Stripe. Visa, Mastercard, American Express, Apple Pay et Google Pay acceptés.',
    backToQuote: 'Retour au devis',
    summaryTitle: 'Récapitulatif de la réservation',
    reference: 'Référence',
    customer: 'Client',
    route: 'Itinéraire',
    date: 'Date de départ',
    passengers: 'Passagers',
    coach: 'Autocar sélectionné',
    deadhead: 'Mise en place parking',
    downtime: 'Immobilisation',
    wheelchair: 'Supplément fauteuil (forfait)',
    extraSuitcases: 'Valises supplémentaires',
    tolls: 'Péages et stationnement',
    subtotalExVat: 'Sous-total (HT)',
    vat: 'TVA',
    totalPayable: 'Montant total à payer',
    paymentTitle: 'Détails de paiement',
    email: 'Email',
    phone: 'Téléphone',
    billingName: 'Nom ou société de facturation',
    billingAddress: 'Adresse de facturation (optionnel)',
    cardSection: 'Moyen de paiement',
    termsPrefix: 'J’accepte les',
    termsLink: 'Conditions Générales',
    termsAnd: 'et la',
    privacyLink: 'Politique de Confidentialité',
    payNow: 'PAYER MAINTENANT',
    paying: 'Paiement en cours...',
    hostedBtn: 'Payer via Stripe Checkout',
    hostedNote: 'Vous préférez la page hébergée Stripe ? Utilisez le bouton ci-dessus.',
    secureBadge: 'Paiement 100% sécurisé · SSL 256-bit · 3D Secure (SCA)',
    accepted: 'Moyens acceptés',
    termsError: 'Veuillez accepter les Conditions Générales avant de payer.',
    notConfiguredTitle: 'Passerelle Stripe en attente de configuration',
    notConfiguredBody: 'Ajoutez STRIPE_PUBLISHABLE_KEY, STRIPE_SECRET_KEY et STRIPE_WEBHOOK_SECRET dans les variables d’environnement du serveur.',
    alreadyPaidTitle: 'Cette réservation est déjà payée',
    alreadyPaidBtn: 'Voir la confirmation',
    loadError: 'Impossible de charger la réservation.',
    testModeBanner: 'MODE TEST STRIPE ACTIF — Aucun débit réel ne sera effectué.',
    orDivider: 'ou',
    initPaymentBtn: 'Charger le formulaire sécurisé',
  },
};

const EmbeddedPaymentForm: React.FC<{
  reference: string;
  totalAmount: number;
  acceptedTerms: boolean;
  onTermsError: () => void;
  billingName: string;
  billingEmail: string;
  billingPhone: string;
  labels: Record<string, string>;
  onNavigate: (path: string) => void;
}> = ({
  reference,
  totalAmount,
  acceptedTerms,
  onTermsError,
  billingName,
  billingEmail,
  billingPhone,
  labels,
  onNavigate,
}) => {
  const stripe = useStripe();
  const elements = useElements();
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!acceptedTerms) {
      onTermsError();
      return;
    }
    if (!stripe || !elements) return;

    setSubmitting(true);
    setErrorMsg(null);

    try {
      const returnUrl = `${window.location.origin}/payment-processing?ref=${encodeURIComponent(reference)}`;
      const result = await stripe.confirmPayment({
        elements,
        confirmParams: {
          return_url: returnUrl,
          payment_method_data: {
            billing_details: {
              name: billingName || undefined,
              email: billingEmail || undefined,
              phone: billingPhone || undefined,
            },
          },
        },
        redirect: 'if_required',
      });

      if (result.error) {
        setErrorMsg(result.error.message || 'Payment failed.');
        if (result.error.type === 'card_error' || result.error.type === 'validation_error') {
          setSubmitting(false);
          return;
        }
        onNavigate(`/payment-failed?ref=${encodeURIComponent(reference)}`);
        return;
      }

      const piId = result.paymentIntent?.id || '';
      const status = result.paymentIntent?.status;
      if (status === 'succeeded') {
        onNavigate(
          `/payment-processing?ref=${encodeURIComponent(reference)}&payment_intent=${encodeURIComponent(piId)}`
        );
      } else if (status === 'processing') {
        onNavigate(
          `/payment-pending?ref=${encodeURIComponent(reference)}&payment_intent=${encodeURIComponent(piId)}`
        );
      } else {
        onNavigate(
          `/payment-processing?ref=${encodeURIComponent(reference)}&payment_intent=${encodeURIComponent(piId)}`
        );
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unexpected payment error.');
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="p-4 rounded-2xl border border-slate-200 bg-white">
        <PaymentElement options={{ layout: 'tabs' }} />
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-medium text-red-700 flex items-start gap-2"
        >
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{errorMsg}</span>
        </div>
      )}

      <button
        type="submit"
        disabled={!stripe || submitting}
        className="w-full py-3.5 px-6 rounded-xl bg-gradient-to-r from-[#FF6B00] to-[#E04A00] hover:opacity-95 disabled:opacity-60 text-white text-base font-bold shadow-lg shadow-orange-500/25 flex items-center justify-center gap-2 transition-all cursor-pointer"
      >
        {submitting ? (
          <>
            <Loader2 className="w-5 h-5 animate-spin" />
            <span>{labels.paying}</span>
          </>
        ) : (
          <>
            <Lock className="w-4 h-4" />
            <span>
              {labels.payNow} · {formatEur(totalAmount)}
            </span>
          </>
        )}
      </button>
    </form>
  );
};

export const CheckoutPage: React.FC<CheckoutPageProps> = ({
  reference,
  language,
  onNavigate,
}) => {
  const L = COPY[language];
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [booking, setBooking] = useState<QuotationSnapshot | null>(null);
  const [paymentStatus, setPaymentStatus] = useState<PaymentStatus>('unpaid');
  const [stripeConfig, setStripeConfig] = useState<StripeConfig | null>(null);
  const [, setLatestPayment] = useState<PaymentRecord | null>(null);

  const [billingName, setBillingName] = useState('');
  const [billingEmail, setBillingEmail] = useState('');
  const [billingPhone, setBillingPhone] = useState('');
  const [billingAddress, setBillingAddress] = useState('');
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [termsError, setTermsError] = useState(false);
  const [hostedLoading, setHostedLoading] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const [clientSecret, setClientSecret] = useState<string | null>(null);
  const [intentLoading, setIntentLoading] = useState(false);
  const [stripePromise, setStripePromise] = useState<Promise<Stripe | null> | null>(null);
  const [legalOpen, setLegalOpen] = useState<'terms' | 'privacy' | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    fetch(`/api/payments/booking/${encodeURIComponent(reference)}`, { cache: 'no-store' })
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || L.loadError);
        return data;
      })
      .then((data) => {
        if (!active) return;
        setBooking(data.booking);
        setPaymentStatus(data.paymentStatus || 'unpaid');
        setLatestPayment(data.payment || null);
        setStripeConfig(data.stripe);
        setBillingName(data.booking?.customer?.fullName || '');
        setBillingEmail(data.booking?.customer?.email || '');
        setBillingPhone(data.booking?.customer?.phone || '');
        if (data.stripe?.publishableKey) {
          setStripePromise(loadStripe(data.stripe.publishableKey));
        }
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : L.loadError);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [reference, L.loadError]);

  const handleLoadEmbeddedIntent = async () => {
    if (!booking || !stripeConfig?.configured) return;
    if (!acceptedTerms) {
      setTermsError(true);
      return;
    }
    setTermsError(false);
    setIntentLoading(true);
    setActionError(null);
    try {
      const res = await fetch('/api/payments/create-intent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          reference,
          acceptedTerms: true,
          billingName: billingName.trim() || null,
          billingEmail: billingEmail.trim() || null,
          billingPhone: billingPhone.trim() || null,
          billingAddress: billingAddress.trim() || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not initialize payment form.');
      setClientSecret(data.clientSecret);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Unable to start payment.');
    } finally {
      setIntentLoading(false);
    }
  };

  const handleHostedCheckout = async () => {
    if (!booking) return;
    if (!acceptedTerms) {
      setTermsError(true);
      return;
    }
    setTermsError(false);
    setHostedLoading(true);
    setActionError(null);
    try {
      const res = await fetch('/api/payments/create-checkout-session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          reference,
          acceptedTerms: true,
          billingName: billingName.trim() || null,
          billingEmail: billingEmail.trim() || null,
          billingPhone: billingPhone.trim() || null,
          billingAddress: billingAddress.trim() || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Unable to redirect to Stripe Checkout.');
      if (data.url) {
        window.location.href = data.url;
      }
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Unable to start Stripe Checkout.');
      setHostedLoading(false);
    }
  };

  const elementsOptions = useMemo(
    () =>
      clientSecret
        ? {
            clientSecret,
            appearance: {
              theme: 'stripe' as const,
              variables: {
                fontFamily: 'Poppins, system-ui, sans-serif',
                colorPrimary: '#FF5C00',
                borderRadius: '12px',
              },
            },
          }
        : undefined,
    [clientSecret]
  );

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F7F8FA] flex items-center justify-center p-6">
        <div className="flex flex-col items-center gap-3 text-slate-600">
          <Loader2 className="w-8 h-8 animate-spin text-[#FF5C00]" />
          <span className="text-sm font-medium">{L.step2}...</span>
        </div>
      </div>
    );
  }

  if (error || !booking) {
    return (
      <div className="min-h-screen bg-[#F7F8FA] flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white rounded-3xl border border-slate-200 shadow-sm p-8 text-center space-y-4">
          <AlertCircle className="w-10 h-10 text-red-500 mx-auto" />
          <p className="text-sm text-slate-700">{error || L.loadError}</p>
          <button
            type="button"
            onClick={() => onNavigate('/')}
            className="px-5 py-2.5 rounded-xl bg-[#0D0D0F] text-white text-sm font-semibold cursor-pointer"
          >
            AUTOCARES REHENE
          </button>
        </div>
      </div>
    );
  }

  if (paymentStatus === 'paid' || paymentStatus === 'partially_refunded' || paymentStatus === 'refunded') {
    return (
      <div className="min-h-screen bg-[#F7F8FA] flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white rounded-3xl border border-emerald-200 shadow-sm p-8 text-center space-y-4">
          <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto" />
          <h1 className="text-xl font-bold text-slate-900">{L.alreadyPaidTitle}</h1>
          <p className="text-sm text-slate-600">{booking.reference} · {formatEur(booking.totalAmount)}</p>
          <button
            type="button"
            onClick={() => onNavigate(`/booking-confirmation?ref=${encodeURIComponent(booking.reference)}`)}
            className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold cursor-pointer"
          >
            {L.alreadyPaidBtn}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F7F8FA] text-slate-900 py-6 sm:py-10 px-4">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Top bar + logo + stepper */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => onNavigate(`/quotation/${encodeURIComponent(booking.reference)}`)}
            className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{L.backToQuote}</span>
          </button>

          <img
            src="/assets/aistudio/autocares_rehene_png_1483a4bb.png"
            alt="AUTOCARES REHENE"
            className="h-8 w-auto object-contain"
          />

          <div className="flex items-center gap-2 text-xs font-semibold">
            <span className="px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-700">1. {L.step1}</span>
            <span className="text-slate-300">→</span>
            <span className="px-2.5 py-1 rounded-full bg-[#FF5C00] text-white">2. {L.step2}</span>
            <span className="text-slate-300">→</span>
            <span className="px-2.5 py-1 rounded-full bg-slate-200 text-slate-500">3. {L.step3}</span>
          </div>
        </div>

        {stripeConfig?.mode === 'test' && (
          <div className="rounded-xl bg-amber-50 border border-amber-200 px-4 py-2.5 text-xs font-semibold text-amber-800 text-center">
            {L.testModeBanner}
          </div>
        )}

        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0D0D0F]">{L.title}</h1>
          <p className="text-sm text-slate-600 mt-1">{L.subtitle}</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: Booking Summary */}
          <aside className="lg:col-span-5 bg-white rounded-3xl border border-slate-200/90 shadow-sm p-6 space-y-5 lg:sticky lg:top-6">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <h2 className="text-base font-bold text-[#0D0D0F]">{L.summaryTitle}</h2>
              <span className="px-2.5 py-1 rounded-lg bg-orange-50 text-[#E04A00] text-xs font-bold tabular-nums">
                {booking.reference}
              </span>
            </div>

            <div className="space-y-3 text-sm">
              <div className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-[#FF5C00] shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-slate-900">{booking.departureLocation}</p>
                  {booking.destination && (
                    <p className="text-slate-500 text-xs mt-0.5">→ {booking.destination}</p>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-2.5 text-slate-700">
                <Calendar className="w-4 h-4 text-[#FF5C00] shrink-0" />
                <span>
                  {booking.outboundDate} · {booking.outboundTime}
                  {booking.returnDate ? ` → ${booking.returnDate}` : ''}
                </span>
              </div>
              <div className="flex items-center gap-2.5 text-slate-700">
                <Users className="w-4 h-4 text-[#FF5C00] shrink-0" />
                <span>
                  {booking.passengers} {L.passengers}
                </span>
              </div>
              <div className="flex items-center gap-2.5 text-slate-700">
                <Bus className="w-4 h-4 text-[#FF5C00] shrink-0" />
                <span className="font-medium">
                  {booking.vehicleName} ({booking.vehicleSeats})
                </span>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100 space-y-2 text-xs tabular-nums">
              <div className="flex justify-between text-slate-700">
                <span>{L.coach}</span>
                <span className="font-semibold">{formatEur(booking.basePrice)}</span>
              </div>
              {Number(booking.deadheadCharge || 0) > 0 && (
                <div className="flex justify-between text-slate-700">
                  <span>{L.deadhead} ({Number(booking.deadheadKm).toFixed(1)} km)</span>
                  <span className="font-semibold">{formatEur(booking.deadheadCharge)}</span>
                </div>
              )}
              {Number(booking.downtimeCharge || 0) > 0 && (
                <div className="flex justify-between text-slate-700">
                  <span>{L.downtime}</span>
                  <span className="font-semibold">{formatEur(booking.downtimeCharge)}</span>
                </div>
              )}
              {Number(booking.wheelchairSurcharge || 0) > 0 && (
                <div className="flex justify-between text-slate-700">
                  <span>{L.wheelchair}</span>
                  <span className="font-semibold">{formatEur(booking.wheelchairSurcharge)}</span>
                </div>
              )}
              {Number(booking.extraSuitcaseCharge || 0) > 0 && (
                <div className="flex justify-between text-slate-700">
                  <span>{L.extraSuitcases} ({booking.extraSuitcaseCount})</span>
                  <span className="font-semibold">{formatEur(booking.extraSuitcaseCharge)}</span>
                </div>
              )}
              {Number(booking.tollsAndParking || 0) > 0 && (
                <div className="flex justify-between text-slate-700">
                  <span>{L.tolls}</span>
                  <span className="font-semibold">{formatEur(booking.tollsAndParking)}</span>
                </div>
              )}
              {Number(booking.vatPercent || 0) > 0 && (
                <>
                  <div className="flex justify-between text-slate-500 pt-1 border-t border-slate-100">
                    <span>{L.subtotalExVat}</span>
                    <span>{formatEur(booking.subtotalExVat)}</span>
                  </div>
                  <div className="flex justify-between text-slate-500">
                    <span>{L.vat} ({booking.vatPercent}%)</span>
                    <span>{formatEur(booking.vatAmount)}</span>
                  </div>
                </>
              )}
            </div>

            <div className="rounded-2xl bg-[#0D0D0F] text-white px-5 py-4 flex items-center justify-between">
              <span className="text-sm font-semibold">{L.totalPayable}</span>
              <span className="text-2xl font-extrabold text-[#FF7A2E] tabular-nums">
                {formatEur(booking.totalAmount)}
              </span>
            </div>
          </aside>

          {/* Right: Payment Details & Stripe Element */}
          <section className="lg:col-span-7 bg-white rounded-3xl border border-slate-200/90 shadow-sm p-6 sm:p-7 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
              <h2 className="text-base font-bold text-[#0D0D0F] flex items-center gap-2">
                <CreditCard className="w-5 h-5 text-[#FF5C00]" />
                <span>{L.paymentTitle}</span>
              </h2>
              <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-semibold text-slate-500">
                <span className="px-2 py-0.5 rounded bg-slate-100">Visa</span>
                <span className="px-2 py-0.5 rounded bg-slate-100">Mastercard</span>
                <span className="px-2 py-0.5 rounded bg-slate-100">Amex</span>
                <span className="px-2 py-0.5 rounded bg-slate-100">Apple Pay</span>
                <span className="px-2 py-0.5 rounded bg-slate-100">Google Pay</span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">{L.email}</label>
                <input
                  type="email"
                  value={billingEmail}
                  onChange={(e) => setBillingEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF5C00]/25 focus:border-[#FF5C00]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">{L.phone}</label>
                <input
                  type="tel"
                  value={billingPhone}
                  onChange={(e) => setBillingPhone(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF5C00]/25 focus:border-[#FF5C00]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">{L.billingName}</label>
                <input
                  type="text"
                  value={billingName}
                  onChange={(e) => setBillingName(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF5C00]/25 focus:border-[#FF5C00]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">{L.billingAddress}</label>
                <input
                  type="text"
                  value={billingAddress}
                  onChange={(e) => setBillingAddress(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF5C00]/25 focus:border-[#FF5C00]"
                />
              </div>
            </div>

            {/* Terms & Privacy Checkbox */}
            <div className="space-y-2">
              <label className="flex items-start gap-2.5 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={acceptedTerms}
                  onChange={(e) => {
                    setAcceptedTerms(e.target.checked);
                    if (e.target.checked) setTermsError(false);
                  }}
                  className="w-4 h-4 mt-0.5 accent-[#FF5C00]"
                />
                <span>
                  {L.termsPrefix}{' '}
                  <button
                    type="button"
                    onClick={() => setLegalOpen('terms')}
                    className="font-semibold text-[#E04A00] underline cursor-pointer"
                  >
                    {L.termsLink}
                  </button>{' '}
                  {L.termsAnd}{' '}
                  <button
                    type="button"
                    onClick={() => setLegalOpen('privacy')}
                    className="font-semibold text-[#E04A00] underline cursor-pointer"
                  >
                    {L.privacyLink}
                  </button>
                  .
                </span>
              </label>
              {termsError && (
                <p role="alert" className="text-xs font-semibold text-red-600">
                  {L.termsError}
                </p>
              )}
            </div>

            {actionError && (
              <div
                role="alert"
                className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs font-medium text-red-700 flex items-start gap-2"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{actionError}</span>
              </div>
            )}

            {!stripeConfig?.configured && !stripeConfig?.hostedCheckoutAvailable ? (
              <div className="p-5 rounded-2xl bg-amber-50 border border-amber-200 space-y-2">
                <p className="text-sm font-bold text-amber-900">{L.notConfiguredTitle}</p>
                <p className="text-xs text-amber-800 leading-relaxed">{L.notConfiguredBody}</p>
              </div>
            ) : (
              <div className="space-y-4">
                {/* Embedded Stripe PaymentElement */}
                {clientSecret && stripePromise && elementsOptions ? (
                  <Elements stripe={stripePromise} options={elementsOptions}>
                    <EmbeddedPaymentForm
                      reference={reference}
                      totalAmount={booking.totalAmount}
                      acceptedTerms={acceptedTerms}
                      onTermsError={() => setTermsError(true)}
                      billingName={billingName}
                      billingEmail={billingEmail}
                      billingPhone={billingPhone}
                      labels={L}
                      onNavigate={onNavigate}
                    />
                  </Elements>
                ) : (
                  stripeConfig?.configured && (
                    <button
                      type="button"
                      disabled={intentLoading}
                      onClick={() => void handleLoadEmbeddedIntent()}
                      className="w-full py-3.5 px-6 rounded-xl bg-gradient-to-r from-[#FF6B00] to-[#E04A00] hover:opacity-95 disabled:opacity-60 text-white text-base font-bold shadow-lg shadow-orange-500/25 flex items-center justify-center gap-2 cursor-pointer"
                    >
                      {intentLoading ? (
                        <Loader2 className="w-5 h-5 animate-spin" />
                      ) : (
                        <Lock className="w-4 h-4" />
                      )}
                      <span>
                        {L.payNow} · {formatEur(booking.totalAmount)}
                      </span>
                    </button>
                  )
                )}

                {stripeConfig?.hostedCheckoutAvailable && (
                  <>
                    <div className="flex items-center gap-3 text-xs text-slate-400">
                      <span className="h-px flex-1 bg-slate-200" />
                      <span>{L.orDivider}</span>
                      <span className="h-px flex-1 bg-slate-200" />
                    </div>
                    <button
                      type="button"
                      disabled={hostedLoading}
                      onClick={() => void handleHostedCheckout()}
                      className="w-full py-3 px-5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer"
                    >
                      {hostedLoading ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <ExternalLink className="w-4 h-4 text-[#FF5C00]" />
                      )}
                      <span>{L.hostedBtn}</span>
                    </button>
                  </>
                )}
              </div>
            )}

            <div className="pt-2 flex items-center justify-center gap-2 text-[11px] font-medium text-emerald-700 bg-emerald-50 border border-emerald-100 rounded-xl px-3 py-2.5 text-center">
              <ShieldCheck className="w-4 h-4 shrink-0" />
              <span>{L.secureBadge}</span>
            </div>
          </section>
        </div>
      </div>

      {/* Terms / Privacy quick modal */}
      {legalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setLegalOpen(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-xl"
          >
            <h3 className="text-lg font-bold text-[#0D0D0F]">
              {legalOpen === 'terms' ? L.termsLink : L.privacyLink}
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              {legalOpen === 'terms'
                ? 'Cancellation free of charge 72h+ before scheduled departure. Less than 72h notice or no-show: 100% invoiced. Subject to fleet availability and force majeure protections. Prices include private coach hire with licensed driver.'
                : 'AUTOCARES REHENE processes personal data solely to manage your quotation, booking, transport service, and payment invoicing in accordance with GDPR (EU) 2016/679 and LOPDGDD 3/2018. Card details are handled exclusively by Stripe — we never store card numbers or CVV.'}
            </p>
            <button
              type="button"
              onClick={() => setLegalOpen(null)}
              className="px-4 py-2 rounded-xl bg-[#0D0D0F] text-white text-xs font-semibold cursor-pointer"
            >
              OK
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
