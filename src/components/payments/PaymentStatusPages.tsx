import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Download,
  Home,
  Loader2,
  Mail,
  MessageCircle,
  RefreshCw,
  RotateCcw,
  XCircle,
} from 'lucide-react';
import type { Language, PaymentRecord, PaymentStatus, QuotationSnapshot } from '../../types/booking';
import { buildWhatsAppUrl, formatEur } from '../../utils/pricing';

interface VerifyPayload {
  booking: QuotationSnapshot | null;
  bookingStatus: string | null;
  paymentStatus: PaymentStatus;
  payment: PaymentRecord | null;
  emailSent: boolean;
}

interface StatusPageProps {
  language: Language;
  onNavigate: (path: string) => void;
}

function getQueryParams() {
  const sp = new URLSearchParams(window.location.search);
  return {
    ref: sp.get('ref') || '',
    sessionId: sp.get('session_id') || '',
    paymentIntent: sp.get('payment_intent') || '',
  };
}

function StatusShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-[#F7F8FA] text-slate-900 py-10 px-4 flex flex-col items-center justify-center">
      <img
        src="/assets/aistudio/autocares_rehene_png_1483a4bb.png"
        alt="AUTOCARES REHENE"
        className="h-9 w-auto object-contain mb-6"
      />
      <div className="max-w-2xl w-full bg-white rounded-3xl border border-slate-200/90 shadow-sm p-6 sm:p-9 space-y-6">
        {children}
      </div>
    </div>
  );
}

function useVerifiedPayment(ref: string, sessionId: string, paymentIntent: string, poll = false) {
  const [data, setData] = useState<VerifyPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (!ref) {
      setLoading(false);
      setError('Missing booking reference.');
      return;
    }
    let active = true;
    const qs = new URLSearchParams({ ref });
    if (sessionId) qs.set('session_id', sessionId);
    if (paymentIntent) qs.set('payment_intent', paymentIntent);

    fetch(`/api/payments/verify?${qs.toString()}`, { cache: 'no-store' })
      .then(async (res) => {
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || 'Verification failed.');
        return json;
      })
      .then((json: VerifyPayload) => {
        if (!active) return;
        setData(json);
        setError(null);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Verification failed.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [ref, sessionId, paymentIntent, tick]);

  useEffect(() => {
    if (!poll || !ref) return;
    if (data?.paymentStatus === 'paid' || data?.paymentStatus === 'failed' || data?.paymentStatus === 'cancelled') {
      return;
    }
    const id = window.setInterval(() => setTick((n) => n + 1), 5000);
    return () => window.clearInterval(id);
  }, [poll, ref, data?.paymentStatus]);

  return { data, loading, error, refresh: () => setTick((n) => n + 1) };
}

const STATUS_BADGE: Record<PaymentStatus, { label: Record<Language, string>; cls: string }> = {
  paid: { label: { es: 'Pagado', en: 'Paid', fr: 'Payé' }, cls: 'bg-emerald-100 text-emerald-800 border-emerald-200' },
  pending: { label: { es: 'Pendiente', en: 'Pending', fr: 'En attente' }, cls: 'bg-amber-100 text-amber-800 border-amber-200' },
  processing: { label: { es: 'Procesando', en: 'Processing', fr: 'En cours' }, cls: 'bg-blue-100 text-blue-800 border-blue-200' },
  failed: { label: { es: 'Fallido', en: 'Failed', fr: 'Échoué' }, cls: 'bg-red-100 text-red-800 border-red-200' },
  cancelled: { label: { es: 'Cancelado', en: 'Cancelled', fr: 'Annulé' }, cls: 'bg-slate-100 text-slate-700 border-slate-200' },
  refunded: { label: { es: 'Reembolsado', en: 'Refunded', fr: 'Remboursé' }, cls: 'bg-indigo-100 text-indigo-800 border-indigo-200' },
  partially_refunded: { label: { es: 'Reembolso parcial', en: 'Partially Refunded', fr: 'Partiellement remboursé' }, cls: 'bg-indigo-100 text-indigo-800 border-indigo-200' },
  unpaid: { label: { es: 'Sin pagar', en: 'Unpaid', fr: 'Non payé' }, cls: 'bg-slate-100 text-slate-600 border-slate-200' },
};

