import React, { Suspense, useEffect, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  CreditCard,
  Download,
  Eye,
  FileText,
  Loader2,
  Mail,
  Maximize2,
  MessageCircle,
  X,
} from 'lucide-react';
import { SUPPORTED_LANGUAGES, type TranslationBundle } from '../../i18n/translations';
import type { Language, PaymentStatus, QuotationSnapshot } from '../../types/booking';
import { buildWhatsAppUrl, formatEur } from '../../utils/pricing';

const PdfCanvasViewer = React.lazy(() =>
  import('./PdfCanvasViewer').then((m) => ({ default: m.PdfCanvasViewer }))
);

interface QuotationResultsViewProps {
  reference: string;
  language: Language;
  t: TranslationBundle;
  onBookAnother: () => void;
  onNavigate?: (path: string) => void;
}

export const QuotationResultsView: React.FC<QuotationResultsViewProps> = ({
  reference,
  language,
  t,
  onBookAnother,
  onNavigate,
}) => {
  const [quotation, setQuotation] = useState<QuotationSnapshot | null>(null);
  const [paymentStatus, setPaymentStatus] = useState<PaymentStatus>('unpaid');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [emailStatus, setEmailStatus] = useState<{
    state: 'idle' | 'sending' | 'sent' | 'queued' | 'error';
    message?: string;
  }>({ state: 'idle' });
  const [pdfModalOpen, setPdfModalOpen] = useState(false);
  const [previewMode, setPreviewMode] = useState<'pdf' | 'document'>('pdf');
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [pdfLang, setPdfLang] = useState<Language>(language);

  useEffect(() => {
    setPdfLang(language);
  }, [language]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    fetch(`/api/quotations/${encodeURIComponent(reference)}`)
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || t.quotation.notFound);
        return data;
      })
      .then((data) => {
        if (!active) return;
        setQuotation(data.quotation);
        if (data.paymentStatus) {
          setPaymentStatus(data.paymentStatus as PaymentStatus);
        }
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : t.quotation.notFound);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [reference, t.quotation.notFound]);

  const pdfInlineUrl = `/api/quotations/${encodeURIComponent(reference)}/pdf?lang=${pdfLang}`;
  const pdfDownloadUrl = `/api/quotations/${encodeURIComponent(reference)}/pdf?download=1&lang=${pdfLang}`;

  const handleDownloadPdf = async () => {
    if (!quotation || downloadingPdf) return;
    setDownloadingPdf(true);
    try {
      const res = await fetch(pdfDownloadUrl, { cache: 'no-store' });
      if (!res.ok) throw new Error('Unable to download PDF.');
      const blob = await res.blob();
      const blobUrl = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = `AUTOCARES-REHENE-${quotation.reference}.pdf`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(blobUrl), 10000);
    } catch (err) {
      console.error('PDF download failed:', err);
      window.location.href = pdfDownloadUrl;
    } finally {
      setDownloadingPdf(false);
    }
  };

  const handleSendEmail = async () => {
    if (!quotation) return;
    setEmailStatus({ state: 'sending' });
    try {
      const res = await fetch(`/api/quotations/${encodeURIComponent(reference)}/email`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: quotation.customer.email,
          language: pdfLang,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || t.quotation.emailFailed);

      if (data.status === 'sent') {
        setEmailStatus({
          state: 'sent',
          message: `${t.quotation.emailSent} ${quotation.customer.email} (copy sent to AUTOCARES REHENE)`,
        });
      } else if (data.status === 'queued_no_smtp') {
        setEmailStatus({
          state: 'queued',
          message: t.quotation.emailQueued,
        });
      } else {
        setEmailStatus({
          state: 'error',
          message: data.message || t.quotation.emailFailed,
        });
      }
    } catch (err) {
      setEmailStatus({
        state: 'error',
        message: err instanceof Error ? err.message : t.quotation.emailFailed,
      });
    }
  };

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-16 flex flex-col items-center justify-center gap-3">
        <Loader2 className="w-8 h-8 text-[#FF6B1A] animate-spin" aria-hidden="true" />
        <p className="text-sm text-neutral-300">{t.form.submitting}</p>
      </div>
    );
  }

  if (error || !quotation) {
    return (
      <div className="max-w-xl mx-auto px-4 sm:px-6 py-16">
        <div className="ar-glass rounded-3xl p-8 text-center space-y-4">
          <FileText className="w-12 h-12 text-neutral-400 mx-auto" aria-hidden="true" />
          <h1 className="text-2xl font-bold text-white">{t.quotation.notFound}</h1>
          <p className="text-sm text-neutral-300">{error || t.quotation.notFoundHint}</p>
          <button
            type="button"
            onClick={onBookAnother}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-gradient-to-r from-[#FF7526] to-[#E04A00] rounded-xl cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>{t.quotation.bookAnother}</span>
          </button>
        </div>
      </div>
    );
  }

  const whatsappUrl = buildWhatsAppUrl({
    reference: quotation.reference,
    tripType: quotation.tripType,
    departure: quotation.departureLocation,
    destination: quotation.destination,
    date: quotation.outboundDate,
    passengers: quotation.passengers,
    language: pdfLang,
  });

  const isPaidOrRefunded =
    paymentStatus === 'paid' ||
    paymentStatus === 'partially_refunded' ||
    paymentStatus === 'refunded';

  const handleGoToCheckout = () => {
    const target = `/checkout?ref=${encodeURIComponent(quotation.reference)}`;
    if (onNavigate) {
      onNavigate(target);
    } else {
      window.location.href = target;
    }
  };

  const handleGoToConfirmation = () => {
    const target = `/booking-confirmation?ref=${encodeURIComponent(quotation.reference)}`;
    if (onNavigate) {
      onNavigate(target);
    } else {
      window.location.href = target;
    }
  };

  const payLabels =
    language === 'es'
      ? {
          payNow: 'PAGAR AHORA',
          paidBadge:
            paymentStatus === 'refunded'
              ? 'REEMBOLSADO'
              : paymentStatus === 'partially_refunded'
                ? 'REEMBOLSO PARCIAL'
                : 'PAGADO',
          viewConfirmation: 'Ver confirmación',
          payCardNote: 'Pago seguro con tarjeta, Apple Pay o Google Pay vía Stripe',
          confirmNote: 'Tu pago ha sido recibido y la reserva está confirmada.',
          pendingNote: 'Hay un pago en curso. Haz clic para revisar o completar.',
        }
      : language === 'fr'
        ? {
            payNow: 'PAYER MAINTENANT',
            paidBadge:
              paymentStatus === 'refunded'
                ? 'REMBOURSÉ'
                : paymentStatus === 'partially_refunded'
                  ? 'PARTIELLEMENT REMBOURSÉ'
                  : 'PAYÉ',
            viewConfirmation: 'Voir confirmation',
            payCardNote: 'Paiement sécurisé par carte, Apple Pay ou Google Pay via Stripe',
            confirmNote: 'Votre paiement a été reçu et la réservation est confirmée.',
            pendingNote: 'Un paiement est en cours. Cliquez pour vérifier ou finaliser.',
          }
        : {
            payNow: 'PAY NOW',
            paidBadge:
              paymentStatus === 'refunded'
                ? 'REFUNDED'
                : paymentStatus === 'partially_refunded'
                  ? 'PARTIALLY REFUNDED'
                  : 'PAID',
            viewConfirmation: 'View confirmation',
            payCardNote: 'Secure payment by card, Apple Pay, or Google Pay via Stripe',
            confirmNote: 'Your payment has been received and your booking is confirmed.',
            pendingNote: 'A payment is pending. Click to review or complete.',
          };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Top Confirmation Header & Primary Actions */}
      <div className="ar-glass rounded-3xl p-6 sm:p-7">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-[#FF7A2E]">
              <CheckCircle2 className="w-4 h-4" />
              <span>{t.quotation.badge}</span>
              <span aria-hidden="true">·</span>
              <span className="text-white tabular-nums">{quotation.reference}</span>
              {isPaidOrRefunded && (
                <span className="ml-1 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-400/40">
                  <CheckCircle2 className="w-3 h-3" />
                  {payLabels.paidBadge}
                </span>
              )}
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white">
              {t.quotation.title}
            </h1>
            <p className="text-sm text-neutral-300 max-w-2xl">{t.quotation.subtitle}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {isPaidOrRefunded ? (
              <button
                type="button"
                onClick={handleGoToConfirmation}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-bold text-white bg-emerald-600 hover:bg-emerald-500 rounded-xl shadow-[0_8px_24px_-6px_rgba(16,185,129,0.55)] transition-all cursor-pointer whitespace-nowrap"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>{payLabels.viewConfirmation}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={handleGoToCheckout}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-bold text-white bg-gradient-to-r from-[#16A34A] to-[#15803D] hover:opacity-95 rounded-xl shadow-[0_8px_24px_-6px_rgba(22,163,74,0.55)] transition-all cursor-pointer whitespace-nowrap"
              >
                <CreditCard className="w-4 h-4" />
                <span>{payLabels.payNow}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setPdfModalOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-white/[0.08] hover:bg-white/[0.14] border border-white/[0.12] rounded-xl transition-colors cursor-pointer whitespace-nowrap"
            >
              <Eye className="w-4 h-4 text-[#FF7A2E]" />
              <span>{t.quotation.viewPdf}</span>
            </button>

            <button
              type="button"
              onClick={() => void handleDownloadPdf()}
              disabled={downloadingPdf}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-gradient-to-r from-[#FF7526] to-[#E04A00] hover:opacity-95 disabled:opacity-60 rounded-xl shadow-[0_8px_24px_-6px_rgba(255,92,0,0.55)] transition-all cursor-pointer whitespace-nowrap"
            >
              {downloadingPdf ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Download className="w-4 h-4" />
              )}
              <span>{t.quotation.downloadPdf}</span>
            </button>

            <button
              type="button"
              onClick={handleSendEmail}
              disabled={emailStatus.state === 'sending'}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-white/[0.08] hover:bg-white/[0.14] border border-white/[0.12] disabled:opacity-60 rounded-xl transition-colors cursor-pointer whitespace-nowrap"
            >
              {emailStatus.state === 'sending' ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Mail className="w-4 h-4 text-[#FF7A2E]" />
              )}
              <span>
                {emailStatus.state === 'sending'
                  ? t.quotation.sendingEmail
                  : t.quotation.emailQuotation}
              </span>
            </button>

            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#25D366] hover:bg-[#1FB858] rounded-xl transition-colors whitespace-nowrap"
            >
              <MessageCircle className="w-4 h-4 fill-current" />
              <span>{t.quotation.whatsappBtn}</span>
            </a>
          </div>
        </div>

        {emailStatus.state !== 'idle' && emailStatus.message && (
          <div
            role="status"
            className={`mt-4 px-4 py-3 rounded-xl text-xs font-medium ${
              emailStatus.state === 'sent'
                ? 'bg-emerald-500/15 text-emerald-200 border border-emerald-500/30'
                : emailStatus.state === 'queued'
                  ? 'bg-amber-500/15 text-amber-200 border border-amber-500/30'
                  : 'bg-red-500/15 text-red-300 border border-red-500/30'
            }`}
          >
            {emailStatus.message}
          </div>
        )}
      </div>

      {/* Main Content Split: Detailed Commercial Breakdown + Embedded Quotation Preview */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Itemized Commercial Breakdown */}
        <section className="lg:col-span-5 ar-glass rounded-3xl p-6 space-y-6">
          <div className="flex items-center justify-between pb-4 border-b border-white/[0.08]">
            <h2 className="text-lg font-bold text-white">{t.quotation.summaryTitle}</h2>
            <span className="text-xs font-mono text-neutral-400">
              {t.quotation.issuedOn}: {quotation.quotationDate}
            </span>
          </div>

          <dl className="space-y-3.5 text-sm">
            <div>
              <dt className="text-xs text-neutral-400">{t.quotation.routeLabel}</dt>
              <dd className="font-semibold text-white mt-0.5">
                {quotation.departureLocation}
                {quotation.destination &&
                  quotation.destination.trim() &&
                  ` → ${quotation.destination}`}
              </dd>
              {quotation.intermediateStops.length > 0 && (
                <dd className="text-xs text-neutral-400 mt-0.5">
                  Stops: {quotation.intermediateStops.join(' · ')}
                </dd>
              )}
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <dt className="text-xs text-neutral-400">{t.quotation.scheduleLabel}</dt>
                <dd className="font-mono text-xs sm:text-sm text-white mt-0.5 tabular-nums">
                  {quotation.outboundDate} · {quotation.outboundTime}
                </dd>
                {quotation.returnDate && (
                  <dd className="font-mono text-xs text-neutral-400 mt-0.5 tabular-nums">
                    ↩ {quotation.returnDate} {quotation.returnTime || ''}
                  </dd>
                )}
              </div>
              <div>
                <dt className="text-xs text-neutral-400">{t.quotation.vehicleLabel}</dt>
                <dd className="font-semibold text-white mt-0.5">{quotation.vehicleName}</dd>
                <dd className="text-xs text-neutral-400">
                  {quotation.vehicleCategory} · {quotation.vehicleSeats} {t.form.seats} · {quotation.passengers} pax
                </dd>
              </div>
            </div>
          </dl>

          {/* Price Lines */}
          <div className="pt-4 border-t border-white/[0.08] space-y-3 text-sm tabular-nums">
            {quotation.tripType === 'valencia_tour' ? (
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="font-medium text-white">{t.quotation.tourPackageLine}</p>
                  <p className="text-xs text-neutral-400">
                    {quotation.tourPackage === 'full_day'
                      ? t.form.fullDayTitle
                      : t.form.halfDayTitle}{' '}
                    · {quotation.tourDurationHours} {t.form.hoursLabel}
                  </p>
                </div>
                <span className="font-mono font-semibold text-white">
                  {formatEur(quotation.fixedTourPrice ?? quotation.totalAmount)}
                </span>
              </div>
            ) : (
              <>
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="font-medium text-white">{t.quotation.baseTransport}</p>
                    <p className="text-xs text-neutral-400 font-mono">
                      {quotation.pricingMode === 'per_hour' && quotation.hourlyRate > 0
                        ? `${Number(quotation.durationHours || 0).toFixed(1)} h × ${formatEur(quotation.hourlyRate)}/h`
                        : quotation.pricingMode === 'mixed' && (quotation.hourlyRate > 0 || quotation.mixedKmRate > 0)
                          ? `${Number(quotation.durationHours || 0).toFixed(1)} h × ${formatEur(quotation.hourlyRate)}/h + ${quotation.totalDistanceKm.toFixed(1)} km × €${Number(quotation.mixedKmRate).toFixed(4)}/km`
                          : `${quotation.totalDistanceKm.toFixed(1)} km × ${formatEur(quotation.ratePerKm)}/km`}
                    </p>
                  </div>
                  <span className="font-mono font-semibold text-white">
                    {formatEur(quotation.basePrice)}
                  </span>
                </div>

                {quotation.tripType === 'return' &&
                  (quotation.downtimeCharge > 0 || quotation.idleDays > 0) && (
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <p className="font-medium text-white">{t.quotation.downtimeLine}</p>
                        {quotation.idleDays > 0 && (
                          <p className="text-xs text-neutral-400">
                            {quotation.idleDays} {t.quotation.idleDaysUnit}
                          </p>
                        )}
                      </div>
                      <span className="font-mono font-semibold text-white">
                        {formatEur(quotation.downtimeCharge)}
                      </span>
                    </div>
                  )}
              </>
            )}

            {Number(quotation.deadheadKm || 0) > 0 && Number(quotation.deadheadCharge || 0) > 0 && (
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="font-medium text-white">
                    {language === 'es'
                      ? 'Desplazamiento desde parking'
                      : language === 'fr'
                        ? 'Mise en place depuis le parking'
                        : 'Positioning from depot / parking'}
                  </p>
                  <p className="text-xs text-neutral-400">
                    {quotation.depotAddress ? `${quotation.depotAddress} · ` : ''}
                    {Number(quotation.deadheadKm).toFixed(1)} km
                  </p>
                </div>
                <span className="font-semibold text-white">
                  {formatEur(quotation.deadheadCharge)}
                </span>
              </div>
            )}

            {quotation.wheelchairCount > 0 && quotation.wheelchairSurcharge > 0 && (
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="font-medium text-white">
                    {language === 'es'
                      ? `Acceso silla de ruedas (+${quotation.wheelchairSurchargePercent ?? 30}% fijo)`
                      : language === 'fr'
                        ? `Supplément fauteuil roulant (+${quotation.wheelchairSurchargePercent ?? 30}% forfait)`
                        : `Wheelchair Access (+${quotation.wheelchairSurchargePercent ?? 30}% flat)`}
                  </p>
                  <p className="text-xs text-neutral-400">
                    {language === 'es'
                      ? `${quotation.wheelchairCount} usuario(s) · aplicado una sola vez`
                      : language === 'fr'
                        ? `${quotation.wheelchairCount} pers. · appliqué une seule fois`
                        : `${quotation.wheelchairCount} user(s) · applied once per booking`}
                  </p>
                </div>
                <span className="font-semibold text-white">
                  {formatEur(quotation.wheelchairSurcharge)}
                </span>
              </div>
            )}

            {quotation.extraSuitcaseCount > 0 && quotation.extraSuitcaseCharge > 0 && (
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="font-medium text-white">
                    {language === 'es'
                      ? 'Maletas adicionales'
                      : language === 'fr'
                        ? 'Valises supplémentaires'
                        : 'Extra Suitcases'}
                  </p>
                  <p className="text-xs text-neutral-400">
                    {quotation.extraSuitcaseCount} × {formatEur(quotation.extraSuitcaseFee ?? 5)}
                  </p>
                </div>
                <span className="font-semibold text-white">
                  {formatEur(quotation.extraSuitcaseCharge)}
                </span>
              </div>
            )}

            {Number(quotation.tollsAndParking || 0) > 0 && (
              <div className="flex items-start justify-between gap-4">
                <p className="font-medium text-white">
                  {language === 'es'
                    ? 'Peajes y aparcamiento'
                    : language === 'fr'
                      ? 'Péages et stationnement'
                      : 'Tolls & Parking'}
                </p>
                <span className="font-semibold text-white">
                  {formatEur(quotation.tollsAndParking)}
                </span>
              </div>
            )}

            {Number(quotation.vatPercent || 0) > 0 && (
              <>
                <div className="flex items-start justify-between gap-4 pt-2 border-t border-white/[0.06] text-xs text-neutral-300">
                  <span>
                    {language === 'es'
                      ? 'Subtotal (sin IVA)'
                      : language === 'fr'
                        ? 'Sous-total (HT)'
                        : 'Subtotal (excl. VAT)'}
                  </span>
                  <span>{formatEur(quotation.subtotalExVat)}</span>
                </div>
                <div className="flex items-start justify-between gap-4 text-xs text-neutral-300">
                  <span>
                    {language === 'es'
                      ? `IVA (${quotation.vatPercent}%)`
                      : language === 'fr'
                        ? `TVA (${quotation.vatPercent}%)`
                        : `VAT / IVA (${quotation.vatPercent}%)`}
                  </span>
                  <span>{formatEur(quotation.vatAmount)}</span>
                </div>
              </>
            )}

            <div className="pt-4 mt-2 border-t border-white/[0.12] flex items-center justify-between">
              <span className="text-base font-bold text-white">{t.quotation.totalAmount}</span>
              <span className="text-2xl font-extrabold text-[#FF7A2E] tabular-nums">
                {formatEur(quotation.totalAmount)}
              </span>
            </div>
          </div>

          {/* Primary Payment Action Card */}
          <div
            className={`rounded-2xl p-4 border space-y-3 ${
              isPaidOrRefunded
                ? 'bg-emerald-500/10 border-emerald-500/30'
                : 'bg-white/[0.04] border-white/[0.12]'
            }`}
          >
            {isPaidOrRefunded ? (
              <>
                <div className="flex items-center gap-2 text-emerald-300 text-sm font-bold">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{payLabels.paidBadge}</span>
                </div>
                <p className="text-xs text-neutral-300 leading-relaxed">{payLabels.confirmNote}</p>
                <button
                  type="button"
                  onClick={handleGoToConfirmation}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-bold text-white bg-emerald-600 hover:bg-emerald-500 rounded-xl transition-colors cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{payLabels.viewConfirmation}</span>
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={handleGoToCheckout}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 text-sm font-bold text-white bg-gradient-to-r from-[#16A34A] to-[#15803D] hover:opacity-95 rounded-xl shadow-[0_8px_24px_-6px_rgba(22,163,74,0.55)] transition-all cursor-pointer"
                >
                  <CreditCard className="w-4 h-4" />
                  <span>
                    {payLabels.payNow} · {formatEur(quotation.totalAmount)}
                  </span>
                </button>
                <p className="text-[11px] text-neutral-400 text-center leading-relaxed">
                  {paymentStatus === 'pending' || paymentStatus === 'processing'
                    ? payLabels.pendingNote
                    : payLabels.payCardNote}
                </p>
              </>
            )}
          </div>

          <div className="pt-2">
            <button
              type="button"
              onClick={onBookAnother}
              className="inline-flex items-center gap-2 text-sm font-semibold text-neutral-300 hover:text-white transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>{t.quotation.bookAnother}</span>
            </button>
          </div>
        </section>

        {/* Right: Official Quotation Document Preview + Real Poppins PDF Canvas */}
        <section className="lg:col-span-7 ar-glass rounded-3xl overflow-hidden flex flex-col">
          <div className="px-5 py-3.5 border-b border-white/[0.08] flex flex-wrap items-center justify-between gap-3 bg-[#150F0C]/90">
            <div className="flex items-center gap-2 text-sm font-semibold text-white">
              <FileText className="w-4 h-4 text-[#FF6B1A]" />
              <span>{t.quotation.pdfPreviewTitle}</span>
            </div>
            <div className="flex items-center gap-3">
              <div className="inline-flex items-center bg-white/[0.08] p-0.5 rounded-lg text-xs">
                <button
                  type="button"
                  onClick={() => setPreviewMode('pdf')}
                  className={`px-2.5 py-1 rounded-md font-semibold transition-colors cursor-pointer ${
                    previewMode === 'pdf'
                      ? 'bg-[#FF5C00] text-white shadow-xs'
                      : 'text-neutral-300 hover:text-white'
                  }`}
                >
                  PDF
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewMode('document')}
                  className={`px-2.5 py-1 rounded-md font-semibold transition-colors cursor-pointer ${
                    previewMode === 'document'
                      ? 'bg-[#FF5C00] text-white shadow-xs'
                      : 'text-neutral-300 hover:text-white'
                  }`}
                >
                  Summary
                </button>
              </div>
               <div className="inline-flex items-center gap-1 bg-white/[0.08] p-0.5 rounded-lg text-xs">
                {SUPPORTED_LANGUAGES.map((langItem) => (
                  <button
                    key={langItem.code}
                    type="button"
                    onClick={() => setPdfLang(langItem.code)}
                    className={`px-2 py-1 rounded font-semibold transition-colors cursor-pointer ${
                      pdfLang === langItem.code
                        ? 'bg-[#FF5C00] text-white shadow-xs'
                        : 'text-neutral-300 hover:text-white'
                    }`}
                  >
                    {langItem.label}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => setPdfModalOpen(true)}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#FF7A2E] hover:text-[#FF9457] whitespace-nowrap cursor-pointer"
              >
                <span>{t.quotation.openInNewTab}</span>
                <Maximize2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {previewMode === 'pdf' ? (
            <Suspense
              fallback={
                <div className="w-full h-[680px] flex flex-col items-center justify-center gap-3 bg-[#16100D]">
                  <Loader2 className="w-7 h-7 text-[#FF6B1A] animate-spin" aria-hidden="true" />
                  <p className="text-xs text-neutral-400">Loading PDF preview...</p>
                </div>
              }
            >
              <PdfCanvasViewer url={pdfInlineUrl} className="w-full h-[680px]" />
            </Suspense>
          ) : (
            <div className="p-5 sm:p-8 bg-[#16100D]">
              {/* Crisp A4-styled Official Proposal Sheet */}
              <div className="bg-white rounded-xl border border-neutral-200/90 shadow-sm overflow-hidden">
                <div className="h-1.5 bg-gradient-to-r from-[#0D0D0F] via-[#FF5C00] to-[#E04A00]" />
                <div className="p-6 sm:p-8 space-y-6 text-sm">
                  {/* Letterhead */}
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-5 border-b border-neutral-200">
                    <div>
                      <img
                        src="/assets/aistudio/autocares_rehene_png_1483a4bb.png"
                        alt="AUTOCARES REHENE"
                        width={132}
                        height={30}
                        loading="lazy"
                        decoding="async"
                        className="h-7 w-auto object-contain"
                      />
                      <p className="text-[11px] text-neutral-500 mt-1.5">
                        Private Bus &amp; Coach Charter · Valencia &amp; Europe
                      </p>
                    </div>
                    <div className="sm:text-right space-y-0.5">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-[#FF5C00]">
                        {t.quotation.badge}
                      </p>
                      <p className="font-mono text-base font-bold text-[#0D0D0F]">
                        {quotation.reference}
                      </p>
                      <p className="text-xs font-mono text-neutral-500">
                        {t.quotation.issuedOn}: {quotation.quotationDate}
                      </p>
                    </div>
                  </div>

                  {/* Client & Trip Metadata */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-[#FAFAFB] rounded-xl p-4 border border-neutral-100">
                    <div className="space-y-1">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400">
                        Client
                      </p>
                      <p className="font-semibold text-[#0D0D0F]">{quotation.customer.fullName}</p>
                      {quotation.customer.companyName && (
                        <p className="text-xs text-neutral-600">{quotation.customer.companyName}</p>
                      )}
                      <p className="text-xs text-neutral-500">
                        {quotation.customer.email} · {quotation.customer.phone}
                      </p>
                    </div>
                    <div className="space-y-1">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400">
                        {t.quotation.vehicleLabel}
                      </p>
                      <p className="font-semibold text-[#0D0D0F]">{quotation.vehicleName}</p>
                      <p className="text-xs text-neutral-600">
                        {quotation.vehicleCategory} · {quotation.vehicleSeats} {t.form.seats}
                      </p>
                      <p className="text-xs text-neutral-500">
                        {quotation.passengers}{' '}
                        {language === 'es' ? 'pasajeros' : language === 'fr' ? 'passagers' : 'passengers'}
                      </p>
                    </div>
                  </div>

                  {/* Itinerary Block */}
                  <div className="space-y-2">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400">
                      {t.quotation.routeLabel} &amp; {t.quotation.scheduleLabel}
                    </p>
                    <p className="font-semibold text-[#0D0D0F]">
                      {quotation.departureLocation}
                      {quotation.destination &&
                        quotation.destination.trim() &&
                        ` → ${quotation.destination}`}
                    </p>
                    {quotation.intermediateStops.length > 0 && (
                      <p className="text-xs text-neutral-500">
                        Intermediate stops: {quotation.intermediateStops.join(' · ')}
                      </p>
                    )}
                    <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-xs font-mono text-neutral-600">
                      <span>
                        Outbound: {quotation.outboundDate} · {quotation.outboundTime}
                      </span>
                      {quotation.returnDate && (
                        <span>
                          Return: {quotation.returnDate} · {quotation.returnTime || ''}
                        </span>
                      )}
                      {quotation.totalDistanceKm > 0 && (
                        <span>Distance: {quotation.totalDistanceKm.toFixed(1)} km</span>
                      )}
                    </div>
                  </div>

                  {/* Itemized Financial Table */}
                  <div className="border border-neutral-200 rounded-xl overflow-hidden">
                    <table className="w-full text-xs sm:text-sm tabular-nums">
                      <thead>
                        <tr className="bg-[#0D0D0F] text-white text-left">
                          <th className="py-2.5 px-4 font-semibold">Description</th>
                          <th className="py-2.5 px-4 text-right font-semibold">Amount (EUR)</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-neutral-100">
                        {quotation.tripType === 'valencia_tour' ? (
                          <tr>
                            <td className="py-3 px-4">
                              <p className="font-medium text-[#0D0D0F]">
                                {t.quotation.tourPackageLine}
                              </p>
                              <p className="text-xs text-neutral-500">
                                {quotation.tourPackage === 'full_day'
                                  ? t.form.fullDayTitle
                                  : t.form.halfDayTitle}{' '}
                                · {quotation.tourDurationHours} {t.form.hoursLabel}
                              </p>
                            </td>
                            <td className="py-3 px-4 text-right font-mono font-semibold text-[#0D0D0F]">
                              {formatEur(quotation.fixedTourPrice ?? quotation.totalAmount)}
                            </td>
                          </tr>
                        ) : (
                          <>
                            <tr>
                              <td className="py-3 px-4">
                                <p className="font-medium text-[#0D0D0F]">
                                  {t.quotation.baseTransport}
                                </p>
                                <p className="text-xs text-neutral-500 font-mono">
                                  {quotation.totalDistanceKm.toFixed(1)} km ×{' '}
                                  {formatEur(quotation.ratePerKm)}/km
                                </p>
                              </td>
                              <td className="py-3 px-4 text-right font-mono font-semibold text-[#0D0D0F]">
                                {formatEur(quotation.basePrice)}
                              </td>
                            </tr>
                            {quotation.tripType === 'return' &&
                              (quotation.downtimeCharge > 0 || quotation.idleDays > 0) && (
                                <tr>
                                  <td className="py-3 px-4">
                                    <p className="font-medium text-[#0D0D0F]">
                                      {t.quotation.downtimeLine}
                                    </p>
                                    {quotation.idleDays > 0 && (
                                      <p className="text-xs text-neutral-500">
                                        {quotation.idleDays} {t.quotation.idleDaysUnit}
                                      </p>
                                    )}
                                  </td>
                                  <td className="py-3 px-4 text-right font-mono font-semibold text-[#0D0D0F]">
                                    {formatEur(quotation.downtimeCharge)}
                                  </td>
                                </tr>
                              )}
                          </>
                        )}
                      </tbody>
                      <tfoot>
                        <tr className="bg-[#FFF7F2] border-t border-orange-200">
                          <td className="py-3 px-4 font-bold text-[#0D0D0F]">
                            {t.quotation.totalAmount}
                          </td>
                          <td className="py-3 px-4 text-right font-mono text-base font-extrabold text-[#FF5C00]">
                            {formatEur(quotation.totalAmount)}
                          </td>
                        </tr>
                      </tfoot>
                    </table>
                  </div>

                  {/* Footer Contact Strip */}
                  <div className="pt-3 border-t border-neutral-100 flex flex-wrap items-center justify-between gap-2 text-[11px] text-neutral-500">
                    <span>AUTOCARES REHENE · Professional European Coach Charter</span>
                    <span className="font-mono">
                      WhatsApp +34 692 38 01 85 · Tel +34 692 38 01 85 · info@autocaresrehene.com
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}
        </section>
      </div>

      {/* Inline Full-Screen PDF Modal Viewer (opens without downloading) */}
      {pdfModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-6"
          onClick={() => setPdfModalOpen(false)}
        >
          <div
            className="bg-[#140E0B] border border-white/[0.12] rounded-3xl w-full max-w-5xl h-[90vh] flex flex-col overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-3.5 border-b border-white/[0.08] flex items-center justify-between gap-4 bg-[#18110D]">
              <span className="text-sm font-bold text-white font-mono truncate">
                AUTOCARES-REHENE-{quotation.reference}.pdf
              </span>
              <div className="flex items-center gap-3 shrink-0">
                <div className="flex items-center gap-1 bg-black/40 p-1 rounded-xl border border-white/10">
                  {(['en', 'fr', 'es'] as Language[]).map((lCode) => (
                    <button
                      key={lCode}
                      type="button"
                      onClick={() => setPdfLang(lCode)}
                      className={`px-2.5 py-1 text-xs font-semibold rounded-lg transition-all uppercase cursor-pointer ${
                        pdfLang === lCode
                          ? 'bg-[#FF5C00] text-white shadow'
                          : 'text-neutral-400 hover:text-white'
                      }`}
                    >
                      {lCode}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => void handleDownloadPdf()}
                  disabled={downloadingPdf}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-gradient-to-r from-[#FF7526] to-[#E04A00] hover:opacity-95 rounded-lg cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  {t.quotation.downloadPdf}
                </button>
                <button
                  type="button"
                  aria-label="Close PDF viewer"
                  onClick={() => setPdfModalOpen(false)}
                  className="p-1.5 rounded-lg text-neutral-300 hover:text-white hover:bg-white/[0.08] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <Suspense
              fallback={
                <div className="w-full flex-1 flex items-center justify-center bg-[#16100D]">
                  <Loader2 className="w-7 h-7 text-[#FF6B1A] animate-spin" aria-hidden="true" />
                </div>
              }
            >
              <PdfCanvasViewer url={pdfInlineUrl} className="w-full flex-1 min-h-0" />
            </Suspense>
          </div>
        </div>
      )}
    </div>
  );
};
