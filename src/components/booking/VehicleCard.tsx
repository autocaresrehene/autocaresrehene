import React, { useState } from 'react';
import { Bus, Check, ChevronLeft, ChevronRight, Luggage, Users } from 'lucide-react';
import type { TranslationBundle } from '../../i18n/translations';
import type { Vehicle } from '../../types/booking';

interface VehicleCardProps {
  vehicle: Vehicle;
  selected: boolean;
  onSelect: (vehicle: Vehicle) => void;
  t: TranslationBundle;
}

export const VehicleCard: React.FC<VehicleCardProps> = ({
  vehicle,
  selected,
  onSelect,
  t,
}) => {
  const photos =
    vehicle.photos && vehicle.photos.length > 0 ? vehicle.photos : [vehicle.mainPhoto];
  const [photoIdx, setPhotoIdx] = useState(0);
  const [imgFailed, setImgFailed] = useState(false);

  const currentPhoto = photos[photoIdx] || vehicle.mainPhoto;

  return (
    <div
      onClick={() => onSelect(vehicle)}
      className={`group rounded-2xl transition-all duration-200 overflow-hidden flex flex-col ar-glass cursor-pointer ${
        selected
          ? 'ring-2 ring-[#FF6B1A] shadow-[0_0_28px_-8px_rgba(255,92,0,0.45)]'
          : 'hover:border-orange-400/40'
      }`}
    >
      <div className="relative aspect-[16/10] bg-[#16100D] overflow-hidden">
        {!imgFailed && currentPhoto ? (
          <img
            src={currentPhoto}
            alt={`${vehicle.name} — ${vehicle.seats} seat ${vehicle.category} coach rental Valencia`}
            width={768}
            height={480}
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-[#231711] to-[#110C0A] text-white p-4">
            <Bus className="w-10 h-10 text-[#FF6B1A] mb-2" />
            <span className="text-xs font-medium text-neutral-300">{vehicle.name}</span>
          </div>
        )}

        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-[#120C09]/80 to-transparent"
        />

        {photos.length > 1 && (
          <div className="absolute inset-x-2 bottom-2 flex items-center justify-between pointer-events-none">
            <button
              type="button"
              aria-label={`Previous photo of ${vehicle.name}`}
              onClick={(e) => {
                e.stopPropagation();
                setImgFailed(false);
                setPhotoIdx((i) => (i - 1 + photos.length) % photos.length);
              }}
              className="pointer-events-auto p-1.5 rounded-full bg-black/65 text-white hover:bg-black/85 transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <span className="px-2 py-0.5 rounded bg-black/65 text-[11px] font-mono text-white">
              {photoIdx + 1}/{photos.length}
            </span>
            <button
              type="button"
              aria-label={`Next photo of ${vehicle.name}`}
              onClick={(e) => {
                e.stopPropagation();
                setImgFailed(false);
                setPhotoIdx((i) => (i + 1) % photos.length);
              }}
              className="pointer-events-auto p-1.5 rounded-full bg-black/65 text-white hover:bg-black/85 transition-colors cursor-pointer"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>

      <div className="p-4 sm:p-5 flex-1 flex flex-col">
        <div className="text-xs text-neutral-400 flex items-center gap-1.5 mb-1">
          <span className="font-semibold text-[#FF7A2E]">{vehicle.category}</span>
          {vehicle.transmission && (
            <>
              <span aria-hidden="true">·</span>
              <span>{vehicle.transmission}</span>
            </>
          )}
          {vehicle.doors && (
            <>
              <span aria-hidden="true">·</span>
              <span>
                {vehicle.doors} {t.form.doors}
              </span>
            </>
          )}
        </div>

        <h3 className="text-base font-bold text-white leading-snug">{vehicle.name}</h3>

        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm text-neutral-200 tabular-nums">
          <span className="inline-flex items-center gap-1.5 font-medium">
            <Users className="w-4 h-4 text-[#FF6B1A]" aria-hidden="true" />
            {vehicle.seats} {t.form.seats}
          </span>
          {vehicle.luggageCapacity !== null && (
            <span className="inline-flex items-center gap-1.5 text-neutral-400">
              <Luggage className="w-4 h-4 text-neutral-500" aria-hidden="true" />
              {vehicle.luggageCapacity} {t.form.luggageCap}
            </span>
          )}
        </div>

        {vehicle.features && vehicle.features.length > 0 && (
          <p className="mt-2.5 text-xs text-neutral-400 leading-relaxed line-clamp-2">
            {vehicle.features.join(' · ')}
          </p>
        )}

        <div className="mt-auto pt-4">
          <button
            type="button"
            aria-label={`${selected ? t.form.selected : t.form.selectBus}: ${vehicle.name}`}
            onClick={(e) => {
              e.stopPropagation();
              onSelect(vehicle);
            }}
            className={`w-full py-2.5 px-4 rounded-xl text-sm font-semibold transition-all flex items-center justify-center gap-2 cursor-pointer ${
              selected
                ? 'bg-gradient-to-r from-[#FF7526] to-[#E04A00] text-white shadow-[0_8px_20px_-6px_rgba(255,92,0,0.6)]'
                : 'bg-white/[0.08] hover:bg-white/[0.14] text-white border border-white/[0.1]'
            }`}
          >
            {selected && <Check className="w-4 h-4" aria-hidden="true" />}
            <span>{selected ? t.form.selected : t.form.selectBus}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
