import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useMapsLibrary } from '@vis.gl/react-google-maps';
import { Loader2, MapPin, RefreshCw, X } from 'lucide-react';
import { useAutocompleteSuggestions } from '../../hooks/useAutocompleteSuggestions';
import type { Language, RouteEndpoint } from '../../types/booking';

interface PlacesAddressInputProps {
  id: string;
  label: string;
  placeholder: string;
  value: RouteEndpoint;
  onChange: (endpoint: RouteEndpoint) => void;
  language: Language;
  regionBias?: string;
  required?: boolean;
  errorText?: string;
  onRemove?: () => void;
  removeLabel?: string;
  retryLabel?: string;
}

export const PlacesAddressInput: React.FC<PlacesAddressInputProps> = ({
  id,
  label,
  placeholder,
  value,
  onChange,
  language,
  regionBias,
  required,
  errorText,
  onRemove,
  removeLabel,
  retryLabel = 'Retry',
}) => {
  const placesLib = useMapsLibrary('places');
  const [text, setText] = useState(value.address);
  const [open, setOpen] = useState(false);
  const [isSelecting, setIsSelecting] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setText(value.address);
  }, [value.address]);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const queryText = open ? text : '';
  const { suggestions, isLoading, error, retry, resetSession } = useAutocompleteSuggestions(
    queryText,
    language,
    regionBias
  );

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const next = e.target.value;
    setText(next);
    setOpen(true);
    onChange({ address: next });
  };

  const handleSelect = useCallback(
    async (suggestion: google.maps.places.AutocompleteSuggestion) => {
      if (!placesLib || !suggestion.placePrediction) return;
      const pred = suggestion.placePrediction;
      const place = pred.toPlace();
      setIsSelecting(true);

      try {
        await place.fetchFields({
          fields: ['formattedAddress', 'displayName', 'location'],
        });
        const formatted = place.formattedAddress || pred.text.text;
        const loc = place.location;
        const endpoint: RouteEndpoint = {
          address: formatted,
          placeId: place.id || pred.placeId,
          lat: loc ? loc.lat() : undefined,
          lng: loc ? loc.lng() : undefined,
        };
        setText(formatted);
        setOpen(false);
        onChange(endpoint);
        resetSession();
      } catch (err) {
        console.error('Place fetchFields failed:', err);
        const msg = err instanceof Error ? err.message : String(err);
        if (msg.includes('RESOURCE_EXHAUSTED') || msg.includes('OVER_QUERY_LIMIT') || msg.includes('429')) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        }
        // Fallback to prediction text while preserving placeId if fetchFields failed
        const fallback = pred.text.text;
        setText(fallback);
        setOpen(false);
        onChange({ address: fallback, placeId: pred.placeId });
        resetSession();
      } finally {
        setIsSelecting(false);
      }
    },
    [placesLib, onChange, resetSession]
  );

  return (
    <div ref={containerRef} className="relative">
      <div className="flex items-center justify-between mb-1.5">
        <label htmlFor={id} className="block text-xs sm:text-sm font-medium text-neutral-200">
          {label}
          {required && <span className="text-[#FF6B1A] ml-1">*</span>}
        </label>
        {onRemove && (
          <button
            type="button"
            onClick={onRemove}
            className="text-xs font-medium text-neutral-400 hover:text-red-400 transition-colors cursor-pointer"
          >
            {removeLabel || 'Remove'}
          </button>
        )}
      </div>

      <div className="relative flex items-center">
        <MapPin
          className="w-4 h-4 text-[#FF6B1A] absolute left-3.5 pointer-events-none"
          aria-hidden="true"
        />
        <input
          id={id}
          type="text"
          value={text}
          onChange={handleInputChange}
          onFocus={() => setOpen(true)}
          placeholder={placeholder}
          autoComplete="off"
          aria-autocomplete="list"
          aria-expanded={open && suggestions.length > 0}
          className={`w-full pl-10 pr-10 py-3 text-sm bg-white/[0.06] border rounded-xl text-white placeholder:text-neutral-500 focus:outline-none focus:ring-2 focus:ring-[#FF5C00]/35 focus:border-[#FF6B1A] transition-all ${
            errorText ? 'border-red-500/70' : 'border-white/[0.12] hover:border-white/[0.22]'
          }`}
        />
        {(isLoading || isSelecting) ? (
          <Loader2 className="w-4 h-4 text-[#FF6B1A] animate-spin absolute right-3.5" aria-hidden="true" />
        ) : text ? (
          <button
            type="button"
            aria-label={`Clear ${label}`}
            onClick={() => {
              setText('');
              onChange({ address: '' });
              resetSession();
            }}
            className="absolute right-3 p-1 text-neutral-400 hover:text-white transition-colors cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        ) : null}
      </div>

      {errorText && (
        <p role="alert" className="mt-1.5 text-xs text-red-400 font-medium">
          {errorText}
        </p>
      )}

      {open && error && (
        <div
          role="alert"
          className="mt-1.5 flex items-center justify-between gap-2 px-3 py-2 text-xs bg-red-500/15 border border-red-500/30 text-red-300 rounded-xl"
        >
          <span>Google Places autocomplete error.</span>
          <button
            type="button"
            onClick={retry}
            className="inline-flex items-center gap-1 font-semibold underline cursor-pointer shrink-0"
          >
            <RefreshCw className="w-3 h-3" />
            {retryLabel}
          </button>
        </div>
      )}

      {open && suggestions.length > 0 && (
        <ul
          role="listbox"
          className="absolute z-30 left-0 right-0 mt-1.5 bg-[#1B130F]/98 backdrop-blur-xl border border-orange-400/20 rounded-xl shadow-2xl shadow-black/70 overflow-hidden divide-y divide-white/[0.06] max-h-64 overflow-y-auto"
        >
          {suggestions.map((suggestion) => {
            const pred = suggestion.placePrediction;
            if (!pred) return null;
            return (
              <li key={pred.placeId || pred.text.text}>
                <button
                  type="button"
                  role="option"
                  onClick={() => void handleSelect(suggestion)}
                  className="w-full text-left px-3.5 py-2.5 text-sm text-neutral-100 hover:bg-[#FF5C00]/15 transition-colors flex items-start gap-2.5 cursor-pointer"
                >
                  <MapPin className="w-4 h-4 text-[#FF6B1A] shrink-0 mt-0.5" aria-hidden="true" />
                  <span className="leading-snug">{pred.text.text}</span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
};
