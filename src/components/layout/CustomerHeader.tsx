import React from 'react';
import type { TranslationBundle } from '../../i18n/translations';
import type { Language } from '../../types/booking';
import { LanguageDropdown } from './LanguageDropdown';

interface CustomerHeaderProps {
  language: Language;
  onLanguageChange: (lang: Language) => void;
  t: TranslationBundle;
  onLogoClick: () => void;
  onNavigateSection: (sectionId: string) => void;
}

export const CustomerHeader: React.FC<CustomerHeaderProps> = ({
  language,
  onLanguageChange,
  onLogoClick,
  onNavigateSection,
}) => {
  const navLinks =
    language === 'es'
      ? [
          { id: 'services', label: 'Servicios', href: '#services', external: false },
          { id: 'fleet', label: 'Flota', href: '#fleet', external: false },
          { id: 'process', label: 'Proceso', href: '#process', external: false },
          { id: 'faq', label: 'FAQ', href: '#faq', external: false },
        ]
      : language === 'fr'
        ? [
            { id: 'services', label: 'Services', href: '#services', external: false },
            { id: 'fleet', label: 'Flotte', href: '#fleet', external: false },
            { id: 'process', label: 'Processus', href: '#process', external: false },
            { id: 'faq', label: 'FAQ', href: '#faq', external: false },
          ]
        : [
            { id: 'services', label: 'Services', href: '#services', external: false },
            { id: 'fleet', label: 'Fleet', href: '#fleet', external: false },
            { id: 'process', label: 'How It Works', href: '#process', external: false },
            { id: 'faq', label: 'FAQ', href: '#faq', external: false },
          ];

  const quoteLabel =
    language === 'es' ? 'Presupuesto' : language === 'fr' ? 'Devis' : 'Get Quote';

  return (
    <header className="sticky top-0 z-40 bg-[#0D0907]/80 backdrop-blur-xl border-b border-white/[0.07]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 sm:h-[70px] flex items-center justify-between gap-6">
        {/* Zone 1: Brand Logo */}
        <button
          type="button"
          onClick={onLogoClick}
          aria-label="AUTOCARES REHENE Home"
          className="flex items-center shrink-0 bg-white/95 hover:bg-white px-2.5 py-1.5 rounded-xl shadow-xs transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FF5C00] cursor-pointer"
        >
          <img
            src="/assets/aistudio/autocares_rehene_png_1483a4bb.png"
            alt="AUTOCARES REHENE — Bus Hire Valencia"
            width={132}
            height={30}
            fetchPriority="high"
            decoding="async"
            className="h-6 sm:h-7 w-auto object-contain"
          />
        </button>

        {/* Zone 2: Concise Single-Line Section Links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-6 text-sm font-medium text-neutral-300"
        >
          {navLinks.map((item) =>
            item.external ? (
              <a
                key={item.id}
                href={item.href}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-white transition-colors whitespace-nowrap shrink-0 focus:outline-none focus-visible:text-[#FF8A47]"
              >
                {item.label}
              </a>
            ) : (
              <a
                key={item.id}
                href={item.href}
                onClick={(e) => {
                  e.preventDefault();
                  onNavigateSection(item.id);
                }}
                className="hover:text-white transition-colors whitespace-nowrap shrink-0 focus:outline-none focus-visible:text-[#FF8A47]"
              >
                {item.label}
              </a>
            )
          )}
        </nav>

        {/* Zone 3: Language Switcher & Single Primary Quote CTA */}
        <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
          <LanguageDropdown
            language={language}
            onLanguageChange={onLanguageChange}
            theme="dark"
          />
          <button
            type="button"
            onClick={() => onNavigateSection('quote-engine')}
            className="hidden sm:inline-flex items-center justify-center px-4 py-2 rounded-xl bg-gradient-to-r from-[#FF7526] to-[#E04A00] hover:brightness-110 text-white text-xs sm:text-sm font-semibold shadow-[0_6px_18px_-6px_rgba(255,92,0,0.65)] transition-all whitespace-nowrap shrink-0 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-white/80"
          >
            {quoteLabel}
          </button>
        </div>
      </div>
    </header>
  );
};
