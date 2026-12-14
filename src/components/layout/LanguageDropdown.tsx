import React, { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown, Globe } from 'lucide-react';
import { SUPPORTED_LANGUAGES } from '../../i18n/translations';
import type { Language } from '../../types/booking';

interface LanguageDropdownProps {
  language: Language;
  onLanguageChange: (lang: Language) => void;
  theme?: 'dark' | 'light';
}

export const LanguageDropdown: React.FC<LanguageDropdownProps> = ({
  language,
  onLanguageChange,
  theme = 'dark',
}) => {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const current =
    SUPPORTED_LANGUAGES.find((item) => item.code === language) ?? SUPPORTED_LANGUAGES[0];

  useEffect(() => {
    if (!open) return;

    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  const isDark = theme === 'dark';

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`Language: ${current.native}`}
        className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs sm:text-sm font-semibold rounded-xl transition-all whitespace-nowrap shrink-0 cursor-pointer ${
          isDark
            ? 'text-white bg-white/[0.07] hover:bg-white/[0.12] border border-white/[0.12]'
            : 'text-[#0D0D0F] bg-[#F3F4F6] hover:bg-neutral-200/80'
        }`}
      >
        <Globe className="w-3.5 h-3.5 text-[#FF6B1A]" aria-hidden="true" />
        <span>{current.label}</span>
        <ChevronDown
          className={`w-3.5 h-3.5 transition-transform ${
            isDark ? 'text-neutral-400' : 'text-neutral-500'
          } ${open ? 'rotate-180' : ''}`}
          aria-hidden="true"
        />
      </button>

      {open && (
        <div
          role="menu"
          aria-label="Select language"
          className={`absolute right-0 mt-2 w-44 rounded-2xl py-1.5 z-50 ${
            isDark
              ? 'bg-[#1A120E]/95 backdrop-blur-xl border border-orange-400/20 shadow-2xl shadow-black/60'
              : 'bg-white border border-neutral-200 shadow-lg shadow-black/8'
          }`}
        >
          {SUPPORTED_LANGUAGES.map((item) => {
            const selected = item.code === language;
            return (
              <button
                key={item.code}
                type="button"
                role="menuitemradio"
                aria-checked={selected}
                onClick={() => {
                  onLanguageChange(item.code);
                  setOpen(false);
                }}
                className={`w-full px-3.5 py-2.5 text-left text-xs sm:text-sm flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                  isDark
                    ? selected
                      ? 'bg-[#FF5C00]/18 text-white font-semibold'
                      : 'text-neutral-300 hover:bg-white/[0.06] hover:text-white font-medium'
                    : selected
                      ? 'bg-[#FFF5EE] text-[#0D0D0F] font-semibold'
                      : 'text-neutral-700 hover:bg-neutral-50 font-medium'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <span
                    className={`font-mono text-[11px] font-bold ${
                      selected
                        ? 'text-[#FF7A2E]'
                        : isDark
                          ? 'text-neutral-500'
                          : 'text-neutral-400'
                    }`}
                  >
                    {item.label}
                  </span>
                  <span>{item.native}</span>
                </span>
                {selected && <Check className="w-3.5 h-3.5 text-[#FF6B1A] shrink-0" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
