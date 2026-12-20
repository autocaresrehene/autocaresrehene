import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowLeftRight,
  Bus,
  Calendar,
  Check,
  ChevronRight,
  Clock,
  Compass,
  Loader2,
  Luggage,
  MapPin,
  MessageCircle,
  Minus,
  Plus,
  Route,
  Send,
  UserCheck,
  Users,
} from 'lucide-react';
import type { TranslationBundle } from '../../i18n/translations';
import type {
  AvailabilityBlock,
  Language,
  PricingSettings,
  RouteEndpoint,
  TourPackage,
  TripType,
  Vehicle,
} from '../../types/booking';
import {
  buildWhatsAppUrl,
  calculateIdleDays,
  filterAvailableVehicles,
  formatEur,
} from '../../utils/pricing';
import { PlacesAddressInput } from '../maps/PlacesAddressInput';
import { RouteMapPreview, type ComputedRouteResult } from '../maps/RouteMapPreview';
import { ImageGalleryShowcase } from './ImageGalleryShowcase';
import { ValenciaSeoSections } from './ValenciaSeoSections';
import { VehicleCard } from './VehicleCard';

interface BookingEngineProps {
  language: Language;
  t: TranslationBundle;
  vehicles: Vehicle[];
  pricing: PricingSettings;
  availabilityBlocks: AvailabilityBlock[];
  onQuotationCreated: (reference: string) => void;
}

function getDefaultDate(daysAhead: number): string {
  const d = new Date();
  d.setDate(d.getDate() + daysAhead);
  return d.toISOString().slice(0, 10);
}