// PAGE 2: /payment-processing
export const PaymentProcessingPage: React.FC<StatusPageProps> = ({ language, onNavigate }) => {
  const { ref, sessionId, paymentIntent } = getQueryParams();
  const { data, loading, error } = useVerifiedPayment(ref, sessionId, paymentIntent, true);

  useEffect(() => {
    if (!data) return;
    const qs = new URLSearchParams({ ref });
    if (sessionId) qs.set('session_id', sessionId);
    if (paymentIntent) qs.set('payment_intent', paymentIntent);
    if (data.paymentStatus === 'paid') {
      onNavigate(`/payment-success?${qs.toString()}`);
    } else if (data.paymentStatus === 'failed') {
      onNavigate(`/payment-failed?${qs.toString()}`);
    } else if (data.paymentStatus === 'cancelled') {
      onNavigate(`/payment-cancelled?${qs.toString()}`);
    } else if (data.paymentStatus === 'pending' && !loading) {
      onNavigate(`/payment-pending?${qs.toString()}`);
    }
  }, [data, loading, ref, sessionId, paymentIntent, onNavigate]);

  return (
    <StatusShell>
      <div className="text-center space-y-4 py-6">
        <Loader2 className="w-14 h-14 text-[#FF5C00] animate-spin mx-auto" />
        <h1 className="text-2xl font-extrabold text-[#0D0D0F]">
          {language === 'en'
            ? 'Processing Payment...'
            : language === 'fr'
              ? 'Traitement du paiement...'
              : 'Procesando el pago...'}
        </h1>
        <p className="text-sm text-slate-600 max-w-md mx-auto">
          {language === 'en'
            ? 'Please do not refresh or close this page while we verify your payment securely with Stripe.'
            : language === 'fr'
              ? 'Veuillez ne pas actualiser ni fermer cette page pendant la vérification auprès de Stripe.'
              : 'Por favor, no actualices ni cierres esta página mientras verificamos tu pago de forma segura con Stripe.'}
        </p>
        {ref && <p className="text-xs font-semibold text-slate-500">{ref}</p>}
        {error && <p className="text-xs text-red-600">{error}</p>}
      </div>
    </StatusShell>
  );
};

