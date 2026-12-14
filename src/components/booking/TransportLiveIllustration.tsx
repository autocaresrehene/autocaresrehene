import React, { useState, useEffect } from 'react';
import { Bus, Wifi, Zap, Shield, Sparkles, CheckCircle2, ChevronRight, Users, AirVent, Music } from 'lucide-react';
import type { Vehicle, Language } from '../../types/booking';

interface LuxuryFleetShowcaseProps {
  vehicles: Vehicle[];
  language: Language;
  onSelectVehicle?: (vehicle: Vehicle) => void;
  tripType?: string;
  serviceLabel?: string;
}

export const LuxuryFleetShowcase: React.FC<LuxuryFleetShowcaseProps> = ({
  vehicles,
  language,
  onSelectVehicle,
}) => {
  const activeVehicles = vehicles.filter((v) => v.enabled);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isHovered, setIsHovered] = useState(false);

  // Auto-rotate featured coach every 4.5 seconds unless hovered
  useEffect(() => {
    if (isHovered || activeVehicles.length === 0) return;
    const interval = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % activeVehicles.length);
    }, 4500);
    return () => clearInterval(interval);
  }, [isHovered, activeVehicles.length]);

  const currentCoach = activeVehicles[currentIndex] || activeVehicles[0];

  if (!currentCoach) return null;

  return (
    <div
      className="relative h-full min-h-[420px] lg:min-h-full rounded-[28px] overflow-hidden border border-white/[0.16] bg-gradient-to-br from-[#19102E] via-[#120B20] to-[#0A0714] shadow-[0_24px_60px_-20px_rgba(255,122,46,0.35)] flex flex-col justify-between p-6 sm:p-8 text-white group"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {/* Background Animated Glowing Ambient Orbs */}
      <div className="absolute -top-24 -right-24 w-72 h-72 bg-[#FF7A2E]/25 rounded-full blur-3xl pointer-events-none animate-pulse" />
      <div className="absolute -bottom-24 -left-24 w-72 h-72 bg-[#38BDF8]/20 rounded-full blur-3xl pointer-events-none animate-pulse" style={{ animationDelay: '1.5s' }} />

      {/* Top Header & Live Badge */}
      <div className="relative z-10 flex items-center justify-between gap-3">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/[0.08] backdrop-blur-md border border-white/[0.12] text-xs font-semibold text-[#FFB26B]">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
          <Sparkles className="w-3.5 h-3.5 text-[#FFB26B]" />
          <span>AUTOCARES REHENE · Fleet Spotlight</span>
        </div>
        <span className="text-xs font-mono text-neutral-300 bg-black/40 px-3 py-1 rounded-full border border-white/10">
          {currentIndex + 1} / {activeVehicles.length} Coaches
        </span>
      </div>

      {/* Center Dynamic Coach Card Content */}
      <div className="relative z-10 my-auto py-4">
        <div className="relative rounded-2xl overflow-hidden border border-white/15 bg-black/40 backdrop-blur-xl p-4 sm:p-5 shadow-2xl transition-all duration-500 transform">
          {/* Coach Photo with Gradient Overlay */}
          <div className="relative h-44 sm:h-52 rounded-xl overflow-hidden mb-4 border border-white/10 bg-neutral-900">
            <img
              src={currentCoach.mainPhoto || '/assets/fleet/vip-40.webp'}
              alt={currentCoach.name}
              className="w-full h-full object-cover transform transition-transform duration-700 group-hover:scale-105"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0D0D0F] via-transparent to-black/30" />
            <div className="absolute top-3 left-3 px-3 py-1 rounded-lg bg-black/70 backdrop-blur-md border border-white/20 text-xs font-bold text-white shadow-lg">
              {currentCoach.category}
            </div>
            <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between">
              <span className="text-sm font-bold text-white bg-black/60 px-3 py-1 rounded-md backdrop-blur-md border border-white/10">
                {currentCoach.name}
              </span>
              <span className="text-xs font-semibold text-[#FF9336] bg-[#FF7A2E]/20 px-2.5 py-1 rounded-md border border-[#FF7A2E]/40">
                {currentCoach.seats} Seats
              </span>
            </div>
          </div>

          {/* Coach Quick Specs / Amenities */}
          <div className="grid grid-cols-3 gap-2 mb-4 text-center">
            <div className="bg-white/[0.04] border border-white/[0.08] rounded-xl p-2.5">
              <Users className="w-4 h-4 text-[#FF9336] mx-auto mb-1" />
              <div className="text-xs font-bold text-white">{currentCoach.seats} Pax</div>
              <div className="text-[10px] text-neutral-400">Capacity</div>
            </div>
            <div className="bg-white/[0.04] border border-white/[0.08] rounded-xl p-2.5">
              <Wifi className="w-4 h-4 text-[#38BDF8] mx-auto mb-1" />
              <div className="text-xs font-bold text-white">Free Wi-Fi</div>
              <div className="text-[10px] text-neutral-400">Onboard</div>
            </div>
            <div className="bg-white/[0.04] border border-white/[0.08] rounded-xl p-2.5">
              <AirVent className="w-4 h-4 text-emerald-400 mx-auto mb-1" />
              <div className="text-xs font-bold text-white">Climate A/C</div>
              <div className="text-[10px] text-neutral-400">Regulated</div>
            </div>
          </div>

          <p className="text-xs text-neutral-300 line-clamp-2 mb-4">
            {currentCoach.description || 'Premium air-conditioned coach equipped with reclining seats, panoramic windows, and professional chauffeur for tours across Valencia and Europe.'}
          </p>

          {/* Action / Select Button */}
          {onSelectVehicle && (
            <button
              onClick={() => onSelectVehicle(currentCoach)}
              className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-[#FF7A2E] to-[#FF5C00] text-white text-xs font-bold shadow-lg shadow-[#FF7A2E]/30 hover:shadow-xl hover:shadow-[#FF7A2E]/50 transition-all flex items-center justify-center gap-2 group/btn"
            >
              <span>{language === 'es' ? 'Seleccionar este autocar' : language === 'fr' ? 'Sélectionner ce car' : 'Select This Coach'}</span>
              <ChevronRight className="w-4 h-4 transform transition-transform group-hover/btn:translate-x-1" />
            </button>
          )}
        </div>
      </div>

      {/* Bottom Carousel Navigation Dots */}
      <div className="relative z-10 flex items-center justify-between pt-2 border-t border-white/10">
        <div className="flex items-center gap-1.5">
          {activeVehicles.map((v, idx) => (
            <button
              key={v.id}
              onClick={() => setCurrentIndex(idx)}
              className={`h-2 rounded-full transition-all duration-300 ${
                currentIndex === idx ? 'w-8 bg-[#FF7A2E]' : 'w-2 bg-white/20 hover:bg-white/40'
              }`}
              aria-label={`Go to coach ${v.name}`}
            />
          ))}
        </div>
        <div className="text-[11px] text-neutral-400 flex items-center gap-1.5">
          <Shield className="w-3.5 h-3.5 text-[#FF9336]" />
          <span>EU Licenced & Insured</span>
        </div>
      </div>
    </div>
  );
};

export const TransportLiveIllustration = LuxuryFleetShowcase;
