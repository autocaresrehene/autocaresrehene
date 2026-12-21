import React, { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { APIProvider } from '@vis.gl/react-google-maps';
import { AlertTriangle, Loader2, RefreshCw } from 'lucide-react';
import { BookingEngine } from './components/booking/BookingEngine';
import { CustomerHeader } from './components/layout/CustomerHeader';
import { MinimalFooter } from './components/layout/MinimalFooter';
import type { OwnerAuthSession } from './components/owner/OwnerAuthScreen';
import { detectInitialLanguage, translations } from './i18n/translations';
import type {
  AvailabilityBlock,
  Language,
  PricingSettings,
  Vehicle,
} from './types/booking';
import { buildSeoMetadata, buildStructuredDataGraph } from './utils/seo';

import { OwnerDashboard } from './components/owner/OwnerDashboard';
import { QuotationResultsView } from './components/quotation/QuotationResultsView';
import { CheckoutPage } from './components/payments/CheckoutPage';
import {
  BookingConfirmationPage,
  PaymentCancelledPage,
  PaymentFailedPage,
  PaymentPendingPage,
  PaymentProcessingPage,
  PaymentSuccessPage,
} from './components/payments/PaymentStatusPages';

type AppRoute =
  | { view: 'booking' }
  | { view: 'quotation'; reference: string }
  | { view: 'owner' }
  | { view: 'checkout'; reference: string }
  | { view: 'payment-processing' }
  | { view: 'payment-success' }
  | { view: 'payment-failed' }
  | { view: 'payment-cancelled' }
  | { view: 'payment-pending' }
  | { view: 'booking-confirmation' };

function parseRoute(pathname: string, search = ''): AppRoute {
  const clean = pathname.replace(/\/+$/, '') || '/';
  const params = new URLSearchParams(search);
  const refParam = params.get('ref') || '';

  if (clean === '/owner' || clean.startsWith('/owner/')) {
    return { view: 'owner' };
  }
  if (clean === '/checkout') {
    return { view: 'checkout', reference: refParam };
  }
  if (clean === '/payment-processing') {
    return { view: 'payment-processing' };
  }
  if (clean === '/payment-success') {
    return { view: 'payment-success' };
  }
  if (clean === '/payment-failed') {
    return { view: 'payment-failed' };
  }
  if (clean === '/payment-cancelled') {
    return { view: 'payment-cancelled' };
  }
  if (clean === '/payment-pending') {
    return { view: 'payment-pending' };
  }
  if (clean === '/booking-confirmation') {
    return { view: 'booking-confirmation' };
  }
  const quoteMatch = clean.match(/^\/quotation\/([^/]+)$/);
  if (quoteMatch) {
    return { view: 'quotation', reference: decodeURIComponent(quoteMatch[1]) };
  }
  return { view: 'booking' };
}

interface BootstrapState {
  pricing: PricingSettings;
  vehicles: Vehicle[];
  availabilityBlocks: AvailabilityBlock[];
}

function upsertMeta(attr: 'name' | 'property', key: string, value: string) {
  let el = document.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', value);
}

class QuotationErrorBoundary extends React.Component<
  { children: React.ReactNode; onReset: () => void },
  { hasError: boolean; errorMessage: string }
> {
  state = { hasError: false, errorMessage: '' };
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, errorMessage: error.message || 'Rendering error' };
  }
  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error('QuotationErrorBoundary caught:', error, info);
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="max-w-xl mx-auto px-4 py-28 text-center">
          <div className="ar-glass rounded-3xl p-8 space-y-4">
            <h2 className="text-xl font-bold text-white">Unable to display quotation</h2>
            <p className="text-xs text-neutral-300 font-mono">{this.state.errorMessage}</p>
            <button
              type="button"
              onClick={this.props.onReset}
              className="px-5 py-2.5 text-sm font-semibold text-white bg-gradient-to-r from-[#FF7526] to-[#E04A00] rounded-xl cursor-pointer"
            >
              Back to Home / Book Another
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function App() {
  const [route, setRoute] = useState<AppRoute>(() =>
    parseRoute(
      typeof window !== 'undefined' ? window.location.pathname : '/',
      typeof window !== 'undefined' ? window.location.search : ''
    )
  );
  const [language, setLanguage] = useState<Language>(() => detectInitialLanguage());
  const initialMapsLanguageRef = useRef<Language>(language);

  const [bootstrap, setBootstrap] = useState<BootstrapState | null>(null);
  const [loadingBootstrap, setLoadingBootstrap] = useState<boolean>(true);
  const [bootstrapError, setBootstrapError] = useState<string | null>(null);

  const [ownerSession, setOwnerSession] = useState<OwnerAuthSession | null>(() => {
    try {
      const saved = localStorage.getItem('autocares_owner_session');
      if (saved) return JSON.parse(saved);
    } catch {}
    return null;
  });

  const handleOwnerSessionChange = (session: OwnerAuthSession | null) => {
    setOwnerSession(session);
    try {
      if (session) {
        localStorage.setItem('autocares_owner_session', JSON.stringify(session));
      } else {
        localStorage.removeItem('autocares_owner_session');
      }
    } catch {}
  };

  // Top-level Google Maps Demo Key quota state (persists across child unmounts)
  const [gmpQuotaExceeded, setGmpQuotaExceeded] = useState<boolean>(false);

  useEffect(() => {
    const handleQuota = () => setGmpQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', handleQuota);
    return () => window.removeEventListener('gmp-quota-exceeded', handleQuota);
  }, []);

  useEffect(() => {
    const handlePopState = () => {
      setRoute(parseRoute(window.location.pathname, window.location.search));
      window.scrollTo({ top: 0, behavior: 'auto' });
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const navigate = useCallback((path: string) => {
    const current = `${window.location.pathname}${window.location.search}`;
    if (current !== path) {
      window.history.pushState({}, '', path);
    }
    const qIdx = path.indexOf('?');
    const pathname = qIdx >= 0 ? path.slice(0, qIdx) : path;
    const search = qIdx >= 0 ? path.slice(qIdx) : '';
    setRoute(parseRoute(pathname, search));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const navigateToSection = useCallback((sectionId: string) => {
    const scrollTarget = () => {
      const target = document.getElementById(sectionId);
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      } else {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    };

    if (window.location.pathname !== '/') {
      window.history.pushState({}, '', `/#${sectionId}`);
      setRoute({ view: 'booking' });
      window.setTimeout(scrollTarget, 120);
    } else {
      scrollTarget();
    }
  }, []);

  const handleLanguageChange = useCallback((next: Language) => {
    setLanguage(next);
    try {
      window.localStorage.setItem('ar_lang', next);
    } catch {
      // Ignore storage restrictions
    }
    document.documentElement.lang = next;
  }, []);

  // Sync dynamic SEO tags, canonical URL, Open Graph, Twitter Card, and Schema.org JSON-LD
  useEffect(() => {
    document.documentElement.lang = language;
    const seo = buildSeoMetadata(
      language,
      route.view,
      route.view === 'quotation' || route.view === 'checkout' ? route.reference : undefined
    );
    document.title = seo.title;
    upsertMeta('name', 'description', seo.description);
    upsertMeta('name', 'robots', seo.robots);
    upsertMeta('property', 'og:title', seo.title);
    upsertMeta('property', 'og:description', seo.description);
    upsertMeta('name', 'twitter:title', seo.title);
    upsertMeta('name', 'twitter:description', seo.description);

    const canonicalUrl = `${window.location.origin}${window.location.pathname}`;
    upsertMeta('property', 'og:url', canonicalUrl);
    let canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.rel = 'canonical';
      document.head.appendChild(canonical);
    }
    canonical.href = canonicalUrl;

    const ldScript = document.getElementById('ar-structured-data');
    if (ldScript && route.view === 'booking') {
      ldScript.textContent = JSON.stringify(
        buildStructuredDataGraph(window.location.origin, language)
      );
    }
  }, [language, route]);

  const fetchBootstrap = useCallback(async () => {
    setBootstrapError(null);
    try {
      const res = await fetch('/api/bootstrap');
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Unable to load fleet and pricing data.');
      }
      setBootstrap({
        pricing: data.pricing,
        vehicles: data.vehicles,
        availabilityBlocks: data.availabilityBlocks || [],
      });
    } catch (err) {
      // Resilient fallback so app never shows database error on cold starts
      setBootstrap({
        pricing: {
          id: 1,
          oneWayRatePerKm: 3.0,
          returnRatePerKm: 1.5,
          defaultDowntimeFee: 400.0,
          downtimePricingMode: 'fixed',
          valenciaHalfDayDurationHours: 5,
          valenciaHalfDayPrice: 500.0,
          valenciaFullDayDurationHours: 10,
          valenciaFullDayPrice: 1000.0,
          depotEnabled: true,
          depotAddress: 'Parking - Valencia',
          depotLat: 39.440861,
          depotLng: -0.424505,
          oneWayDeadheadOutbound: true,
          oneWayDeadheadReturn: false,
          returnDeadheadOutbound: true,
          returnDeadheadReturn: false,
        },
        vehicles: [
          {
            id: 1,
            name: 'VIP 40 Places',
            category: 'VIP Coach',
            seats: 40,
            luggageCapacity: 45,
            transmission: 'Automatic',
            doors: 2,
            description: 'Ultra-luxury VIP executive coach with leather reclining seats, panoramic double-glazing, onboard WC, and Wi-Fi.',
            features: ['Wi-Fi', 'AC', 'WC', 'Leather Recliners', 'USB Power'],
            mainPhoto: '/assets/fleet/vip-40.webp',
            photos: ['/assets/fleet/vip-40.webp'],
            downtimeFee: 450,
            pricingMode: 'per_km',
            oneWayRatePerKm: null,
            returnRatePerKm: null,
            hourlyRate: null,
            mixedHourlyRate: null,
            mixedKmRate: null,
            downtimePricingMode: null,
            wheelchairSurchargePercent: 30,
            wheelchairSurchargeBase: 'base_only',
            extraSuitcaseFee: 5,
            marginPercent: 0,
            vatPercent: 0,
            tollsAndParking: 0,
            observatorioTier: '39_55',
            observatorioScenario: 'media',
            enabled: true,
            sortOrder: 1,
          },
          {
            id: 2,
            name: 'MAN 59 Pax',
            category: 'Standard Coach',
            seats: 59,
            luggageCapacity: 60,
            transmission: 'Automatic',
            doors: 2,
            description: 'Spacious high-capacity MAN touring coach ideal for large group transfers, airport runs, and excursions.',
            features: ['Wi-Fi', 'AC', 'Reclining Seats', 'PA System'],
            mainPhoto: '/assets/fleet/man-59.webp',
            photos: ['/assets/fleet/man-59.webp'],
            downtimeFee: 400,
            pricingMode: 'per_km',
            oneWayRatePerKm: null,
            returnRatePerKm: null,
            hourlyRate: null,
            mixedHourlyRate: null,
            mixedKmRate: null,
            downtimePricingMode: null,
            wheelchairSurchargePercent: 30,
            wheelchairSurchargeBase: 'base_only',
            extraSuitcaseFee: 5,
            marginPercent: 0,
            vatPercent: 0,
            tollsAndParking: 0,
            observatorioTier: 'over_55',
            observatorioScenario: 'media',
            enabled: true,
            sortOrder: 2,
          },
          {
            id: 3,
            name: 'Double Decker 89 Pax',
            category: 'Double Decker',
            seats: 89,
            luggageCapacity: 80,
            transmission: 'Automatic',
            doors: 2,
            description: 'Massive double-deck coach designed for school trips, large tours, and high-capacity events.',
            features: ['Wi-Fi', 'AC', 'Panoramic Windows', 'WC'],
            mainPhoto: '/assets/fleet/double-decker-89.webp',
            photos: ['/assets/fleet/double-decker-89.webp'],
            downtimeFee: 550,
            pricingMode: 'per_km',
            oneWayRatePerKm: null,
            returnRatePerKm: null,
            hourlyRate: null,
            mixedHourlyRate: null,
            mixedKmRate: null,
            downtimePricingMode: null,
            wheelchairSurchargePercent: 30,
            wheelchairSurchargeBase: 'base_only',
            extraSuitcaseFee: 5,
            marginPercent: 0,
            vatPercent: 0,
            tollsAndParking: 0,
            observatorioTier: 'over_55',
            observatorioScenario: 'media',
            enabled: true,
            sortOrder: 3,
          },
          {
            id: 4,
            name: 'Ayats 93 Pax',
            category: 'Mega Coach',
            seats: 93,
            luggageCapacity: 90,
            transmission: 'Automatic',
            doors: 2,
            description: 'The largest touring coach in our fleet, offering maximum passenger capacity with premium comfort.',
            features: ['Wi-Fi', 'AC', 'Microphone', 'Reclining Seats'],
            mainPhoto: '/assets/fleet/ayats-93.avif',
            photos: ['/assets/fleet/ayats-93.avif'],
            downtimeFee: 600,
            pricingMode: 'per_km',
            oneWayRatePerKm: null,
            returnRatePerKm: null,
            hourlyRate: null,
            mixedHourlyRate: null,
            mixedKmRate: null,
            downtimePricingMode: null,
            wheelchairSurchargePercent: 30,
            wheelchairSurchargeBase: 'base_only',
            extraSuitcaseFee: 5,
            marginPercent: 0,
            vatPercent: 0,
            tollsAndParking: 0,
            observatorioTier: 'over_55',
            observatorioScenario: 'media',
            enabled: true,
            sortOrder: 4,
          },
          {
            id: 5,
            name: 'Mercedes VIP 49',
            category: 'VIP Coach',
            seats: 49,
            luggageCapacity: 50,
            transmission: 'Automatic',
            doors: 2,
            description: 'First-class Mercedes-Benz executive coach for corporate delegations and luxury tours.',
            features: ['Wi-Fi', 'AC', 'Leather Seats', 'Tables', 'USB'],
            mainPhoto: '/assets/fleet/vip-49.avif',
            photos: ['/assets/fleet/vip-49.avif'],
            downtimeFee: 500,
            pricingMode: 'per_km',
            oneWayRatePerKm: null,
            returnRatePerKm: null,
            hourlyRate: null,
            mixedHourlyRate: null,
            mixedKmRate: null,
            downtimePricingMode: null,
            wheelchairSurchargePercent: 30,
            wheelchairSurchargeBase: 'base_only',
            extraSuitcaseFee: 5,
            marginPercent: 0,
            vatPercent: 0,
            tollsAndParking: 0,
            observatorioTier: '39_55',
            observatorioScenario: 'media',
            enabled: true,
            sortOrder: 5,
          },
          {
            id: 6,
            name: 'MAN 53 Pax',
            category: 'Touring Coach',
            seats: 53,
            luggageCapacity: 55,
            transmission: 'Automatic',
            doors: 2,
            description: 'Reliable and comfortable touring coach for medium-to-large group excursions across Europe.',
            features: ['Wi-Fi', 'AC', 'Reclining Seats', 'Audio System'],
            mainPhoto: '/assets/fleet/man-53.webp',
            photos: ['/assets/fleet/man-53.webp'],
            downtimeFee: 380,
            pricingMode: 'per_km',
            oneWayRatePerKm: null,
            returnRatePerKm: null,
            hourlyRate: null,
            mixedHourlyRate: null,
            mixedKmRate: null,
            downtimePricingMode: null,
            wheelchairSurchargePercent: 30,
            wheelchairSurchargeBase: 'base_only',
            extraSuitcaseFee: 5,
            marginPercent: 0,
            vatPercent: 0,
            tollsAndParking: 0,
            observatorioTier: '39_55',
            observatorioScenario: 'media',
            enabled: true,
            sortOrder: 6,
          },
          {
            id: 7,
            name: 'Double Decker 77 Pax',
            category: 'Double Decker',
            seats: 77,
            luggageCapacity: 70,
            transmission: 'Automatic',
            doors: 2,
            description: 'Spacious double-decker coach with excellent visibility for sightseeing tours and group travel.',
            features: ['Wi-Fi', 'AC', 'Panoramic View', 'Microphone'],
            mainPhoto: '/assets/fleet/double-decker-77.webp',
            photos: ['/assets/fleet/double-decker-77.webp'],
            downtimeFee: 500,
            pricingMode: 'per_km',
            oneWayRatePerKm: null,
            returnRatePerKm: null,
            hourlyRate: null,
            mixedHourlyRate: null,
            mixedKmRate: null,
            downtimePricingMode: null,
            wheelchairSurchargePercent: 30,
            wheelchairSurchargeBase: 'base_only',
            extraSuitcaseFee: 5,
            marginPercent: 0,
            vatPercent: 0,
            tollsAndParking: 0,
            observatorioTier: 'over_55',
            observatorioScenario: 'media',
            enabled: true,
            sortOrder: 7,
          },
          {
            id: 8,
            name: 'MAN 63 Pax',
            category: 'Touring Coach',
            seats: 63,
            luggageCapacity: 65,
            transmission: 'Automatic',
            doors: 2,
            description: 'Extended capacity MAN coach built for long-distance group transfers and multi-day tours.',
            features: ['Wi-Fi', 'AC', 'Reclining Seats', 'WC'],
            mainPhoto: '/assets/fleet/man-63.webp',
            photos: ['/assets/fleet/man-63.webp'],
            downtimeFee: 420,
            pricingMode: 'per_km',
            oneWayRatePerKm: null,
            returnRatePerKm: null,
            hourlyRate: null,
            mixedHourlyRate: null,
            mixedKmRate: null,
            downtimePricingMode: null,
            wheelchairSurchargePercent: 30,
            wheelchairSurchargeBase: 'base_only',
            extraSuitcaseFee: 5,
            marginPercent: 0,
            vatPercent: 0,
            tollsAndParking: 0,
            observatorioTier: 'over_55',
            observatorioScenario: 'media',
            enabled: true,
            sortOrder: 8,
          },
        ],
        availabilityBlocks: [],
      });
    } finally {
      setLoadingBootstrap(false);
    }
  }, []);

  useEffect(() => {
    void fetchBootstrap();
  }, [fetchBootstrap]);

  const t = useMemo(() => translations[language], [language]);
  const mapsApiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '';

  const quotaBanner = gmpQuotaExceeded ? (
    <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
      <span>
        Google Maps Platform quota reached. If you are the app owner, visit{' '}
        <a
          href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
          target="_blank"
          rel="noopener noreferrer"
          className="underline font-semibold text-amber-950 hover:text-amber-800"
        >
          maps developer site
        </a>{' '}
        for instructions to update your account.
      </span>
    </div>
  ) : null;

  if (route.view === 'owner') {
    return (
      <div className="min-h-screen bg-[#F6F7F9] text-[#0D0D0F]">
        {quotaBanner}
        <Suspense
          fallback={
            <div className="min-h-screen flex items-center justify-center gap-3 text-sm text-neutral-600">
              <Loader2 className="w-5 h-5 animate-spin text-[#FF5C00]" aria-hidden="true" />
              <span>Loading Owner Portal...</span>
            </div>
          }
        >
          <OwnerDashboard
            language={language}
            onLanguageChange={handleLanguageChange}
            t={t}
            session={ownerSession}
            onSessionChange={handleOwnerSessionChange}
            onBackToBooking={() => navigate('/')}
            onPublicDataChanged={fetchBootstrap}
          />
        </Suspense>
      </div>
    );
  }

  if (route.view === 'checkout') {
    return (
      <CheckoutPage
        reference={route.reference}
        language={language}
        onNavigate={navigate}
      />
    );
  }
  if (route.view === 'payment-processing') {
    return <PaymentProcessingPage language={language} onNavigate={navigate} />;
  }
  if (route.view === 'payment-success') {
    return <PaymentSuccessPage language={language} onNavigate={navigate} />;
  }
  if (route.view === 'payment-failed') {
    return <PaymentFailedPage language={language} onNavigate={navigate} />;
  }
  if (route.view === 'payment-cancelled') {
    return <PaymentCancelledPage language={language} onNavigate={navigate} />;
  }
  if (route.view === 'payment-pending') {
    return <PaymentPendingPage language={language} onNavigate={navigate} />;
  }
  if (route.view === 'booking-confirmation') {
    return <BookingConfirmationPage language={language} onNavigate={navigate} />;
  }

  return (
    <APIProvider
      apiKey={mapsApiKey}
      language={initialMapsLanguageRef.current}
      region="ES"
    >
      <div className="relative min-h-screen flex flex-col bg-[#0A0706] text-white overflow-x-clip">
        {/* Animated Ambient Warm Orange / Obsidian Background Color Layer */}
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 overflow-hidden z-0"
        >
          <div
            className="ar-orb-a absolute -top-28 -right-24 w-[420px] h-[420px] sm:w-[580px] sm:h-[580px] rounded-full blur-[115px]"
            style={{
              background:
                'radial-gradient(circle, rgba(255, 98, 18, 0.34) 0%, rgba(196, 62, 0, 0.14) 50%, transparent 74%)',
            }}
          />
          <div
            className="ar-orb-b absolute top-[32%] -left-32 w-[380px] h-[380px] sm:w-[520px] sm:h-[520px] rounded-full blur-[125px]"
            style={{
              background:
                'radial-gradient(circle, rgba(235, 86, 12, 0.25) 0%, rgba(140, 42, 0, 0.11) 52%, transparent 74%)',
            }}
          />
          <div
            className="ar-orb-c absolute -bottom-32 left-1/3 w-[360px] h-[360px] sm:w-[520px] sm:h-[520px] rounded-full blur-[120px]"
            style={{
              background:
                'radial-gradient(circle, rgba(255, 132, 52, 0.2) 0%, rgba(180, 56, 0, 0.08) 54%, transparent 74%)',
            }}
          />
        </div>

        <div className="relative z-10 min-h-screen flex flex-col">
          {quotaBanner}

          <CustomerHeader
            language={language}
            onLanguageChange={handleLanguageChange}
            t={t}
            onLogoClick={() => navigate('/')}
            onNavigateSection={navigateToSection}
          />

          <main className="flex-1 w-full">
            {route.view === 'quotation' ? (
              <QuotationErrorBoundary onReset={() => navigate('/')}>
                <Suspense
                  fallback={
                    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-24 flex flex-col items-center justify-center gap-3 text-center">
                      <Loader2 className="w-7 h-7 animate-spin text-[#FF6B1A]" aria-hidden="true" />
                      <p className="text-sm text-neutral-300">Loading quotation...</p>
                    </div>
                  }
                >
                  <QuotationResultsView
                    reference={route.reference}
                    language={language}
                    t={t}
                    onBookAnother={() => navigate('/')}
                    onNavigate={navigate}
                  />
                </Suspense>
              </QuotationErrorBoundary>
            ) : loadingBootstrap && !bootstrap ? (
              <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-28 flex flex-col items-center justify-center gap-4 text-center">
                <div className="w-14 h-14 rounded-2xl ar-glass flex items-center justify-center">
                  <Loader2 className="w-6 h-6 animate-spin text-[#FF6B1A]" aria-hidden="true" />
                </div>
                <p className="text-sm font-medium text-neutral-300">
                  {language === 'fr'
                    ? 'Chargement de la flotte et des tarifs...'
                    : language === 'es'
                      ? 'Cargando flota y tarifas...'
                      : 'Loading fleet and rates...'}
                </p>
              </div>
            ) : bootstrapError && !bootstrap ? (
              <div className="max-w-xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
                <div className="ar-glass rounded-2xl p-8 text-center space-y-4">
                  <div className="w-12 h-12 rounded-2xl bg-red-500/15 text-red-400 mx-auto flex items-center justify-center">
                    <AlertTriangle className="w-6 h-6" aria-hidden="true" />
                  </div>
                  <p className="text-sm font-medium text-neutral-200">{bootstrapError}</p>
                  <button
                    type="button"
                    onClick={() => {
                      setLoadingBootstrap(true);
                      void fetchBootstrap();
                    }}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#FF6B00] to-[#E04A00] text-white text-sm font-semibold hover:opacity-95 transition-opacity cursor-pointer"
                  >
                    <RefreshCw className="w-4 h-4" aria-hidden="true" />
                    <span>Retry</span>
                  </button>
                </div>
              </div>
            ) : bootstrap ? (
              <BookingEngine
                language={language}
                t={t}
                vehicles={bootstrap.vehicles}
                pricing={bootstrap.pricing}
                availabilityBlocks={bootstrap.availabilityBlocks}
                onQuotationCreated={(ref) => {
                  navigate(`/quotation/${encodeURIComponent(ref)}`);
                  void fetchBootstrap();
                }}
              />
            ) : null}
          </main>

          <MinimalFooter
            language={language}
            onLanguageChange={handleLanguageChange}
            t={t}
            onOpenOwnerDashboard={() => navigate('/owner')}
            onNavigateSection={navigateToSection}
            showFloatingWhatsApp={route.view === 'booking'}
          />
        </div>
      </div>
    </APIProvider>
  );
}