export const BookingEngine: React.FC<BookingEngineProps> = ({
  language,
  t,
  vehicles,
  pricing,
  availabilityBlocks,
  onQuotationCreated,
}) => {
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [tripType, setTripType] = useState<TripType>('one_way');
  const [tourPackage, setTourPackage] = useState<TourPackage>('half_day');

  // Route endpoints
  const [departure, setDeparture] = useState<RouteEndpoint>({ address: '' });
  const [destination, setDestination] = useState<RouteEndpoint>({ address: '' });
  const [stops, setStops] = useState<RouteEndpoint[]>([]);
  const [computedRoute, setComputedRoute] = useState<ComputedRouteResult | null>(null);
  const [routeError, setRouteError] = useState<string | null>(null);

  // Schedule
  const [outboundDate, setOutboundDate] = useState<string>('');
  const [outboundTime, setOutboundTime] = useState<string>('09:00');
  const [returnDate, setReturnDate] = useState<string>('');
  const [returnTime, setReturnTime] = useState<string>('18:00');

  // Group & Bus
  const [passengers, setPassengers] = useState<number | ''>('');
  const [luggageCount, setLuggageCount] = useState<number | ''>('');
  const [wheelchairCount, setWheelchairCount] = useState<number | ''>(0);
  const [extraSuitcaseCount, setExtraSuitcaseCount] = useState<number | ''>(0);
  const [selectedVehicleId, setSelectedVehicleId] = useState<number | null>(null);

  // Customer info
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [comments, setComments] = useState('');

  // Form state
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const maxFleetSeats = useMemo(
    () => vehicles.reduce((max, v) => Math.max(max, v.seats), 93),
    [vehicles]
  );

  const hasMountedRef = useRef(false);
  const scrollToTopDirect = useCallback(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  useEffect(() => {
    if (!hasMountedRef.current) {
      hasMountedRef.current = true;
      return;
    }
    scrollToTopDirect();
    const timer = window.setTimeout(() => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }, 240);
    return () => window.clearTimeout(timer);
  }, [step, scrollToTopDirect]);

  const effectiveEndDate = tripType === 'return' ? returnDate : outboundDate;

  const compatibleVehicles = useMemo(
    () =>
      filterAvailableVehicles(
        vehicles,
        passengers,
        outboundDate,
        effectiveEndDate,
        availabilityBlocks
      ),
    [vehicles, passengers, outboundDate, effectiveEndDate, availabilityBlocks]
  );

  const selectedVehicle = useMemo(
    () => compatibleVehicles.find((v) => v.id === selectedVehicleId) || null,
    [compatibleVehicles, selectedVehicleId]
  );

  useEffect(() => {
    if (typeof passengers === 'number' && passengers > 0) {
      if (!selectedVehicle || selectedVehicle.seats < passengers) {
        const best = compatibleVehicles.find((v) => v.seats >= passengers) || vehicles.find((v) => v.enabled && v.seats >= passengers);
        if (best) {
          setSelectedVehicleId(best.id);
        }
      }
    }
  }, [passengers, selectedVehicle, compatibleVehicles, vehicles]);



  const idleDays = useMemo(
    () => (tripType === 'return' ? calculateIdleDays(outboundDate, returnDate) : 0),
    [tripType, outboundDate, returnDate]
  );

  const selectTripTypeAndAdvance = (type: TripType) => {
    setTripType(type);
    setErrors({});
    setRouteError(null);
    if (type === 'valencia_tour') {
      setComputedRoute(null);
    }
    setStep(2);
    scrollToTopDirect();
  };

  const addStop = () => {
    if (stops.length < 5) {
      setStops((prev) => [...prev, { address: '' }]);
    }
  };

  const updateStop = (index: number, ep: RouteEndpoint) => {
    setStops((prev) => prev.map((item, i) => (i === index ? ep : item)));
  };

  const removeStop = (index: number) => {
    setStops((prev) => prev.filter((_, i) => i !== index));
  };

  const validateStep2 = (): boolean => {
    const nextErrors: Record<string, string> = {};
    if (!departure.address.trim()) {
      nextErrors.departure = t.form.validation.departureRequired;
    }
    if (tripType !== 'valencia_tour' && !destination.address.trim()) {
      nextErrors.destination = t.form.validation.destinationRequired;
    }
    if (!outboundDate) {
      nextErrors.outboundDate = t.form.validation.dateRequired;
    }
    if (tripType === 'return') {
      if (!returnDate || returnDate < outboundDate) {
        nextErrors.returnDate = t.form.validation.returnDateRequired;
      }
    }
    if (tripType !== 'valencia_tour' && (!computedRoute || computedRoute.outboundKm <= 0)) {
      nextErrors.route = routeError || t.form.validation.routeRequired;
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const validateStep3 = (): boolean => {
    const nextErrors: Record<string, string> = {};
    if (typeof passengers !== 'number' || passengers < 1) {
      nextErrors.passengers = t.form.validation.passengersInvalid;
    }
    if (!selectedVehicle) {
      nextErrors.vehicle = t.form.validation.vehicleRequired;
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const validateStep4 = (): boolean => {
    const nextErrors: Record<string, string> = {};
    if (fullName.trim().length < 2) {
      nextErrors.fullName = t.form.validation.nameRequired;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      nextErrors.email = t.form.validation.emailInvalid;
    }
    if (phone.trim().length < 6) {
      nextErrors.phone = t.form.validation.phoneRequired;
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleNext = () => {
    if (step === 2 && validateStep2()) {

      setStep(3);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else if (step === 3 && validateStep3()) {
      setStep(4);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateStep4() || !selectedVehicle) return;

    setSubmitting(true);
    setSubmitError(null);
    try {
      const res = await fetch('/api/bookings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tripType,
          tourPackage: tripType === 'valencia_tour' ? tourPackage : null,
          departureLocation: departure.address.trim(),
          destination:
            tripType === 'valencia_tour'
              ? destination.address.trim() || 'Valencia City Tour'
              : destination.address.trim(),
          intermediateStops: stops.map((s) => s.address.trim()).filter(Boolean),
          outboundDate,
          outboundTime,
          returnDate: tripType === 'return' ? returnDate : null,
          returnTime: tripType === 'return' ? returnTime : null,
          passengers: typeof passengers === 'number' ? passengers : 1,
          luggageCount: typeof luggageCount === 'number' ? luggageCount : 0,
          wheelchairCount: typeof wheelchairCount === 'number' ? wheelchairCount : 0,
          extraSuitcaseCount: typeof extraSuitcaseCount === 'number' ? extraSuitcaseCount : 0,
          vehicleId: selectedVehicle.id,
          outboundDistanceKm: tripType === 'valencia_tour' ? 0 : computedRoute?.outboundKm ?? 0,
          returnDistanceKm: tripType === 'return' ? computedRoute?.returnKm ?? 0 : 0,
          language,
          customer: {
            fullName: fullName.trim(),
            email: email.trim(),
            phone: phone.trim(),
            companyName: companyName.trim() || null,
          },
          comments: comments.trim() || null,
        }),
      });

      const text = await res.text();
      let payload: any = {};
      try {
        payload = JSON.parse(text);
      } catch {
        throw new Error(res.ok ? 'Unexpected server response format.' : `Server error (${res.status}): Please try again later.`);
      }

      if (!res.ok) {
        throw new Error(payload.error || 'Could not submit quotation request.');
      }
      setFullName('');
      setEmail('');
      setPhone('');
      setCompanyName('');
      setComments('');
      setPassengers('');
      setLuggageCount('');
      setWheelchairCount(0);
      setExtraSuitcaseCount(0);
      onQuotationCreated(payload.reference);
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Submission failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const stepItems = [
    { num: 1 as const, label: t.steps.tripType, Icon: Compass },
    { num: 2 as const, label: t.steps.journey, Icon: MapPin },
    { num: 3 as const, label: t.steps.vehicle, Icon: Bus },
    { num: 4 as const, label: t.steps.details, Icon: UserCheck },
  ];

  const activeStepItem = stepItems.find((s) => s.num === step) ?? stepItems[0];

  const serviceOptions = [
    {
      id: 'one_way' as const,
      tripTypeVal: 'one_way' as TripType,
      tourPkgVal: null as TourPackage | null,
      shortLabel: t.tripTypes.oneWay.title,
      mobileTab:
        language === 'es' ? 'Solo ida' : language === 'fr' ? 'Aller simple' : 'One-Way',
      tag: t.tripTypes.oneWay.tag,
      title: t.tripTypes.oneWay.title,
      subtitle: t.tripTypes.oneWay.subtitle,
      originHint: t.form.departure,
      mobileOrigin: language === 'es' ? 'Origen' : language === 'fr' ? 'Départ' : 'Origin',
      destHint: t.form.destination,
      mobileDest:
        language === 'es' ? 'Destino' : language === 'fr' ? 'Destination' : 'Destination',
      Icon: Route,
    },
    {
      id: 'return' as const,
      tripTypeVal: 'return' as TripType,
      tourPkgVal: null as TourPackage | null,
      shortLabel: t.tripTypes.returnTrip.title,
      mobileTab:
        language === 'es' ? 'Ida y vuelta' : language === 'fr' ? 'Aller-retour' : 'Return',
      tag: t.tripTypes.returnTrip.tag,
      title: t.tripTypes.returnTrip.title,
      subtitle: t.tripTypes.returnTrip.subtitle,
      originHint: t.form.departure,
      mobileOrigin: language === 'es' ? 'Origen' : language === 'fr' ? 'Départ' : 'Origin',
      destHint: `${t.form.destination} ↩`,
      mobileDest:
        language === 'es' ? 'Destino ↩' : language === 'fr' ? 'Retour ↩' : 'Round-Trip ↩',
      Icon: ArrowLeftRight,
    },
    {
      id: 'valencia_tour' as const,
      tripTypeVal: 'valencia_tour' as TripType,
      tourPkgVal: 'half_day' as TourPackage,
      shortLabel: 'Half/Full Day Trip',
      mobileTab: language === 'es' ? 'Medio/Día' : language === 'fr' ? 'Demi/Jour' : 'Half/Full',
      tag: language === 'es' ? 'Paquete turístico' : language === 'fr' ? 'Forfait touristique' : 'Tour Package',
      title: 'Half/Full Day Trip',
      subtitle: language === 'es' ? `Chófer privado (${pricing.valenciaHalfDayDurationHours}h / ${pricing.valenciaFullDayDurationHours}h)` : language === 'fr' ? `Chauffeur privé (${pricing.valenciaHalfDayDurationHours}h / ${pricing.valenciaFullDayDurationHours}h)` : `Private chauffeur coach (${pricing.valenciaHalfDayDurationHours}h / ${pricing.valenciaFullDayDurationHours}h)`,
      originHint: 'Valencia City',
      mobileOrigin: 'Valencia',
      destHint: `${pricing.valenciaHalfDayDurationHours}h / ${pricing.valenciaFullDayDurationHours}h`,
      mobileDest: `${pricing.valenciaHalfDayDurationHours}h / ${pricing.valenciaFullDayDurationHours}h`,
      Icon: Compass,
    },
  ];

  const activeService =
    serviceOptions.find(
      (s) => s.tripTypeVal === tripType && (s.tripTypeVal !== 'valencia_tour' || s.tourPkgVal === tourPackage)
    ) ?? serviceOptions[0];
  const showcaseVehicles = useMemo(() => vehicles.filter((v) => v.enabled), [vehicles]);

  return (
    <div
      id="quote-engine"
      className="scroll-mt-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-3.5 sm:pt-8 pb-36 md:pb-12"
    >
      {/* Semantic Breadcrumb Navigation on Homepage */}
      {step === 1 && (
        <nav
          aria-label="Breadcrumb"
          className="mb-3 sm:mb-4 flex items-center gap-2 text-xs text-neutral-400"
        >
          <a href="#quote-engine" className="hover:text-white transition-colors">
            {language === 'es' ? 'Inicio' : language === 'fr' ? 'Accueil' : 'Home'}
          </a>
          <span aria-hidden="true">/</span>
          <span aria-current="page" className="text-neutral-200 font-medium">
            {language === 'es'
              ? 'Alquiler de Autobuses Valencia'
              : language === 'fr'
                ? 'Location de Bus Valence'
                : 'Bus Hire Valencia'}
          </span>
        </nav>
      )}

      {/* Compact Top Stepper Bar */}
      <nav aria-label="Booking progress" className="mb-4 sm:mb-8">
        {/* Mobile slim progress strip */}
        <div className="sm:hidden ar-glass rounded-2xl px-3.5 py-2.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-6 h-6 rounded-full text-xs font-bold flex items-center justify-center tabular-nums bg-gradient-to-br from-[#FF7A2E] to-[#E04A00] text-white shadow-[0_4px_14px_rgba(255,92,0,0.45)] shrink-0">
              {activeStepItem.num}
            </span>
            <span className="text-sm font-semibold text-white truncate">{activeStepItem.label}</span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <div className="flex items-center gap-1" aria-hidden="true">
              {stepItems.map((item) => (
                <span
                  key={item.num}
                  className={`h-1.5 rounded-full transition-all ${
                    item.num === step
                      ? 'w-5 bg-[#FF6B1A]'
                      : item.num < step
                        ? 'w-2.5 bg-white/60'
                        : 'w-2 bg-white/15'
                  }`}
                />
              ))}
            </div>
            <span className="text-[11px] font-mono font-semibold text-neutral-400 tabular-nums">
              {step}/4
            </span>
          </div>
        </div>

        {/* Tablet & Desktop 4-Step Obsidian Glass Bar */}
        <div className="hidden sm:flex ar-glass rounded-2xl px-6 py-3.5 items-center justify-between gap-2">
          {stepItems.map((item, idx) => {
            const active = step === item.num;
            const completed = step > item.num;
            const canJump = item.num < step;
            return (
              <React.Fragment key={item.num}>
                <button
                  type="button"
                  disabled={!canJump}
                  onClick={() => canJump && setStep(item.num)}
                  className={`flex items-center gap-2.5 whitespace-nowrap shrink-0 transition-colors ${
                    canJump ? 'cursor-pointer' : 'cursor-default'
                  }`}
                >
                  <span
                    className={`w-7 h-7 rounded-full text-xs font-bold flex items-center justify-center tabular-nums transition-all ${
                      active
                        ? 'bg-gradient-to-br from-[#FF7A2E] to-[#E04A00] text-white shadow-[0_4px_16px_rgba(255,92,0,0.5)]'
                        : completed
                          ? 'bg-white/15 text-white border border-white/20'
                          : 'bg-white/[0.05] text-neutral-500 border border-white/[0.06]'
                    }`}
                  >
                    {completed ? <Check className="w-3.5 h-3.5" /> : item.num}
                  </span>
                  <span
                    className={`text-xs sm:text-sm font-semibold ${
                      active
                        ? 'text-white'
                        : completed
                          ? 'text-neutral-200'
                          : 'text-neutral-500'
                    }`}
                  >
                    {item.label}
                  </span>
                </button>
                {idx < stepItems.length - 1 && (
                  <div
                    aria-hidden="true"
                    className={`flex-1 h-px max-w-[80px] ${
                      step > item.num ? 'bg-[#FF6B1A]/60' : 'bg-white/[0.09]'
                    }`}
                  />
                )}
              </React.Fragment>
            );
          })}
        </div>
      </nav>

      <AnimatePresence mode="wait">
        {/* ================================================================ */}
        {/* STEP 1: MOBILE-APP CHARTER COMMAND HUB (NO 3 BIG BOXES)          */}
        {/* ================================================================ */}
        {step === 1 && (
          <motion.section
            key="step-1"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.22 }}
            className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 items-stretch"
          >
            {/* Primary Interactive Charter Hub */}
            <div className="lg:col-span-7 ar-glass rounded-[26px] sm:rounded-[28px] p-4 sm:p-7 relative overflow-hidden space-y-4 sm:space-y-6">
              {/* Subtle inner warm light sheen */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-24 -right-24 w-64 h-64 rounded-full bg-[#FF5C00]/20 blur-3xl"
              />

              <div className="relative space-y-1.5">
                <h1 className="text-xl sm:text-3xl font-extrabold tracking-tight text-white leading-tight">
                  {language === 'es'
                    ? 'Alquiler Profesional de Autobuses y Autocares en Valencia'
                    : language === 'fr'
                      ? 'Location Professionnelle de Bus et d’Autocars à Valence'
                      : 'Professional Bus Hire & Coach Rental in Valencia'}
                </h1>
                <p className="text-xs sm:text-sm text-neutral-300 leading-relaxed max-w-xl">
                  {language === 'es'
                    ? 'Cuéntanos los detalles de tu viaje y recibe un presupuesto personalizado de alquiler de autocar en menos de 30 segundos.'
                    : language === 'fr'
                      ? 'Décrivez-nous votre trajet et recevez un devis personnalisé de location d’autocar sous 30 secondes.'
                      : 'Tell us about your journey and receive a personalized bus rental quotation within 30 seconds.'}
                </p>
              </div>

              {/* Segmented Service Mode Switcher */}
              <div
                role="tablist"
                aria-label={t.steps.tripType}
                className="relative grid grid-cols-3 gap-1 p-1 rounded-2xl bg-black/45 border border-white/[0.08]"
              >
                {serviceOptions.map((opt) => {
                  const isActive =
                    tripType === opt.tripTypeVal &&
                    (opt.tripTypeVal !== 'valencia_tour' || tourPackage === opt.tourPkgVal);
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => {
                        setTripType(opt.tripTypeVal);
                        if (opt.tourPkgVal) setTourPackage(opt.tourPkgVal);
                        setErrors({});
                        setRouteError(null);
                        if (opt.tripTypeVal === 'valencia_tour') setComputedRoute(null);
                      }}
                      className={`relative z-10 py-2 sm:py-2.5 px-1.5 sm:px-2 rounded-xl text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap text-center ${
                        isActive ? 'text-white' : 'text-neutral-400 hover:text-neutral-200'
                      }`}
                    >
                      {isActive && (
                        <motion.span
                          layoutId="frontServicePill"
                          transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                          className="absolute inset-0 -z-10 rounded-xl bg-gradient-to-r from-[#FF7526] to-[#E04A00] shadow-[0_6px_18px_-4px_rgba(255,92,0,0.65)]"
                        />
                      )}
                      <span className="sm:hidden">{opt.mobileTab}</span>
                      <span className="hidden sm:inline">{opt.shortLabel}</span>
                    </button>
                  );
                })}
              </div>

              {/* Visual Route Tracker Strip (Inspired by reference transit tracker) */}
              <div className="relative rounded-2xl bg-[#120C09]/90 border border-white/[0.08] px-3.5 py-3 sm:p-5 space-y-2.5 sm:space-y-3">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <div className="shrink-0">
                    <p className="text-[10px] sm:text-[11px] text-neutral-400 hidden sm:block">
                      {activeService.tag}
                    </p>
                    <p className="font-semibold text-white">
                      <span className="sm:hidden">{activeService.mobileOrigin}</span>
                      <span className="hidden sm:inline">{activeService.originHint}</span>
                    </p>
                  </div>

                  {/* Animated Dotted Route Line with Glowing Coach Node */}
                  <div className="flex-1 flex items-center justify-center px-2 sm:px-4 min-w-[76px]">
                    <div className="flex-1 border-t-2 border-dashed border-[#FF6B1A]/45" />
                    <div className="mx-2 w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-gradient-to-br from-[#FF7A2E] to-[#E04A00] text-white flex items-center justify-center shadow-[0_0_20px_rgba(255,92,0,0.55)] shrink-0 ar-route-pulse">
                      <activeService.Icon className="w-3.5 h-3.5 sm:w-4 sm:h-4" aria-hidden="true" />
                    </div>
                    <div className="flex-1 border-t-2 border-dashed border-white/20" />
                  </div>

                  <div className="text-right shrink-0">
                    <p className="text-[10px] sm:text-[11px] text-[#FF8A47] font-medium hidden sm:block">
                      {tripType === 'valencia_tour' ? t.form.tourPackage : 'Google Maps'}
                    </p>
                    <p className="font-semibold text-white">
                      <span className="sm:hidden">{activeService.mobileDest}</span>
                      <span className="hidden sm:inline">{activeService.destHint}</span>
                    </p>
                  </div>
                </div>

                {tripType === 'valencia_tour' && (
                  <div className="pt-2 border-t border-white/[0.07] flex flex-wrap items-center justify-between gap-2 text-xs text-neutral-300 tabular-nums">
                    <span>
                      {t.form.halfDayTitle} ({pricing.valenciaHalfDayDurationHours}h):{' '}
                      <strong className="text-white font-mono">
                        {formatEur(pricing.valenciaHalfDayPrice)}
                      </strong>
                    </span>
                    <span>
                      {t.form.fullDayTitle} ({pricing.valenciaFullDayDurationHours}h):{' '}
                      <strong className="text-white font-mono">
                        {formatEur(pricing.valenciaFullDayPrice)}
                      </strong>
                    </span>
                  </div>
                )}
              </div>

              {/* Slim Tactile Service List Rows (Replaces 3 big equal boxes) */}
              <div className="relative space-y-2 sm:space-y-2.5">
                {serviceOptions.map((opt) => {
                  const isActive =
                    tripType === opt.tripTypeVal &&
                    (opt.tripTypeVal !== 'valencia_tour' || tourPackage === opt.tourPkgVal);
                  const RowIcon = opt.Icon;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        setTripType(opt.tripTypeVal);
                        if (opt.tourPkgVal) setTourPackage(opt.tourPkgVal);
                        setErrors({});
                        setRouteError(null);
                        if (opt.tripTypeVal === 'valencia_tour') setComputedRoute(null);
                        setStep(2);
                        scrollToTopDirect();
                      }}
                      className={`group w-full text-left rounded-2xl px-3.5 py-2.5 sm:px-4 sm:py-3.5 border transition-all flex items-center justify-between gap-3 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6B1A] ${
                        isActive
                          ? 'bg-gradient-to-r from-[#FF5C00]/18 via-[#FF5C00]/8 to-transparent border-[#FF6B1A]/60 shadow-[0_8px_24px_-12px_rgba(255,92,0,0.45)]'
                          : 'bg-white/[0.03] border-white/[0.07] hover:bg-white/[0.06] hover:border-white/[0.14]'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className={`w-9 h-9 sm:w-10 sm:h-10 rounded-xl flex items-center justify-center shrink-0 transition-all ${
                            isActive
                              ? 'bg-gradient-to-br from-[#FF7A2E] to-[#E04A00] text-white shadow-[0_4px_14px_rgba(255,92,0,0.45)]'
                              : 'bg-white/[0.07] text-neutral-300 group-hover:text-white'
                          }`}
                        >
                          <RowIcon className="w-4 h-4" aria-hidden="true" />
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-sm sm:text-[15px] font-bold text-white truncate">
                              {opt.title}
                            </span>
                            <span className="hidden sm:inline text-[11px] text-[#FF8A47] font-medium truncate">
                              · {opt.tag}
                            </span>
                          </div>
                          <p className="text-[11px] sm:text-xs text-neutral-400 truncate mt-0.5">
                            {opt.subtitle}
                          </p>
                        </div>
                      </div>

                      <span
                        className={`w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center shrink-0 transition-all ${
                          isActive
                            ? 'bg-[#FF6B1A] text-white'
                            : 'bg-white/[0.05] text-neutral-400 group-hover:text-white'
                        }`}
                      >
                        <ChevronRight className="w-4 h-4" aria-hidden="true" />
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Primary Glowing Molten-Orange Action Button */}
              <button
                type="button"
                onClick={() => selectTripTypeAndAdvance(tripType)}
                className="relative w-full py-3 sm:py-3.5 px-6 rounded-2xl bg-gradient-to-r from-[#FF7A2E] via-[#FF5C00] to-[#E04A00] hover:brightness-110 active:scale-[0.99] text-white font-bold text-xs sm:text-sm tracking-wide shadow-[0_12px_32px_-8px_rgba(255,92,0,0.65)] transition-all flex items-center justify-center gap-2.5 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-white/80"
              >
                <span>
                  {language === 'es'
                    ? `SOLICITA TU PRESUPUESTO GRATIS — ${activeService.title}`
                    : language === 'fr'
                      ? `OBTENIR VOTRE DEVIS GRATUIT — ${activeService.title}`
                      : `GET YOUR FREE BUS HIRE QUOTE`}
                </span>
                <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
              </button>
            </div>

            {/* Right Interactive Owner-Managed Image Gallery */}
            <div className="lg:col-span-5">
              <ImageGalleryShowcase language={language} />
            </div>

            {/* Full-Width Valencia SEO Sections + All 8 Interactive Fleet Showcase Coaches */}
            <div className="lg:col-span-12">
              <ValenciaSeoSections
                language={language}
                vehicles={showcaseVehicles}
                seatsLabel={t.form.seats}
                onStartQuote={(preferredTripType) => {
                  selectTripTypeAndAdvance(preferredTripType ?? tripType);
                }}
                onSelectFleetVehicle={(vehicle) => {
                  setSelectedVehicleId(vehicle.id);
                  setPassengers((prev) => Math.min(typeof prev === 'number' ? prev : vehicle.seats, vehicle.seats));
                  scrollToTopDirect();
                  selectTripTypeAndAdvance(tripType);
                }}
              />
            </div>
          </motion.section>
        )}

        {/* ================================================================ */}
        {/* STEP 2: ROUTE, SCHEDULE & LIVE GOOGLE MAPS                       */}
        {/* ================================================================ */}
        {step === 2 && (
          <motion.section
            key="step-2"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2 }}
            className="space-y-5"
          >
            {/* Quick Service Switcher (Responsive 3-col grid on mobile — zero horizontal scrollbar) */}
            <div className="flex items-center justify-between gap-4">
              <div
                role="tablist"
                aria-label={t.steps.tripType}
                className="grid grid-cols-3 items-center gap-1 p-1 ar-glass rounded-2xl w-full sm:w-auto"
              >
                {serviceOptions.map((opt) => {
                  const isActive =
                    tripType === opt.tripTypeVal &&
                    (opt.tripTypeVal !== 'valencia_tour' || tourPackage === opt.tourPkgVal);
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => {
                        setTripType(opt.tripTypeVal);
                        if (opt.tourPkgVal) setTourPackage(opt.tourPkgVal);
                        setErrors({});
                        if (opt.tripTypeVal === 'valencia_tour') setComputedRoute(null);
                      }}
                      className={`px-2 sm:px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all whitespace-nowrap cursor-pointer text-center ${
                        isActive
                          ? 'bg-gradient-to-r from-[#FF7526] to-[#E04A00] text-white shadow-[0_4px_14px_-2px_rgba(255,92,0,0.5)]'
                          : 'text-neutral-300 hover:text-white'
                      }`}
                    >
                      <span className="sm:hidden">{opt.mobileTab}</span>
                      <span className="hidden sm:inline">{opt.shortLabel}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Left Form Card */}
              <div className="lg:col-span-6 ar-glass rounded-[26px] p-5 sm:p-7 space-y-5">
                {tripType === 'valencia_tour' ? (
                  <>
                    <div>
                      <p className="text-sm font-semibold text-white mb-3">
                        {t.form.tourPackage}
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                        <button
                          type="button"
                          onClick={() => setTourPackage('half_day')}
                          className={`text-left p-4 rounded-2xl border transition-all cursor-pointer ${
                            tourPackage === 'half_day'
                              ? 'border-[#FF6B1A] bg-[#FF5C00]/15 ring-1 ring-[#FF6B1A]/40'
                              : 'border-white/[0.1] hover:border-white/[0.22] bg-white/[0.04]'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-sm font-bold text-white">
                              {t.form.halfDayTitle}
                            </span>
                            {tourPackage === 'half_day' && (
                              <Check className="w-4 h-4 text-[#FF7A2E]" />
                            )}
                          </div>
                          <p className="mt-1.5 text-xs text-neutral-300 tabular-nums">
                            {pricing.valenciaHalfDayDurationHours} {t.form.hoursLabel} ·{' '}
                            <strong className="text-white font-mono">
                              {formatEur(pricing.valenciaHalfDayPrice)}
                            </strong>
                          </p>
                        </button>

                        <button
                          type="button"
                          onClick={() => setTourPackage('full_day')}
                          className={`text-left p-4 rounded-2xl border transition-all cursor-pointer ${
                            tourPackage === 'full_day'
                              ? 'border-[#FF6B1A] bg-[#FF5C00]/15 ring-1 ring-[#FF6B1A]/40'
                              : 'border-white/[0.1] hover:border-white/[0.22] bg-white/[0.04]'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-sm font-bold text-white">
                              {t.form.fullDayTitle}
                            </span>
                            {tourPackage === 'full_day' && (
                              <Check className="w-4 h-4 text-[#FF7A2E]" />
                            )}
                          </div>
                          <p className="mt-1.5 text-xs text-neutral-300 tabular-nums">
                            {pricing.valenciaFullDayDurationHours} {t.form.hoursLabel} ·{' '}
                            <strong className="text-white font-mono">
                              {formatEur(pricing.valenciaFullDayPrice)}
                            </strong>
                          </p>
                        </button>
                      </div>
                    </div>

                    <PlacesAddressInput
                      id="tour-start"
                      label={t.form.startingLocation}
                      placeholder={t.form.startingLocationPlaceholder}
                      value={departure}
                      onChange={setDeparture}
                      language={language}
                      regionBias="ES"
                      required
                      errorText={errors.departure}
                      retryLabel={t.form.retryRoute}
                    />

                    <PlacesAddressInput
                      id="tour-destination"
                      label={t.form.destination}
                      placeholder={t.form.destinationPlaceholder}
                      value={destination}
                      onChange={setDestination}
                      language={language}
                      regionBias="ES"
                      errorText={errors.destination}
                      retryLabel={t.form.retryRoute}
                    />
                  </>
                ) : (
                  <>
                    <PlacesAddressInput
                      id="departure-input"
                      label={t.form.departure}
                      placeholder={t.form.departurePlaceholder}
                      value={departure}
                      onChange={setDeparture}
                      language={language}
                      required
                      errorText={errors.departure}
                      retryLabel={t.form.retryRoute}
                    />

                    {stops.map((stop, idx) => (
                      <PlacesAddressInput
                        key={idx}
                        id={`stop-input-${idx}`}
                        label={`${t.form.stops} #${idx + 1}`}
                        placeholder={t.form.stopPlaceholder}
                        value={stop}
                        onChange={(ep) => updateStop(idx, ep)}
                        language={language}
                        onRemove={() => removeStop(idx)}
                        removeLabel={t.form.removeStop}
                        retryLabel={t.form.retryRoute}
                      />
                    ))}

                    {stops.length < 5 && (
                      <button
                        type="button"
                        onClick={addStop}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#FF7A2E] hover:text-[#FF9457] transition-colors cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>{t.form.addStop}</span>
                      </button>
                    )}

                    <PlacesAddressInput
                      id="destination-input"
                      label={t.form.destination}
                      placeholder={t.form.destinationPlaceholder}
                      value={destination}
                      onChange={setDestination}
                      language={language}
                      required
                      errorText={errors.destination}
                      retryLabel={t.form.retryRoute}
                    />
                  </>
                )}

                {/* Dates & Times */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-white/[0.08]">
                  <div>
                    <label
                      htmlFor="outbound-date"
                      className="block text-sm font-medium text-neutral-200 mb-1.5"
                    >
                      {tripType === 'valencia_tour' ? t.form.tourDate : t.form.outboundDate}
                      <span className="text-[#FF6B1A] ml-1">*</span>
                    </label>
                    <div className="relative">
                      <Calendar className="w-4 h-4 text-[#FF7A2E] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        id="outbound-date"
                        type="date"
                        value={outboundDate}
                        onChange={(e) => {
                          const val = e.target.value;
                          setOutboundDate(val);
                          if (returnDate < val) setReturnDate(val);
                        }}
                        className="ar-dark-input w-full pl-10 pr-3 py-2.5 text-sm text-white bg-white/[0.06] border border-white/[0.12] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF6B1A]/35 focus:border-[#FF6B1A]"
                      />
                    </div>
                    {errors.outboundDate && (
                      <p role="alert" className="mt-1 text-xs text-red-400">
                        {errors.outboundDate}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="outbound-time"
                      className="block text-sm font-medium text-neutral-200 mb-1.5"
                    >
                      {tripType === 'valencia_tour' ? t.form.tourStartTime : t.form.outboundTime}
                    </label>
                    <div className="relative">
                      <Clock className="w-4 h-4 text-[#FF7A2E] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        id="outbound-time"
                        type="time"
                        value={outboundTime}
                        onChange={(e) => setOutboundTime(e.target.value)}
                        className="ar-dark-input w-full pl-10 pr-3 py-2.5 text-sm text-white bg-white/[0.06] border border-white/[0.12] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF6B1A]/35 focus:border-[#FF6B1A]"
                      />
                    </div>
                  </div>
                </div>

                {tripType === 'return' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label
                        htmlFor="return-date"
                        className="block text-sm font-medium text-neutral-200 mb-1.5"
                      >
                        {t.form.returnDate}
                        <span className="text-[#FF6B1A] ml-1">*</span>
                      </label>
                      <div className="relative">
                        <Calendar className="w-4 h-4 text-[#FF7A2E] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          id="return-date"
                          type="date"
                          min={outboundDate}
                          value={returnDate}
                          onChange={(e) => setReturnDate(e.target.value)}
                          className="ar-dark-input w-full pl-10 pr-3 py-2.5 text-sm text-white bg-white/[0.06] border border-white/[0.12] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF6B1A]/35 focus:border-[#FF6B1A]"
                        />
                      </div>
                      {errors.returnDate && (
                        <p role="alert" className="mt-1 text-xs text-red-400">
                          {errors.returnDate}
                        </p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="return-time"
                        className="block text-sm font-medium text-neutral-200 mb-1.5"
                      >
                        {t.form.returnTime}
                      </label>
                      <div className="relative">
                        <Clock className="w-4 h-4 text-[#FF7A2E] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          id="return-time"
                          type="time"
                          value={returnTime}
                          onChange={(e) => setReturnTime(e.target.value)}
                          className="ar-dark-input w-full pl-10 pr-3 py-2.5 text-sm text-white bg-white/[0.06] border border-white/[0.12] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF6B1A]/35 focus:border-[#FF6B1A]"
                        />
                      </div>
                    </div>
                  </div>
                )}

                {tripType === 'return' && idleDays > 0 && (
                  <div className="p-3.5 rounded-2xl bg-[#FF5C00]/12 border border-[#FF6B1A]/35 text-xs text-neutral-200">
                    <p className="font-semibold text-white">
                      {t.form.idleDaysDetected}:{' '}
                      <span className="font-mono text-[#FF8A47]">{idleDays}</span>
                    </p>
                    <p className="text-neutral-300 mt-0.5">{t.form.idleDaysExplain}</p>
                  </div>
                )}

                {errors.route && (
                  <div
                    role="alert"
                    className="p-3.5 rounded-2xl bg-red-500/15 border border-red-500/35 text-xs font-medium text-red-200"
                  >
                    {errors.route}
                  </div>
                )}

                <div className="pt-3 flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-neutral-200 bg-white/[0.07] hover:bg-white/[0.12] border border-white/[0.1] rounded-xl transition-colors cursor-pointer"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    <span>{t.form.back}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleNext}
                    className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-gradient-to-r from-[#FF7526] to-[#E04A00] hover:brightness-110 rounded-xl shadow-[0_10px_24px_-6px_rgba(255,92,0,0.6)] transition-all cursor-pointer"
                  >
                    <span>{t.form.continue}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Right Map Preview */}
              <div className="lg:col-span-6 space-y-3.5">
                <RouteMapPreview
                  tripType={tripType}
                  origin={departure}
                  destination={destination}
                  stops={stops}
                  onRouteComputed={(res) => {
                    setComputedRoute(res);
                    if (res) {
                      setErrors((prev) => {
                        const copy = { ...prev };
                        delete copy.route;
                        return copy;
                      });
                    }
                  }}
                  onRouteError={setRouteError}
                  labels={{
                    calculatingRoute: t.form.calculatingRoute,
                    routeReady: t.form.routeReady,
                    routeErrorTitle: t.form.routeErrorTitle,
                    retryRoute: t.form.retryRoute,
                    enterAddressesPrompt: t.form.enterAddressesPrompt,
                    outboundDistance: t.form.outboundDistance,
                    returnDistance: t.form.returnDistance,
                    totalDistance: t.form.totalDistance,
                  }}
                />

                <p className="text-xs text-neutral-400 px-1">{t.form.quotationNotice}</p>
              </div>
            </div>
          </motion.section>
        )}

        {/* ================================================================ */}
        {/* STEP 3: PASSENGERS, LUGGAGE & COMPATIBLE BUS FLEET               */}
        {/* ================================================================ */}
        {step === 3 && (
          <motion.section
            key="step-3"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2 }}
            className="space-y-6"
          >
            {/* Passenger & Luggage Controls */}
            <div className="ar-glass rounded-[26px] p-5 sm:p-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label
                    htmlFor="passengers-count"
                    className="block text-sm font-semibold text-white mb-2"
                  >
                    {t.form.passengers}
                  </label>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      aria-label="Decrease passengers"
                      onClick={() => setPassengers((p) => Math.max(1, (typeof p === 'number' ? p : 1) - 1))}
                      className="w-11 h-11 rounded-xl bg-white/[0.06] border border-white/[0.12] text-white flex items-center justify-center hover:bg-white/[0.12] cursor-pointer"
                    >
                      <Minus className="w-4 h-4" />
                    </button>
                    <div className="relative flex-1 max-w-[140px]">
                      <Users className="w-4 h-4 text-[#FF7A2E] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        id="passengers-count"
                        type="number"
                        min={1}
                        max={maxFleetSeats}
                        value={passengers}
                        onChange={(e) => {
                          const val = e.target.value;
                          if (val === '') {
                            setPassengers('');
                          } else {
                            setPassengers(Math.max(1, Math.min(maxFleetSeats, Number(val) || 1)));
                          }
                        }}
                        className="w-full pl-10 pr-3 py-2.5 text-center font-mono font-semibold text-base text-white bg-white/[0.06] border border-white/[0.12] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF6B1A]/35 focus:border-[#FF6B1A]"
                      />
                    </div>
                    <button
                      type="button"
                      aria-label="Increase passengers"
                      onClick={() => setPassengers((p) => Math.min(maxFleetSeats, (typeof p === 'number' ? p : 0) + 1))}
                      className="w-11 h-11 rounded-xl bg-white/[0.06] border border-white/[0.12] text-white flex items-center justify-center hover:bg-white/[0.12] cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="luggage-count"
                    className="block text-sm font-semibold text-white mb-2"
                  >
                    {t.form.luggage}
                  </label>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      aria-label="Decrease luggage"
                      onClick={() => setLuggageCount((l) => Math.max(0, (typeof l === 'number' ? l : 1) - 1))}
                      className="w-11 h-11 rounded-xl bg-white/[0.06] border border-white/[0.12] text-white flex items-center justify-center hover:bg-white/[0.12] cursor-pointer"
                    >
                      <Minus className="w-4 h-4" />
                    </button>
                    <div className="relative flex-1 max-w-[140px]">
                      <Luggage className="w-4 h-4 text-[#FF7A2E] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        id="luggage-count"
                        type="number"
                        min={0}
                        max={300}
                        value={luggageCount}
                        onChange={(e) => {
                          const val = e.target.value;
                          if (val === '') {
                            setLuggageCount('');
                          } else {
                            setLuggageCount(Math.max(0, Math.min(300, Number(val) || 0)));
                          }
                        }}
                        className="w-full pl-10 pr-3 py-2.5 text-center font-mono font-semibold text-base text-white bg-white/[0.06] border border-white/[0.12] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF6B1A]/35 focus:border-[#FF6B1A]"
                      />
                    </div>
                    <button
                      type="button"
                      aria-label="Increase luggage"
                      onClick={() => setLuggageCount((l) => Math.min(300, (typeof l === 'number' ? l : 0) + 1))}
                      className="w-11 h-11 rounded-xl bg-white/[0.06] border border-white/[0.12] text-white flex items-center justify-center hover:bg-white/[0.12] cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="wheelchair-count"
                    className="block text-sm font-semibold text-white mb-2"
                  >
                    {language === 'es' ? 'Silla de ruedas plegable (+30% recargo)' : language === 'fr' ? 'Fauteuil roulant (+30% supp.)' : 'Wheelchair User (+30% surcharge)'}
                  </label>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      aria-label="Decrease wheelchairs"
                      onClick={() => setWheelchairCount((w) => Math.max(0, (typeof w === 'number' ? w : 1) - 1))}
                      className="w-11 h-11 rounded-xl bg-white/[0.06] border border-white/[0.12] text-white flex items-center justify-center hover:bg-white/[0.12] cursor-pointer"
                    >
                      <Minus className="w-4 h-4" />
                    </button>
                    <div className="relative flex-1 max-w-[140px]">
                      <Users className="w-4 h-4 text-[#FF7A2E] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        id="wheelchair-count"
                        type="number"
                        min={0}
                        max={50}
                        value={wheelchairCount}
                        onChange={(e) => {
                          const val = e.target.value;
                          setWheelchairCount(val === '' ? 0 : Math.max(0, Number(val) || 0));
                        }}
                        className="w-full pl-10 pr-3 py-2.5 text-center font-mono font-semibold text-base text-white bg-white/[0.06] border border-white/[0.12] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF6B1A]/35 focus:border-[#FF6B1A]"
                      />
                    </div>
                    <button
                      type="button"
                      aria-label="Increase wheelchairs"
                      onClick={() => setWheelchairCount((w) => (typeof w === 'number' ? w : 0) + 1)}
                      className="w-11 h-11 rounded-xl bg-white/[0.06] border border-white/[0.12] text-white flex items-center justify-center hover:bg-white/[0.12] cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="extra-suitcase-count"
                    className="block text-sm font-semibold text-white mb-2"
                  >
                    {language === 'es' ? 'Extra Maleta (€5 / u.)' : language === 'fr' ? 'Valise supplémentaire (€5)' : 'Extra Suitcase (€5 each)'}
                  </label>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      aria-label="Decrease extra suitcases"
                      onClick={() => setExtraSuitcaseCount((s) => Math.max(0, (typeof s === 'number' ? s : 1) - 1))}
                      className="w-11 h-11 rounded-xl bg-white/[0.06] border border-white/[0.12] text-white flex items-center justify-center hover:bg-white/[0.12] cursor-pointer"
                    >
                      <Minus className="w-4 h-4" />
                    </button>
                    <div className="relative flex-1 max-w-[140px]">
                      <Luggage className="w-4 h-4 text-[#FF7A2E] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        id="extra-suitcase-count"
                        type="number"
                        min={0}
                        max={100}
                        value={extraSuitcaseCount}
                        onChange={(e) => {
                          const val = e.target.value;
                          setExtraSuitcaseCount(val === '' ? 0 : Math.max(0, Number(val) || 0));
                        }}
                        className="w-full pl-10 pr-3 py-2.5 text-center font-mono font-semibold text-base text-white bg-white/[0.06] border border-white/[0.12] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF6B1A]/35 focus:border-[#FF6B1A]"
                      />
                    </div>
                    <button
                      type="button"
                      aria-label="Increase extra suitcases"
                      onClick={() => setExtraSuitcaseCount((s) => (typeof s === 'number' ? s : 0) + 1)}
                      className="w-11 h-11 rounded-xl bg-white/[0.06] border border-white/[0.12] text-white flex items-center justify-center hover:bg-white/[0.12] cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Fleet Selection */}
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-xl font-bold text-white">{t.form.busSelection}</h2>
                  <p className="text-sm text-neutral-300 mt-0.5">
                    {t.form.compatibleFleetNote} ({compatibleVehicles.length})
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-semibold text-neutral-200 bg-white/[0.07] hover:bg-white/[0.12] border border-white/[0.1] rounded-xl transition-colors cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>{t.form.back}</span>
                </button>
              </div>

              {errors.vehicle && (
                <div
                  role="alert"
                  className="p-3.5 rounded-2xl bg-red-500/15 border border-red-500/35 text-xs font-medium text-red-200"
                >
                  {errors.vehicle}
                </div>
              )}

              {compatibleVehicles.length === 0 ? (
                <div className="ar-glass rounded-3xl p-10 text-center space-y-3">
                  <Bus className="w-10 h-10 text-neutral-400 mx-auto" />
                  <p className="text-sm text-neutral-300 max-w-md mx-auto">
                    {t.form.noVehiclesMatch}
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                  {compatibleVehicles.map((vehicle) => (
                    <VehicleCard
                      key={vehicle.id}
                      vehicle={vehicle}
                      selected={selectedVehicle?.id === vehicle.id}
                      onSelect={(v) => {
                        setSelectedVehicleId(v.id);
                        setErrors((prev) => {
                          const copy = { ...prev };
                          delete copy.vehicle;
                          return copy;
                        });
                        scrollToTopDirect();
                        if (typeof passengers === 'number' && passengers >= 1) {
                          setStep(4);
                        }
                      }}
                      t={t}
                    />
                  ))}
                </div>
              )}
            </div>
          </motion.section>
        )}

        {/* ================================================================ */}
        {/* STEP 4: CUSTOMER CONTACT DETAILS & SUBMIT                        */}
        {/* ================================================================ */}
        {step === 4 && (
          <motion.section
            key="step-4"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2 }}
            className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start"
          >
            <form
              onSubmit={handleSubmit}
              className="lg:col-span-7 ar-glass rounded-[26px] p-6 sm:p-7 space-y-5"
            >
              <div>
                <h2 className="text-xl font-bold text-white">{t.steps.details}</h2>
                <p className="text-sm text-neutral-300 mt-1">{t.form.quotationNotice}</p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label
                    htmlFor="customer-name"
                    className="block text-sm font-medium text-neutral-200 mb-1.5"
                  >
                    {t.form.fullName}
                    <span className="text-[#FF6B1A] ml-1">*</span>
                  </label>
                  <input
                    id="customer-name"
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder={t.form.fullNamePlaceholder}
                    className={`w-full px-3.5 py-2.5 text-sm text-white placeholder:text-neutral-500 bg-white/[0.06] border rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF6B1A]/35 focus:border-[#FF6B1A] ${
                      errors.fullName ? 'border-red-500/70' : 'border-white/[0.12]'
                    }`}
                  />
                  {errors.fullName && (
                    <p role="alert" className="mt-1 text-xs text-red-400">
                      {errors.fullName}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="customer-email"
                    className="block text-sm font-medium text-neutral-200 mb-1.5"
                  >
                    {t.form.email}
                    <span className="text-[#FF6B1A] ml-1">*</span>
                  </label>
                  <input
                    id="customer-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder={t.form.emailPlaceholder}
                    className={`w-full px-3.5 py-2.5 text-sm text-white placeholder:text-neutral-500 bg-white/[0.06] border rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF6B1A]/35 focus:border-[#FF6B1A] ${
                      errors.email ? 'border-red-500/70' : 'border-white/[0.12]'
                    }`}
                  />
                  {errors.email && (
                    <p role="alert" className="mt-1 text-xs text-red-400">
                      {errors.email}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="customer-phone"
                    className="block text-sm font-medium text-neutral-200 mb-1.5"
                  >
                    {t.form.phone}
                    <span className="text-[#FF6B1A] ml-1">*</span>
                  </label>
                  <input
                    id="customer-phone"
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder={t.form.phonePlaceholder}
                    className={`w-full px-3.5 py-2.5 text-sm text-white placeholder:text-neutral-500 bg-white/[0.06] border rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF6B1A]/35 focus:border-[#FF6B1A] ${
                      errors.phone ? 'border-red-500/70' : 'border-white/[0.12]'
                    }`}
                  />
                  {errors.phone && (
                    <p role="alert" className="mt-1 text-xs text-red-400">
                      {errors.phone}
                    </p>
                  )}
                </div>

                <div className="sm:col-span-2">
                  <label
                    htmlFor="customer-company"
                    className="block text-sm font-medium text-neutral-200 mb-1.5"
                  >
                    {t.form.company}
                  </label>
                  <input
                    id="customer-company"
                    type="text"
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    placeholder={t.form.companyPlaceholder}
                    className="w-full px-3.5 py-2.5 text-sm text-white placeholder:text-neutral-500 bg-white/[0.06] border border-white/[0.12] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF6B1A]/35 focus:border-[#FF6B1A]"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label
                    htmlFor="customer-comments"
                    className="block text-sm font-medium text-neutral-200 mb-1.5"
                  >
                    {t.form.comments}
                  </label>
                  <textarea
                    id="customer-comments"
                    rows={3}
                    value={comments}
                    onChange={(e) => setComments(e.target.value)}
                    placeholder={t.form.commentsPlaceholder}
                    className="w-full px-3.5 py-2.5 text-sm text-white placeholder:text-neutral-500 bg-white/[0.06] border border-white/[0.12] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF6B1A]/35 focus:border-[#FF6B1A]"
                  />
                </div>
              </div>

              {submitError && (
                <div
                  role="alert"
                  className="p-3.5 rounded-2xl bg-red-500/15 border border-red-500/35 text-xs font-medium text-red-200"
                >
                  {submitError}
                </div>
              )}

              <div className="pt-2 flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => setStep(3)}
                  className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-neutral-200 bg-white/[0.07] hover:bg-white/[0.12] border border-white/[0.1] rounded-xl transition-colors cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>{t.form.back}</span>
                </button>

                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-gradient-to-r from-[#FF7526] to-[#E04A00] hover:brightness-110 disabled:opacity-60 rounded-xl shadow-[0_10px_24px_-6px_rgba(255,92,0,0.6)] transition-all cursor-pointer"
                >
                  {submitting ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Send className="w-4 h-4" />
                  )}
                  <span>{submitting ? t.form.submitting : t.form.generateQuotation}</span>
                </button>
              </div>
            </form>

            {/* Trip Summary Sidebar (Intentionally omits complete price calculation breakdown) */}
            <aside className="lg:col-span-5 ar-glass rounded-[26px] p-6 space-y-5">
              <div className="pb-4 border-b border-white/[0.08]">
                <p className="text-xs font-semibold text-[#FF7A2E]">
                  {tripType === 'one_way'
                    ? t.tripTypes.oneWay.title
                    : tripType === 'return'
                      ? t.tripTypes.returnTrip.title
                      : t.tripTypes.valenciaTour.title}
                </p>
                <h3 className="text-lg font-bold text-white mt-1">{selectedVehicle?.name}</h3>
                {selectedVehicle && (
                  <p className="text-xs text-neutral-400 mt-0.5">
                    {selectedVehicle.category} · {selectedVehicle.seats} {t.form.seats}
                  </p>
                )}
              </div>

              <dl className="space-y-3 text-sm">
                <div className="flex justify-between gap-4">
                  <dt className="text-neutral-400 shrink-0">{t.form.departure}</dt>
                  <dd className="font-medium text-white text-right">{departure.address}</dd>
                </div>

                {(tripType !== 'valencia_tour' || destination.address.trim()) && (
                  <div className="flex justify-between gap-4">
                    <dt className="text-neutral-400 shrink-0">{t.form.destination}</dt>
                    <dd className="font-medium text-white text-right">
                      {destination.address.trim() || 'Valencia City Tour'}
                    </dd>
                  </div>
                )}

                {stops.filter((s) => s.address.trim()).length > 0 && (
                  <div className="flex justify-between gap-4">
                    <dt className="text-neutral-400 shrink-0">{t.form.stops}</dt>
                    <dd className="font-medium text-white text-right">
                      {stops
                        .map((s) => s.address.trim())
                        .filter(Boolean)
                        .join(' → ')}
                    </dd>
                  </div>
                )}

                <div className="flex justify-between gap-4">
                  <dt className="text-neutral-400 shrink-0">{t.form.outboundDate}</dt>
                  <dd className="font-mono text-white text-right tabular-nums">
                    {outboundDate} · {outboundTime}
                  </dd>
                </div>

                {tripType === 'return' && (
                  <div className="flex justify-between gap-4">
                    <dt className="text-neutral-400 shrink-0">{t.form.returnDate}</dt>
                    <dd className="font-mono text-white text-right tabular-nums">
                      {returnDate} · {returnTime}
                    </dd>
                  </div>
                )}

                {tripType === 'valencia_tour' ? (
                  <div className="flex justify-between gap-4">
                    <dt className="text-neutral-400 shrink-0">{t.form.tourPackage}</dt>
                    <dd className="font-medium text-white text-right">
                      {tourPackage === 'full_day'
                        ? `${t.form.fullDayTitle} (${pricing.valenciaFullDayDurationHours}h)`
                        : `${t.form.halfDayTitle} (${pricing.valenciaHalfDayDurationHours}h)`}
                    </dd>
                  </div>
                ) : (
                  computedRoute && (
                    <div className="flex justify-between gap-4">
                      <dt className="text-neutral-400 shrink-0">{t.form.estimatedDistance}</dt>
                      <dd className="font-mono font-semibold text-[#FF7A2E] text-right tabular-nums">
                        {computedRoute.totalKm.toFixed(1)} km
                      </dd>
                    </div>
                  )
                )}

                <div className="flex justify-between gap-4">
                  <dt className="text-neutral-400 shrink-0">
                    {t.form.passengers} / {t.form.luggage}
                  </dt>
                  <dd className="font-mono text-white text-right tabular-nums">
                    {passengers} / {luggageCount}
                  </dd>
                </div>
              </dl>

              <div className="p-3.5 rounded-2xl bg-white/[0.04] border border-white/[0.08] text-xs text-neutral-300 leading-relaxed">
                {t.form.quotationNotice}
              </div>
            </aside>
          </motion.section>
        )}
      </AnimatePresence>

      {/* Mobile Floating Frosted-Glass Bottom Navigation Dock */}
      <nav
        aria-label="Booking steps"
        className="md:hidden fixed bottom-[max(1rem,env(safe-area-inset-bottom))] left-1/2 -translate-x-1/2 z-50 ar-dock rounded-full px-3 py-2 flex items-center gap-2 max-w-[calc(100vw-20px)] shadow-[0_16px_40px_rgba(0,0,0,0.85),0_0_24px_rgba(255,92,0,0.3)] border border-white/25"
      >
        {stepItems.map((item) => {
          const active = step === item.num;
          const completed = step > item.num;
          const canJump = item.num < step;
          const DockIcon = item.Icon;
          return (
            <button
              key={item.num}
              type="button"
              disabled={!canJump && !active}
              aria-label={`Step ${item.num}: ${item.label}`}
              aria-current={active ? 'step' : undefined}
              onClick={() => {
                if (canJump) {
                  setStep(item.num);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }
              }}
              className={`w-11 h-11 rounded-full flex items-center justify-center shrink-0 transition-all ${
                active
                  ? 'bg-gradient-to-br from-[#FF7A2E] to-[#E04A00] text-white shadow-[0_6px_22px_rgba(255,92,0,0.6)]'
                  : completed
                    ? 'bg-white/[0.12] text-white hover:bg-white/[0.2] cursor-pointer'
                    : 'bg-white/[0.05] text-neutral-500 cursor-default'
              }`}
            >
              {completed ? (
                <Check className="w-4 h-4" aria-hidden="true" />
              ) : (
                <DockIcon className="w-4 h-4" aria-hidden="true" />
              )}
            </button>
          );
        })}
        <span aria-hidden="true" className="w-px h-6 bg-white/[0.12] mx-0.5 shrink-0" />
        <a
          href={buildWhatsAppUrl({})}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Contact AUTOCARES REHENE on WhatsApp"
          className="w-11 h-11 rounded-full bg-[#25D366] hover:bg-[#1FB858] text-white flex items-center justify-center shrink-0 shadow-[0_4px_14px_rgba(37,211,102,0.4)] transition-transform active:scale-95"
        >
          <MessageCircle className="w-5 h-5 fill-current" aria-hidden="true" />
        </a>
      </nav>
    </div>
  );
};