// PAGE 3: /payment-success
export const PaymentSuccessPage: React.FC<StatusPageProps> = ({ language, onNavigate }) => {
  const { ref, sessionId, paymentIntent } = getQueryParams();
  const { data, loading, error } = useVerifiedPayment(ref, sessionId, paymentIntent, false);

  if (loading) {
    return (
      <StatusShell>
        <div className="text-center py-8 space-y-3">
          <Loader2 className="w-10 h-10 text-[#FF5C00] animate-spin mx-auto" />
          <p className="text-sm text-slate-600">
            {language === 'en'
              ? 'Verifying payment status with server...'
              : language === 'fr'
                ? 'Vérification du paiement...'
                : 'Verificando el estado del pago...'}
          </p>
        </div>
      </StatusShell>
    );
  }

  const isTrulyPaid =
    data?.paymentStatus === 'paid' ||
    data?.paymentStatus === 'partially_refunded' ||
    data?.paymentStatus === 'refunded';

  // Authoritative guard: NEVER show success unless verified by backend
  if (error || !data?.booking || !isTrulyPaid) {
    return (
      <StatusShell>
        <div className="text-center space-y-4">
          <Clock className="w-12 h-12 text-amber-500 mx-auto" />
          <h1 className="text-xl font-bold text-[#0D0D0F]">
            {language === 'en'
              ? 'Payment verification pending'
              : language === 'fr'
                ? 'Vérification du paiement en cours'
                : 'Verificación de pago pendiente'}
          </h1>
          <p className="text-sm text-slate-600">
            {error ||
              (language === 'en'
                ? 'We have not received final confirmation from Stripe yet. Please check the pending status page or retry payment.'
                : language === 'fr'
                  ? 'Nous n’avons pas encore reçu la confirmation finale de Stripe.'
                  : 'Aún no hemos recibido la confirmación final de Stripe. Puedes revisar el estado pendiente.')}
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            {ref && (
              <button
                type="button"
                onClick={() => onNavigate(`/payment-pending?ref=${encodeURIComponent(ref)}`)}
                className="px-5 py-2.5 rounded-xl bg-amber-500 text-white text-sm font-semibold cursor-pointer"
              >
                {language === 'en' ? 'Check Status' : language === 'fr' ? 'Vérifier' : 'Ver estado'}
              </button>
            )}
            <button
              type="button"
              onClick={() => onNavigate('/')}
              className="px-5 py-2.5 rounded-xl bg-slate-100 text-slate-800 text-sm font-semibold cursor-pointer"
            >
              {language === 'en' ? 'Back to Homepage' : language === 'fr' ? 'Accueil' : 'Inicio'}
            </button>
          </div>
        </div>
      </StatusShell>
    );
  }

  const { booking, payment } = data;
  const waUrl = buildWhatsAppUrl({ reference: booking.reference, language });
  const pdfUrl = `/api/bookings/${encodeURIComponent(booking.reference)}/confirmation-pdf?lang=${language}`;

  return (
    <StatusShell>
      <div className="text-center space-y-3">
        <div className="w-16 h-16 rounded-full bg-emerald-100 flex items-center justify-center mx-auto animate-bounce">
          <CheckCircle2 className="w-10 h-10 text-emerald-600" />
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0D0D0F]">
          {language === 'en'
            ? 'Payment Successful!'
            : language === 'fr'
              ? 'Paiement réussi !'
              : '¡Pago realizado con éxito!'}
        </h1>
        <p className="text-sm text-emerald-700 font-semibold">
          {language === 'en'
            ? 'Your payment has been received successfully.'
            : language === 'fr'
              ? 'Votre paiement a été reçu avec succès.'
              : 'Tu pago se ha recibido correctamente.'}
        </p>
        <p className="text-xs sm:text-sm text-slate-600 max-w-lg mx-auto leading-relaxed">
          {language === 'en'
            ? 'Thank you for booking with AUTOCARES REHENE. Your payment has been successfully received. Your booking confirmation details have been sent to your email address.'
            : language === 'fr'
              ? 'Merci d’avoir réservé avec AUTOCARES REHENE. Votre paiement a été reçu avec succès. Votre confirmation a été envoyée à votre adresse email.'
              : 'Gracias por reservar con AUTOCARES REHENE. Tu pago se ha recibido correctamente. Los detalles de confirmación se han enviado a tu correo electrónico.'}
        </p>
      </div>

      <div className="bg-slate-50 rounded-2xl border border-slate-200 p-5 grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm tabular-nums">
        <div>
          <p className="text-xs text-slate-500">{language === 'es' ? 'Referencia' : 'Confirmation Ref'}</p>
          <p className="font-bold text-[#0D0D0F]">{booking.reference}</p>
        </div>
        <div>
          <p className="text-xs text-slate-500">{language === 'es' ? 'ID Transacción' : 'Transaction ID'}</p>
          <p className="font-semibold text-slate-800 truncate">{payment?.transactionId || payment?.stripePaymentIntentId || '—'}</p>
        </div>
        <div>
          <p className="text-xs text-slate-500">{language === 'es' ? 'Importe pagado' : 'Amount paid'}</p>
          <p className="font-extrabold text-emerald-700 text-lg">{formatEur(payment?.amount ?? booking.totalAmount)}</p>
        </div>
        <div>
          <p className="text-xs text-slate-500">{language === 'es' ? 'Fecha de pago' : 'Payment date'}</p>
          <p className="font-semibold text-slate-800">{(payment?.completedAt || payment?.createdAt || '').slice(0, 10)}</p>
        </div>
        <div>
          <p className="text-xs text-slate-500">{language === 'es' ? 'Cliente' : 'Customer'}</p>
          <p className="font-semibold text-slate-800">{booking.customer.fullName}</p>
          <p className="text-xs text-slate-500">{booking.customer.email}</p>
        </div>
        <div>
          <p className="text-xs text-slate-500">{language === 'es' ? 'Autocar' : 'Selected bus'}</p>
          <p className="font-semibold text-slate-800">{booking.vehicleName}</p>
          <p className="text-xs text-slate-500">
            {payment?.cardBrand ? `${payment.cardBrand.toUpperCase()} •••• ${payment.cardLast4}` : payment?.paymentMethodType || 'Stripe'}
          </p>
        </div>
        <div className="sm:col-span-2 pt-2 border-t border-slate-200">
          <p className="text-xs text-slate-500">{language === 'es' ? 'Itinerario' : 'Journey'}</p>
          <p className="font-semibold text-slate-800">
            {booking.departureLocation} {booking.destination ? `→ ${booking.destination}` : ''} ({booking.outboundDate})
          </p>
        </div>
      </div>

      <div className="flex flex-wrap justify-center gap-3">
        <a
          href={pdfUrl}
          className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-gradient-to-r from-[#FF6B00] to-[#E04A00] text-white text-sm font-bold"
        >
          <Download className="w-4 h-4" />
          <span>
            {language === 'en'
              ? 'Download Booking Confirmation PDF'
              : language === 'fr'
                ? 'Télécharger le PDF de confirmation'
                : 'Descargar confirmación PDF'}
          </span>
        </a>
        <button
          type="button"
          onClick={() => onNavigate('/')}
          className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-slate-900 text-white text-sm font-semibold cursor-pointer"
        >
          <Home className="w-4 h-4" />
          <span>{language === 'en' ? 'Back to Homepage' : language === 'fr' ? 'Accueil' : 'Volver al inicio'}</span>
        </button>
        <a
          href={waUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#25D366] text-white text-sm font-semibold"
        >
          <MessageCircle className="w-4 h-4" />
          <span>{language === 'en' ? 'Contact Support' : language === 'fr' ? 'Support' : 'Soporte'}</span>
        </a>
      </div>
    </StatusShell>
  );
};

// PAGE 4: /payment-failed
export const PaymentFailedPage: React.FC<StatusPageProps> = ({ language, onNavigate }) => {
  const { ref, sessionId, paymentIntent } = getQueryParams();
  const { data } = useVerifiedPayment(ref, sessionId, paymentIntent, false);
  const waUrl = buildWhatsAppUrl({ reference: ref || undefined, language });

  return (
    <StatusShell>
      <div className="text-center space-y-3">
        <XCircle className="w-16 h-16 text-red-500 mx-auto" />
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0D0D0F]">
          {language === 'en' ? 'Payment Failed' : language === 'fr' ? 'Échec du paiement' : 'Pago no completado'}
        </h1>
        <p className="text-sm text-slate-600 max-w-md mx-auto">
          {language === 'en'
            ? 'Your payment could not be completed. No charge was taken and your booking quotation is safely saved.'
            : language === 'fr'
              ? 'Votre paiement n’a pas pu être effectué. Votre devis reste sauvegardé.'
              : 'No se pudo completar tu pago. No se ha realizado ningún cargo y tu presupuesto sigue guardado.'}
        </p>
        {data?.payment?.failureReason && (
          <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-xl p-3 inline-block">
            {data.payment.failureReason}
          </p>
        )}
      </div>

      {data?.booking && (
        <div className="bg-slate-50 rounded-2xl border border-slate-200 p-4 flex items-center justify-between text-sm">
          <div>
            <p className="text-xs text-slate-500">{data.booking.reference}</p>
            <p className="font-semibold text-slate-800">{data.booking.vehicleName}</p>
          </div>
          <p className="text-lg font-extrabold text-[#0D0D0F] tabular-nums">
            {formatEur(data.booking.totalAmount)}
          </p>
        </div>
      )}

      <div className="flex flex-wrap justify-center gap-3">
        {ref && (
          <button
            type="button"
            onClick={() => onNavigate(`/checkout?ref=${encodeURIComponent(ref)}`)}
            className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-gradient-to-r from-[#FF6B00] to-[#E04A00] text-white text-sm font-bold cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>{language === 'en' ? 'Retry Payment' : language === 'fr' ? 'Réessayer le paiement' : 'Reintentar pago'}</span>
          </button>
        )}
        <a
          href={waUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#25D366] text-white text-sm font-semibold"
        >
          <MessageCircle className="w-4 h-4" />
          <span>{language === 'en' ? 'Contact Support' : language === 'fr' ? 'Support' : 'Soporte'}</span>
        </a>
        <button
          type="button"
          onClick={() => onNavigate('/')}
          className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-slate-100 text-slate-800 text-sm font-semibold cursor-pointer"
        >
          <Home className="w-4 h-4" />
          <span>{language === 'en' ? 'Back to Homepage' : language === 'fr' ? 'Accueil' : 'Inicio'}</span>
        </button>
      </div>
    </StatusShell>
  );
};

// PAGE 5: /payment-cancelled
export const PaymentCancelledPage: React.FC<StatusPageProps> = ({ language, onNavigate }) => {
  const { ref, sessionId } = getQueryParams();
  const [booking, setBooking] = useState<QuotationSnapshot | null>(null);

  useEffect(() => {
    if (!ref) return;
    fetch('/api/payments/cancel', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reference: ref, sessionId: sessionId || null }),
    }).catch(() => {});
    fetch(`/api/payments/booking/${encodeURIComponent(ref)}`, { cache: 'no-store' })
      .then((r) => r.json())
      .then((d) => setBooking(d.booking || null))
      .catch(() => {});
  }, [ref, sessionId]);

  return (
    <StatusShell>
      <div className="text-center space-y-3">
        <AlertCircle className="w-16 h-16 text-amber-500 mx-auto" />
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0D0D0F]">
          {language === 'en' ? 'Payment Cancelled' : language === 'fr' ? 'Paiement annulé' : 'Pago cancelado'}
        </h1>
        <p className="text-sm text-slate-600 max-w-md mx-auto">
          {language === 'en'
            ? 'Payment was not completed. No charges were made and your booking quotation remains saved.'
            : language === 'fr'
              ? 'Le paiement n’a pas été finalisé. Aucun débit n’a été effectué.'
              : 'El pago no se completó. No se realizó ningún cargo y tu presupuesto sigue guardado.'}
        </p>
      </div>

      {booking && (
        <div className="bg-slate-50 rounded-2xl border border-slate-200 p-4 flex items-center justify-between text-sm">
          <div>
            <p className="text-xs text-slate-500">{booking.reference}</p>
            <p className="font-semibold text-slate-800">{booking.vehicleName}</p>
          </div>
          <p className="text-lg font-extrabold text-[#0D0D0F] tabular-nums">
            {formatEur(booking.totalAmount)}
          </p>
        </div>
      )}

      <div className="flex flex-wrap justify-center gap-3">
        {ref && (
          <button
            type="button"
            onClick={() => onNavigate(`/checkout?ref=${encodeURIComponent(ref)}`)}
            className="px-5 py-3 rounded-xl bg-gradient-to-r from-[#FF6B00] to-[#E04A00] text-white text-sm font-bold cursor-pointer"
          >
            {language === 'en' ? 'Continue Payment' : language === 'fr' ? 'Continuer le paiement' : 'Continuar pago'}
          </button>
        )}
        <button
          type="button"
          onClick={() => onNavigate('/')}
          className="px-5 py-3 rounded-xl bg-slate-100 text-slate-800 text-sm font-semibold cursor-pointer"
        >
          {language === 'en' ? 'Return to Homepage' : language === 'fr' ? 'Accueil' : 'Volver al inicio'}
        </button>
      </div>
    </StatusShell>
  );
};

