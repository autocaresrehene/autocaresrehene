import React, { useState } from 'react';
import { Lock, Mail, MessageCircle, Phone, X } from 'lucide-react';
import { SUPPORTED_LANGUAGES, type TranslationBundle } from '../../i18n/translations';
import type { Language } from '../../types/booking';
import { buildWhatsAppUrl } from '../../utils/pricing';

interface MinimalFooterProps {
  language: Language;
  onLanguageChange: (lang: Language) => void;
  t: TranslationBundle;
  onOpenOwnerDashboard: () => void;
  onNavigateSection: (sectionId: string) => void;
  showFloatingWhatsApp?: boolean;
}

export const MinimalFooter: React.FC<MinimalFooterProps> = ({
  language,
  onLanguageChange,
  t,
  onOpenOwnerDashboard,
  onNavigateSection,
  showFloatingWhatsApp = true,
}) => {
  const [legalModal, setLegalModal] = useState<'privacy' | 'terms' | null>(null);

  const quickLinks =
    language === 'es'
      ? [
          { id: 'services', label: 'Servicios' },
          { id: 'fleet', label: 'Flota' },
          { id: 'occasions', label: 'Ocasiones' },
          { id: 'process', label: 'Reserva' },
          { id: 'faq', label: 'FAQ' },
        ]
      : language === 'fr'
        ? [
            { id: 'services', label: 'Services' },
            { id: 'fleet', label: 'Flotte' },
            { id: 'occasions', label: 'Occasions' },
            { id: 'process', label: 'Processus' },
            { id: 'faq', label: 'FAQ' },
          ]
        : [
            { id: 'services', label: 'Bus Hire Valencia' },
            { id: 'fleet', label: 'Coach Fleet' },
            { id: 'occasions', label: 'Occasions' },
            { id: 'process', label: 'Booking Process' },
            { id: 'faq', label: 'FAQ' },
          ];

  return (
    <>
      <footer className="mt-16 pb-24 md:pb-10 bg-[#0D0907]/85 backdrop-blur-xl border-t border-white/[0.08]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-8 pb-8 border-b border-white/[0.07]">
            <div className="space-y-3">
              <div className="inline-flex bg-white/95 px-2.5 py-1.5 rounded-xl">
                <img
                  src="/assets/aistudio/autocares_rehene_png_1483a4bb.png"
                  alt="AUTOCARES REHENE — Valencia Bus & Coach Rental"
                  width={120}
                  height={27}
                  loading="lazy"
                  decoding="async"
                  className="h-6 w-auto object-contain"
                />
              </div>
              <p className="text-xs text-neutral-400 max-w-sm">
                {t.brandTagline} · Valencia, Spain &amp; European Charter Services
              </p>
              <nav aria-label="Footer quick links" className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-neutral-400">
                {quickLinks.map((link) => (
                  <a
                    key={link.id}
                    href={`#${link.id}`}
                    onClick={(e) => {
                      e.preventDefault();
                      onNavigateSection(link.id);
                    }}
                    className="hover:text-white transition-colors whitespace-nowrap"
                  >
                    {link.label}
                  </a>
                ))}
              </nav>
            </div>

            <div className="flex flex-wrap items-center gap-x-6 gap-y-3 text-sm text-neutral-300">
              <a
                href="tel:+34692380185"
                className="inline-flex items-center gap-1.5 hover:text-white transition-colors whitespace-nowrap"
              >
                <Phone className="w-3.5 h-3.5 text-[#FF6B1A]" aria-hidden="true" />
                <span>+34 692 38 01 85</span>
              </a>
              <a
                href="mailto:info@autocaresrehene.com"
                className="inline-flex items-center gap-1.5 hover:text-white transition-colors whitespace-nowrap"
              >
                <Mail className="w-3.5 h-3.5 text-[#FF6B1A]" aria-hidden="true" />
                <span>info@autocaresrehene.com</span>
              </a>
              <a
                href={buildWhatsAppUrl({ language })}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 hover:text-white transition-colors whitespace-nowrap"
              >
                <MessageCircle className="w-3.5 h-3.5 text-[#25D366]" aria-hidden="true" />
                <span>+34 692 38 01 85</span>
              </a>
            </div>
          </div>

          <div className="pt-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs text-neutral-500">
            <div className="flex flex-wrap items-center gap-4">
              <span>© {new Date().getFullYear()} AUTOCARES REHENE. {t.footer.rights}</span>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={() => setLegalModal('privacy')}
                className="hover:text-white transition-colors cursor-pointer"
              >
                {t.footer.privacy}
              </button>
              <button
                type="button"
                onClick={() => setLegalModal('terms')}
                className="hover:text-white transition-colors cursor-pointer"
              >
                {t.footer.terms}
              </button>
            </div>

            <div className="flex items-center gap-5">
              <div className="flex items-center gap-1.5">
                {SUPPORTED_LANGUAGES.map((item) => (
                  <button
                    key={item.code}
                    type="button"
                    onClick={() => onLanguageChange(item.code)}
                    className={`px-2 py-0.5 rounded text-xs transition-colors cursor-pointer ${
                      language === item.code
                        ? 'font-semibold text-white bg-white/10'
                        : 'text-neutral-500 hover:text-white'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={onOpenOwnerDashboard}
                className="inline-flex items-center gap-1.5 text-neutral-500 hover:text-neutral-200 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Lock className="w-3 h-3" aria-hidden="true" />
                <span>{t.footer.ownerLogin}</span>
              </button>
            </div>
          </div>
        </div>
      </footer>

      {showFloatingWhatsApp && (
        <a
          href={buildWhatsAppUrl({ language })}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Contact AUTOCARES REHENE on WhatsApp"
          className="hidden md:inline-flex fixed bottom-5 right-5 z-40 items-center justify-center gap-2 px-4 py-3 rounded-full bg-[#25D366] hover:bg-[#1FB858] text-white shadow-lg shadow-black/45 transition-transform hover:scale-[1.04] active:scale-[0.97]"
        >
          <MessageCircle className="w-5 h-5 fill-current shrink-0" aria-hidden="true" />
          <span className="text-sm font-semibold">WhatsApp</span>
        </a>
      )}

      {legalModal && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setLegalModal(null)}
        >
          <div
            className="ar-glass rounded-2xl max-w-xl w-full p-6 shadow-2xl max-h-[80vh] overflow-y-auto text-neutral-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-4 border-b border-white/10">
              <h2 className="text-lg font-bold text-white">
                {legalModal === 'privacy' ? t.footer.privacy : t.footer.terms}
              </h2>
              <button
                type="button"
                aria-label="Close modal"
                onClick={() => setLegalModal(null)}
                className="p-1.5 rounded-lg text-neutral-400 hover:bg-white/10 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="pt-4 space-y-3 text-sm text-neutral-300 leading-relaxed">
              {legalModal === 'privacy' ? (
                <>
                  <p>
                    AUTOCARES REHENE collects only the contact details and itinerary information
                    required to prepare your private bus rental quotation, verify coach
                    availability, and communicate regarding your charter.
                  </p>
                  <p>
                    Route distance and address autocomplete features are powered by Google Maps
                    Platform and are subject to the Google Privacy Policy and Google Maps End User
                    Additional Terms of Service.
                  </p>
                  <p>
                    You may request access to, correction of, or deletion of your personal booking
                    records at any time by emailing info@autocaresrehene.com.
                  </p>
                </>
              ) : (
                <>
                  <p>
                    Quotations generated on this platform constitute a commercial estimate in EUR
                    based on verified driving distances, vehicle class, multi-day vehicle idle
                    periods, or fixed Valencia city tour packages.
                  </p>
                  <p>
                    A reservation is confirmed upon written confirmation from AUTOCARES REHENE and
                    verification of vehicle scheduling availability. Multi-day return charters
                    reserve the assigned coach and driver across the entire trip period.
                  </p>
                  <p>
                    For direct itinerary adjustments or urgent dispatch assistance, contact our
                    operations desk via WhatsApp at +34 692 38 01 85.
                  </p>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
};
