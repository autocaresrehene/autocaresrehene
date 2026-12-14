import React, { useState, useEffect } from 'react';
import { Sparkles, ChevronLeft, ChevronRight, Shield } from 'lucide-react';
import { getStoredGalleryImages, type GalleryImage } from '../owner/GalleryPanel';
import type { Language } from '../../types/booking';

interface ImageGalleryShowcaseProps {
  language: Language;
}

export const ImageGalleryShowcase: React.FC<ImageGalleryShowcaseProps> = ({ language }) => {
  const [galleryImages, setGalleryImages] = useState<GalleryImage[]>(getStoredGalleryImages());
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isHovered, setIsHovered] = useState(false);

  useEffect(() => {
    const handleSync = () => {
      setGalleryImages(getStoredGalleryImages());
    };
    window.addEventListener('ar-gallery-updated', handleSync);
    window.addEventListener('storage', handleSync);
    return () => {
      window.removeEventListener('ar-gallery-updated', handleSync);
      window.removeEventListener('storage', handleSync);
    };
  }, []);

  // Auto-rotate gallery every 5 seconds unless hovered
  useEffect(() => {
    if (isHovered || galleryImages.length === 0) return;
    const timer = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % galleryImages.length);
    }, 5000);
    return () => clearInterval(timer);
  }, [isHovered, galleryImages.length]);

  const activeImage = galleryImages[currentIndex] || galleryImages[0];

  if (!activeImage) return null;

  return (
    <div
      className="relative h-full min-h-[360px] sm:min-h-[420px] lg:min-h-full rounded-[26px] overflow-hidden border border-white/[0.16] bg-gradient-to-br from-[#19102E] via-[#120B20] to-[#0A0714] shadow-[0_24px_60px_-20px_rgba(255,122,46,0.35)] flex flex-col justify-between p-4 sm:p-6 text-white group"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {/* Background Ambient Glow */}
      <div className="absolute -top-24 -right-24 w-64 h-64 bg-[#FF7A2E]/20 rounded-full blur-3xl pointer-events-none animate-pulse" />
      <div className="absolute -bottom-24 -left-24 w-64 h-64 bg-[#38BDF8]/15 rounded-full blur-3xl pointer-events-none animate-pulse" style={{ animationDelay: '1.5s' }} />

      {/* Top Header Badge */}
      <div className="relative z-10 flex items-center justify-between gap-3 mb-3">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/[0.08] backdrop-blur-md border border-white/[0.12] text-xs font-semibold text-[#FFB26B]">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
          <Sparkles className="w-3.5 h-3.5 text-[#FFB26B]" />
          <span>AUTOCARES REHENE · {language === 'es' ? 'Galería' : language === 'fr' ? 'Galerie' : 'Gallery'}</span>
        </div>
        <span className="text-xs font-mono text-neutral-300 bg-black/50 px-2.5 py-1 rounded-full border border-white/10">
          {currentIndex + 1} / {galleryImages.length}
        </span>
      </div>

      {/* Center Clean Edge-to-Edge Image View (No big wrapper box) */}
      <div className="relative z-10 my-auto">
        <div className="relative h-64 sm:h-72 lg:h-80 rounded-2xl overflow-hidden border border-white/15 bg-neutral-900 shadow-2xl group/img">
          <img
            src={activeImage.url}
            alt={activeImage.title}
            className="w-full h-full object-cover transform transition-transform duration-700 group-hover/img:scale-105"
            onError={(e) => {
              (e.target as HTMLImageElement).src = '/assets/fleet/vip-40.webp';
            }}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0D0D0F] via-transparent to-black/30" />

          {/* Category Badge */}
          <div className="absolute top-3 left-3 px-3 py-1 rounded-lg bg-black/70 backdrop-blur-md border border-white/20 text-xs font-bold text-white shadow-lg">
            {activeImage.category}
          </div>

          {/* Navigation Arrows */}
          <button
            type="button"
            onClick={() => setCurrentIndex((prev) => (prev === 0 ? galleryImages.length - 1 : prev - 1))}
            className="absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-black/60 backdrop-blur-md border border-white/20 text-white flex items-center justify-center opacity-80 sm:opacity-0 group-hover/img:opacity-100 transition-opacity hover:bg-[#FF7A2E] cursor-pointer"
            aria-label="Previous photo"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={() => setCurrentIndex((prev) => (prev + 1) % galleryImages.length)}
            className="absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-black/60 backdrop-blur-md border border-white/20 text-white flex items-center justify-center opacity-80 sm:opacity-0 group-hover/img:opacity-100 transition-opacity hover:bg-[#FF7A2E] cursor-pointer"
            aria-label="Next photo"
          >
            <ChevronRight className="w-5 h-5" />
          </button>

          {/* Image Title Overlay */}
          <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between">
            <span className="text-sm sm:text-base font-bold text-white bg-black/75 px-4 py-2 rounded-xl backdrop-blur-md border border-white/15 truncate shadow-lg">
              {activeImage.title}
            </span>
          </div>
        </div>
      </div>

      {/* Bottom Thumbnail Strip */}
      <div className="relative z-10 flex items-center justify-between pt-3 mt-2 border-t border-white/10">
        <div className="flex items-center gap-2 overflow-x-auto max-w-[260px] sm:max-w-[340px] py-1">
          {galleryImages.map((img, idx) => (
            <button
              key={img.id}
              onClick={() => setCurrentIndex(idx)}
              className={`relative w-11 h-11 rounded-xl overflow-hidden border transition-all shrink-0 cursor-pointer ${
                currentIndex === idx ? 'border-[#FF7A2E] scale-105 shadow-md shadow-[#FF7A2E]/40' : 'border-white/20 opacity-50 hover:opacity-100'
              }`}
              aria-label={`View photo ${img.title}`}
            >
              <img src={img.url} alt={img.title} className="w-full h-full object-cover" />
            </button>
          ))}
        </div>
        <div className="text-[11px] text-neutral-400 flex items-center gap-1.5 shrink-0 font-mono">
          <Shield className="w-3.5 h-3.5 text-[#FF9336]" />
          <span>Valencia</span>
        </div>
      </div>
    </div>
  );
};

export const TransportLiveIllustration = ImageGalleryShowcase;