// PAGE 6: /payment-pending
export const PaymentPendingPage: React.FC<StatusPageProps> = ({ language, onNavigate }) => {
  const { ref, sessionId, paymentIntent } = getQueryParams();
  const { data, refresh } = useVerifiedPayment(ref, sessionId, paymentIntent, true);
  const waUrl = buildWhatsAppUrl({ reference: ref || undefined, language });

  useEffect(() => {
    if (data?.paymentStatus === 'paid') {
      onNavigate(`/payment-success?ref=${encodeURIComponent(ref)}`);
    } else if (data?.paymentStatus === 'failed') {
      onNavigate(`/payment-failed?ref=${encodeURIComponent(ref)}`);
    }
  }, [data?.paymentStatus, ref, onNavigate]);

  return (
    <StatusShell>
      <div className="text-center space-y-3">
        <Clock className="w-16 h-16 text-amber-500 mx-auto animate-pulse" />
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0D0D0F]">
          {language === 'en'
            ? 'Payment Pending Confirmation'
            : language === 'fr'
              ? 'Paiement en attente de confirmation'
              : 'Pago pendiente de confirmación'}
        </h1>
        <p className="text-sm text-slate-600 max-w-md mx-auto">
          {language === 'en'
            ? 'We are waiting for final confirmation from your bank or Stripe. This page refreshes automatically every 5 seconds.'
            : language === 'fr'
              ? 'Nous attendons la confirmation finale de votre banque ou de Stripe. Actualisation automatique toutes les 5 secondes.'
              : 'Estamos esperando la confirmación final de tu banco o de Stripe. Esta página se actualiza automáticamente cada 5 segundos.'}
        </p>
      </div>

      <div className="bg-amber-50 rounded-2xl border border-amber-200 p-4 text-sm flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-xs text-amber-700 font-semibold">{ref}</p>
          <p className="text-xs text-amber-800">{data?.payment?.transactionId || data?.payment?.stripePaymentIntentId || 'Awaiting bank confirmation'}</p>
        </div>
        <button
          type="button"
          onClick={refresh}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-600 text-white text-xs font-semibold cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>{language === 'en' ? 'Refresh' : language === 'fr' ? 'Actualiser' : 'Actualizar'}</span>
        </button>
      </div>

      <div className="flex flex-wrap justify-center gap-3">
        <a
          href={waUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#25D366] text-white text-sm font-semibold"
        >
          <MessageCircle className="w-4 h-4" />
          <span>{language === 'en' ? 'Contact Support' : language === 'fr' ? 'Support' : 'Contactar soporte'}</span>
        </a>
        <button
          type="button"
          onClick={() => onNavigate('/')}
          className="px-5 py-3 rounded-xl bg-slate-100 text-slate-800 text-sm font-semibold cursor-pointer"
        >
          {language === 'en' ? 'Back to Homepage' : language === 'fr' ? 'Accueil' : 'Inicio'}
        </button>
      </div>
    </StatusShell>
  );
};

// PAGE 7: /booking-confirmation
export const BookingConfirmationPage: React.FC<StatusPageProps> = ({ language, onNavigate }) => {
  const { ref } = getQueryParams();
  const { data, loading, error } = useVerifiedPayment(ref, '', '', false);

  if (loading) {
    return (
      <StatusShell>
        <div className="text-center py-8">
          <Loader2 className="w-8 h-8 text-[#FF5C00] animate-spin mx-auto" />
        </div>
      </StatusShell>
    );
  }

  if (error || !data?.booking) {
    return (
      <StatusShell>
        <div className="text-center space-y-4">
          <AlertCircle className="w-10 h-10 text-red-500 mx-auto" />
          <p className="text-sm text-slate-700">{error || 'Booking not found.'}</p>
          <button
            type="button"
            onClick={() => onNavigate('/')}
            className="px-5 py-2.5 rounded-xl bg-[#0D0D0F] text-white text-sm font-semibold cursor-pointer"
          >
            Home
          </button>
        </div>
      </StatusShell>
    );
  }

  const { booking, payment, paymentStatus, emailSent } = data;
  const badge = STATUS_BADGE[paymentStatus] || STATUS_BADGE.unpaid;
  const pdfUrl = `/api/bookings/${encodeURIComponent(booking.reference)}/confirmation-pdf?lang=${language}`;

  return (
    <StatusShell>
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4">
        <div>
          <p className="text-xs font-bold text-[#FF5C00] uppercase tracking-wider">AUTOCARES REHENE</p>
          <h1 className="text-2xl font-extrabold text-[#0D0D0F] mt-1">
            {language === 'en'
              ? 'Booking Confirmation'
              : language === 'fr'
                ? 'Confirmation de réservation'
                : 'Confirmación de reserva'}
          </h1>
          <p className="text-sm text-slate-500 mt-0.5 tabular-nums">{booking.reference}</p>
        </div>
        <span className={`px-3 py-1.5 rounded-full border text-xs font-bold ${badge.cls}`}>
          {badge.label[language]}
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
        <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-1">
          <p className="text-xs font-bold text-slate-500 uppercase">{language === 'es' ? 'Cliente' : 'Customer'}</p>
          <p className="font-bold text-slate-900">{booking.customer.fullName}</p>
          <p className="text-xs text-slate-600">{booking.customer.email}</p>
          <p className="text-xs text-slate-600">{booking.customer.phone}</p>
        </div>
        <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-1">
          <p className="text-xs font-bold text-slate-500 uppercase">{language === 'es' ? 'Autocar' : 'Coach'}</p>
          <p className="font-bold text-slate-900">{booking.vehicleName}</p>
          <p className="text-xs text-slate-600">{booking.passengers} pax · {booking.luggageCount} luggage</p>
          <p className="text-xs text-slate-600 inline-flex items-center gap-1">
            <Mail className="w-3.5 h-3.5 text-emerald-600" />
            {emailSent
              ? language === 'es' ? 'Confirmación enviada por correo' : language === 'fr' ? 'Confirmation envoyée par email' : 'Email confirmation sent'
              : language === 'es' ? 'Pendiente de envío' : language === 'fr' ? 'Email en attente' : 'Email pending'}
          </p>
        </div>
        <div className="sm:col-span-2 p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-1">
          <p className="text-xs font-bold text-slate-500 uppercase">{language === 'es' ? 'Itinerario' : 'Journey'}</p>
          <p className="font-semibold text-slate-900">
            {booking.departureLocation} {booking.destination ? `→ ${booking.destination}` : ''}
          </p>
          <p className="text-xs text-slate-600">
            {booking.outboundDate} · {booking.outboundTime}
            {booking.returnDate ? ` → ${booking.returnDate} · ${booking.returnTime || ''}` : ''}
          </p>
        </div>
      </div>

      <div className="rounded-2xl bg-[#0D0D0F] text-white p-5 flex items-center justify-between">
        <div>
          <p className="text-xs text-slate-400">{payment?.transactionId || booking.reference}</p>
          <p className="text-sm font-semibold">{language === 'es' ? 'Total reserva' : 'Total amount'}</p>
        </div>
        <p className="text-2xl font-extrabold text-[#FF7A2E] tabular-nums">{formatEur(booking.totalAmount)}</p>
      </div>

      <div className="flex flex-wrap justify-center gap-3">
        <a
          href={pdfUrl}
          className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-gradient-to-r from-[#FF6B00] to-[#E04A00] text-white text-sm font-bold"
        >
          <Download className="w-4 h-4" />
          <span>{language === 'es' ? 'Descargar recibo / PDF' : language === 'fr' ? 'Télécharger le reçu PDF' : 'Download Receipt PDF'}</span>
        </a>
        {paymentStatus !== 'paid' && paymentStatus !== 'refunded' && paymentStatus !== 'partially_refunded' && (
          <button
            type="button"
            onClick={() => onNavigate(`/checkout?ref=${encodeURIComponent(booking.reference)}`)}
            className="px-5 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold cursor-pointer"
          >
            {language === 'es' ? 'PAGAR AHORA' : language === 'fr' ? 'PAYER MAINTENANT' : 'PAY NOW'}
          </button>
        )}
        <button
          type="button"
          onClick={() => onNavigate('/')}
          className="px-5 py-3 rounded-xl bg-slate-100 text-slate-800 text-sm font-semibold cursor-pointer"
        >
          {language === 'es' ? 'Volver al inicio' : language === 'fr' ? 'Accueil' : 'Back to Homepage'}
        </button>
      </div>
    </StatusShell>
  );
};
