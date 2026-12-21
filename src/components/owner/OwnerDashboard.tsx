import React, { useCallback, useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BarChart3,
  Bus,
  Calendar,
  CheckCircle2,
  ClipboardList,
  Clock,
  CreditCard,
  Euro,
  Image as ImageIcon,
  Inbox,
  LogOut,
  RefreshCw,
  TrendingUp,
  XCircle,
} from 'lucide-react';
import type { TranslationBundle } from '../../i18n/translations';
import { LanguageDropdown } from '../layout/LanguageDropdown';
import type {
  AvailabilityBlock,
  BookingRecord,
  BookingStatus,
  Language,
  PricingSettings,
  Vehicle,
} from '../../types/booking';
import { formatEur } from '../../utils/pricing';
import { AvailabilityPanel } from './AvailabilityPanel';
import { BookingsPanel } from './BookingsPanel';
import { FleetPanel } from './FleetPanel';
import { GalleryPanel } from './GalleryPanel';
import { OwnerAuthScreen, type OwnerAuthSession } from './OwnerAuthScreen';
import { PaymentsPanel } from './PaymentsPanel';
import { PricingPanel } from './PricingPanel';

type OwnerTab = 'overview' | 'bookings' | 'payments' | 'pricing' | 'fleet' | 'calendar' | 'gallery';

interface OverviewMetrics {
  totalBookings: number;
  newRequests: number;
  confirmed: number;
  pending: number;
  cancelled: number;
  totalQuotationValue: number;
  monthlyStats: { month: string; count: number; value: number }[];
  topBuses: { vehicleId: number; name: string; count: number; value: number }[];
}

interface OwnerDashboardProps {
  language: Language;
  onLanguageChange: (lang: Language) => void;
  t: TranslationBundle;
  session: OwnerAuthSession | null;
  onSessionChange: (session: OwnerAuthSession | null) => void;
  onBackToBooking: () => void;
  onPublicDataChanged: () => Promise<void>;
}

const RANK_STYLES = [
  { badge: 'from-[#FF6B00] to-[#E04A00]', bar: 'from-[#FF6B00] to-[#FF9436]' },
  { badge: 'from-indigo-600 to-blue-600', bar: 'from-indigo-500 to-sky-500' },
  { badge: 'from-emerald-600 to-teal-600', bar: 'from-emerald-500 to-teal-400' },
  { badge: 'from-violet-600 to-purple-600', bar: 'from-violet-500 to-fuchsia-500' },
  { badge: 'from-amber-500 to-orange-500', bar: 'from-amber-500 to-orange-400' },
  { badge: 'from-cyan-600 to-blue-600', bar: 'from-cyan-500 to-blue-500' },
];

const STATUS_TEXT_COLOR: Record<BookingStatus, string> = {
  new: 'text-[#E04A00]',
  pending: 'text-amber-700',
  quotation_sent: 'text-indigo-700',
  confirmed: 'text-emerald-700',
  completed: 'text-slate-700',
  cancelled: 'text-rose-600',
};

export const OwnerDashboard: React.FC<OwnerDashboardProps> = ({
  language,
  onLanguageChange,
  t,
  session,
  onSessionChange,
  onBackToBooking,
  onPublicDataChanged,
}) => {
  const [tab, setTab] = useState<OwnerTab>('overview');
  const [overview, setOverview] = useState<OverviewMetrics | null>(null);
  const [bookings, setBookings] = useState<BookingRecord[]>([]);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [pricing, setPricing] = useState<PricingSettings | null>(null);
  const [blocks, setBlocks] = useState<AvailabilityBlock[]>([]);
  const [loading, setLoading] = useState(false);

  const authHeaders = useCallback(async (): Promise<HeadersInit> => {
    if (!session) return {};
    return { Authorization: `Bearer ${session.token}` };
  }, [session]);

  const loadAll = useCallback(async () => {
    if (!session || session.mustChangePassword) return;
    setLoading(true);
    try {
      const headers = await authHeaders();
      const [ovRes, bkRes, vhRes, prRes, avRes] = await Promise.all([
        fetch('/api/owner/overview', { headers }),
        fetch('/api/owner/bookings', { headers }),
        fetch('/api/owner/vehicles', { headers }),
        fetch('/api/owner/pricing', { headers }),
        fetch('/api/owner/availability', { headers }),
      ]);

      if (ovRes.status === 401 || ovRes.status === 403) {
        onSessionChange(null);
        return;
      }

      const [ov, bk, vh, pr, av] = await Promise.all([
        ovRes.json(),
        bkRes.json(),
        vhRes.json(),
        prRes.json(),
        avRes.json(),
      ]);

      setOverview(ov);
      setBookings(bk.bookings || []);
      setVehicles(vh.vehicles || []);
      setPricing(pr.pricing || null);
      setBlocks(av.blocks || []);
    } catch (err) {
      console.error('Owner dashboard refresh error:', err);
    } finally {
      setLoading(false);
    }
  }, [session, authHeaders, onSessionChange]);

  useEffect(() => {
    if (session && !session.mustChangePassword) {
      void loadAll();
      const timer = window.setInterval(() => {
        void loadAll();
      }, 30000);
      return () => window.clearInterval(timer);
    }
  }, [session, loadAll]);

  if (!session || session.mustChangePassword) {
    return (
      <OwnerAuthScreen
        t={t}
        session={session}
        onAuthenticated={onSessionChange}
        onBackToBooking={onBackToBooking}
      />
    );
  }

  const handleSignOut = () => {
    onSessionChange(null);
  };

  const handleMutated = async () => {
    await Promise.all([loadAll(), onPublicDataChanged()]);
  };

  const navItems: {
    id: OwnerTab;
    label: string;
    icon: React.ReactNode;
    accentIcon: string;
  }[] = [
    {
      id: 'overview',
      label: t.dashboard.nav.overview,
      icon: <BarChart3 className="w-4 h-4" />,
      accentIcon: 'text-orange-400',
    },
    {
      id: 'bookings',
      label: t.dashboard.nav.bookings,
      icon: <ClipboardList className="w-4 h-4" />,
      accentIcon: 'text-indigo-400',
    },
    {
      id: 'payments',
      label: language === 'es' ? 'Pagos' : language === 'fr' ? 'Paiements' : 'Payments',
      icon: <CreditCard className="w-4 h-4" />,
      accentIcon: 'text-teal-400',
    },
    {
      id: 'pricing',
      label: t.dashboard.nav.pricing,
      icon: <Euro className="w-4 h-4" />,
      accentIcon: 'text-emerald-400',
    },
    {
      id: 'fleet',
      label: t.dashboard.nav.fleet,
      icon: <Bus className="w-4 h-4" />,
      accentIcon: 'text-sky-400',
    },
    {
      id: 'calendar',
      label: t.dashboard.nav.calendar,
      icon: <Calendar className="w-4 h-4" />,
      accentIcon: 'text-violet-400',
    },
    {
      id: 'gallery',
      label: language === 'es' ? 'Galería Web' : language === 'fr' ? 'Galerie Web' : 'Web Gallery',
      icon: <ImageIcon className="w-4 h-4" />,
      accentIcon: 'text-amber-400',
    },
  ];

  const effectiveOverview: OverviewMetrics = overview || {
    totalBookings: bookings.length,
    newRequests: bookings.filter((b) => b.status === 'new').length,
    confirmed: bookings.filter((b) => b.status === 'confirmed').length,
    pending: bookings.filter((b) => b.status === 'pending').length,
    cancelled: bookings.filter((b) => b.status === 'cancelled').length,
    totalQuotationValue: bookings.reduce((sum, b) => sum + Number(b.totalAmount || 0), 0),
    monthlyStats: [],
    topBuses: vehicles.map((v) => ({
      vehicleId: v.id,
      name: v.name,
      count: bookings.filter((b) => b.vehicleId === v.id).length,
      value: bookings.filter((b) => b.vehicleId === v.id).reduce((sum, b) => sum + Number(b.totalAmount || 0), 0),
    })).filter((tb) => tb.count > 0),
  };

  const pricingData: PricingSettings = pricing || {
    id: 1,
    oneWayRatePerKm: 3,
    returnRatePerKm: 1.5,
    defaultDowntimeFee: 400,
    downtimePricingMode: 'fixed',
    valenciaHalfDayDurationHours: 5,
    valenciaHalfDayPrice: 500,
    valenciaFullDayDurationHours: 10,
    valenciaFullDayPrice: 1000,
    depotEnabled: true,
    depotAddress: 'Parking - Valencia',
    depotLat: 39.440861,
    depotLng: -0.424505,
    oneWayDeadheadOutbound: true,
    oneWayDeadheadReturn: false,
    returnDeadheadOutbound: true,
    returnDeadheadReturn: false,
  };

  const maxMonthlyCount = Math.max(
    1,
    ...(effectiveOverview.monthlyStats.map((m) => m.count) || [1])
  );
  const maxBusCount = Math.max(1, ...(effectiveOverview.topBuses.map((b) => b.count) || [1]));
  const totalPipeline = Math.max(1, effectiveOverview.totalBookings || 0);
  const recentBookings = bookings.slice(0, 5);
  const activeCoachCount = vehicles.filter((v) => v.enabled).length;

  return (
    <div className="min-h-screen bg-[#F3F5FA] flex flex-col lg:flex-row">
      {/* Sidebar */}
      <aside className="lg:w-64 bg-gradient-to-b from-[#0E111A] via-[#131826] to-[#0B0E15] text-white shrink-0 flex flex-col border-b lg:border-b-0 lg:border-r border-white/10">
        <div className="px-5 py-5 border-b border-white/10 flex items-center justify-between">
          <div className="space-y-1.5">
            <div className="inline-flex bg-white rounded-xl px-2.5 py-1.5 shadow-xs">
              <img
                src="/assets/aistudio/autocares_rehene_png_1483a4bb.png"
                alt="AUTOCARES REHENE"
                className="h-5 w-auto object-contain"
              />
            </div>
            <p className="text-xs font-semibold text-slate-300 tracking-wide">
              {t.dashboard.title}
            </p>
          </div>
        </div>

        <nav className="p-3 flex lg:flex-col gap-1.5 overflow-x-auto lg:overflow-visible flex-1">
          {navItems.map((item) => {
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-gradient-to-r from-[#FF6B00] to-[#E04A00] text-white shadow-[0_8px_20px_-6px_rgba(255,92,0,0.65)]'
                    : 'text-slate-300 hover:bg-white/[0.08] hover:text-white'
                }`}
              >
                <span className={active ? 'text-white' : item.accentIcon}>{item.icon}</span>
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-white/10 space-y-2 hidden lg:block">
          <p className="text-xs font-medium text-slate-400 truncate">Admin</p>
          <button
            type="button"
            onClick={onBackToBooking}
            className="w-full flex items-center gap-2 px-3 py-2 text-xs font-semibold text-slate-200 hover:bg-white/10 rounded-lg transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5 text-orange-400" />
            <span>{t.dashboard.backToBooking}</span>
          </button>
          <button
            type="button"
            onClick={handleSignOut}
            className="w-full flex items-center gap-2 px-3 py-2 text-xs font-semibold text-slate-400 hover:text-rose-300 hover:bg-rose-500/10 rounded-lg transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>{t.dashboard.signOut}</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="relative bg-white border-b border-slate-200/90 px-4 sm:px-8 h-16 flex items-center justify-between gap-4">
          <div className="absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-[#FF6B00] via-indigo-500 to-emerald-500" />

          <div className="min-w-0 flex items-baseline gap-3">
            <h1 className="text-base sm:text-lg font-bold text-slate-900 truncate">
              {navItems.find((n) => n.id === tab)?.label}
            </h1>
            {effectiveOverview && (
              <span className="hidden sm:inline text-xs text-slate-500 font-mono tabular-nums whitespace-nowrap">
                {effectiveOverview.totalBookings} bookings · {activeCoachCount} coaches
              </span>
            )}
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <LanguageDropdown
              language={language}
              onLanguageChange={onLanguageChange}
              theme="light"
            />

            <button
              type="button"
              onClick={() => void loadAll()}
              aria-label="Refresh dashboard data"
              className="p-2 rounded-xl border border-slate-200 bg-slate-50/70 text-slate-600 hover:bg-orange-50 hover:text-[#FF5C00] hover:border-orange-200 transition-colors cursor-pointer"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-[#FF5C00]' : ''}`} />
            </button>

            <button
              type="button"
              onClick={onBackToBooking}
              aria-label={t.dashboard.backToBooking}
              className="lg:hidden p-2 text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={handleSignOut}
              aria-label={t.dashboard.signOut}
              className="lg:hidden p-2 text-rose-600 bg-rose-50 hover:bg-rose-100 rounded-xl cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </header>

        <main className="p-4 sm:p-6 lg:p-8 flex-1 overflow-y-auto">
          {tab === 'gallery' && <GalleryPanel language={language} t={t} />}
          {tab === 'overview' && (
            <div className="max-w-[1360px] mx-auto space-y-6">
              {/* Colourful 3x2 Responsive KPI Grid — generous space prevents any currency overflow */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
                {/* Total Bookings */}
                <div className="min-w-0 rounded-2xl border border-indigo-200/80 bg-gradient-to-br from-indigo-50/90 via-white to-blue-50/40 p-5 transition-transform duration-150 hover:-translate-y-0.5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-indigo-700">
                        {t.dashboard.stats.totalBookings}
                      </p>
                      <p className="mt-2.5 text-3xl font-extrabold font-mono tabular-nums text-slate-900 leading-none">
                        {effectiveOverview.totalBookings}
                      </p>
                    </div>
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-600 to-blue-600 text-white flex items-center justify-center shrink-0 shadow-xs">
                      <ClipboardList className="w-5 h-5" />
                    </div>
                  </div>
                </div>

                {/* New Requests */}
                <div className="min-w-0 rounded-2xl border border-orange-200/80 bg-gradient-to-br from-orange-50/90 via-white to-amber-50/40 p-5 transition-transform duration-150 hover:-translate-y-0.5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[#C84300]">
                        {t.dashboard.stats.newRequests}
                      </p>
                      <p className="mt-2.5 text-3xl font-extrabold font-mono tabular-nums text-slate-900 leading-none">
                        {effectiveOverview.newRequests}
                      </p>
                    </div>
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#FF6B00] to-[#E04A00] text-white flex items-center justify-center shrink-0 shadow-xs">
                      <Inbox className="w-5 h-5" />
                    </div>
                  </div>
                </div>

                {/* Confirmed */}
                <div className="min-w-0 rounded-2xl border border-emerald-200/80 bg-gradient-to-br from-emerald-50/90 via-white to-teal-50/40 p-5 transition-transform duration-150 hover:-translate-y-0.5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-emerald-700">
                        {t.dashboard.stats.confirmed}
                      </p>
                      <p className="mt-2.5 text-3xl font-extrabold font-mono tabular-nums text-slate-900 leading-none">
                        {effectiveOverview.confirmed}
                      </p>
                    </div>
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-600 to-teal-600 text-white flex items-center justify-center shrink-0 shadow-xs">
                      <CheckCircle2 className="w-5 h-5" />
                    </div>
                  </div>
                </div>

                {/* Pending */}
                <div className="min-w-0 rounded-2xl border border-amber-200/90 bg-gradient-to-br from-amber-50/90 via-white to-yellow-50/40 p-5 transition-transform duration-150 hover:-translate-y-0.5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-amber-800">
                        {t.dashboard.stats.pending}
                      </p>
                      <p className="mt-2.5 text-3xl font-extrabold font-mono tabular-nums text-slate-900 leading-none">
                        {effectiveOverview.pending}
                      </p>
                    </div>
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-500 to-orange-500 text-white flex items-center justify-center shrink-0 shadow-xs">
                      <Clock className="w-5 h-5" />
                    </div>
                  </div>
                </div>

                {/* Cancelled */}
                <div className="min-w-0 rounded-2xl border border-rose-200/80 bg-gradient-to-br from-rose-50/90 via-white to-pink-50/40 p-5 transition-transform duration-150 hover:-translate-y-0.5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-rose-700">
                        {t.dashboard.stats.cancelled}
                      </p>
                      <p className="mt-2.5 text-3xl font-extrabold font-mono tabular-nums text-slate-900 leading-none">
                        {effectiveOverview.cancelled}
                      </p>
                    </div>
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-rose-600 to-pink-600 text-white flex items-center justify-center shrink-0 shadow-xs">
                      <XCircle className="w-5 h-5" />
                    </div>
                  </div>
                </div>

                {/* Total Quotation Value — Signature Highlight Card */}
                <div className="min-w-0 rounded-2xl border border-orange-400/50 bg-gradient-to-br from-[#FF6B00] via-[#EF5000] to-[#C83400] text-white p-5 shadow-[0_14px_30px_-10px_rgba(255,92,0,0.45)] transition-transform duration-150 hover:-translate-y-0.5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold text-orange-100">
                        {t.dashboard.stats.totalValue}
                      </p>
                      <p className="mt-2.5 text-2xl sm:text-[26px] xl:text-[28px] font-extrabold font-mono tabular-nums text-white leading-tight break-words">
                        {formatEur(effectiveOverview.totalQuotationValue)}
                      </p>
                    </div>
                    <div className="w-10 h-10 rounded-xl bg-white/20 text-white flex items-center justify-center shrink-0">
                      <TrendingUp className="w-5 h-5" />
                    </div>
                  </div>
                </div>
              </div>

              {/* Charts & Analytics Row */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                {/* Monthly Volume & Status Mix */}
                <section className="lg:col-span-7 bg-white border border-slate-200/90 rounded-2xl p-6 space-y-6">
                  <div className="flex items-center justify-between gap-3">
                    <h2 className="text-sm font-bold text-slate-900">
                      {t.dashboard.stats.monthlyStats}
                    </h2>
                    <span className="text-xs font-mono text-indigo-600 font-semibold tabular-nums">
                      {effectiveOverview.monthlyStats.length} period(s)
                    </span>
                  </div>

                  {effectiveOverview.monthlyStats.length === 0 ? (
                    <p className="text-sm text-slate-500 py-8 text-center">
                      No monthly data yet.
                    </p>
                  ) : (
                    <div className="space-y-4">
                      {effectiveOverview.monthlyStats.map((m, idx) => (
                        <div key={m.month} className="space-y-1.5">
                          <div className="flex items-center justify-between text-xs tabular-nums">
                            <span className="font-mono font-bold text-slate-800">{m.month}</span>
                            <span className="text-slate-600">
                              {m.count} booking(s) ·{' '}
                              <strong className="font-mono text-slate-900">
                                {formatEur(m.value)}
                              </strong>
                            </span>
                          </div>
                          <div className="h-3 bg-slate-100 rounded-full overflow-hidden">
                            <div
                              className={`h-full rounded-full bg-gradient-to-r ${
                                idx % 2 === 0
                                  ? 'from-[#FF6B00] via-[#FF8A00] to-indigo-600'
                                  : 'from-indigo-600 via-sky-500 to-emerald-500'
                              }`}
                              style={{ width: `${(m.count / maxMonthlyCount) * 100}%` }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Pipeline Status Distribution Bar */}
                  <div className="pt-5 border-t border-slate-100 space-y-3">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-700">Booking Status Mix</span>
                      <span className="font-mono text-slate-500 tabular-nums">
                        {effectiveOverview.totalBookings} total
                      </span>
                    </div>
                    <div className="h-3 w-full bg-slate-100 rounded-full overflow-hidden flex">
                      {effectiveOverview.newRequests > 0 && (
                        <div
                          className="h-full bg-[#FF6B00]"
                          style={{ width: `${(effectiveOverview.newRequests / totalPipeline) * 100}%` }}
                        />
                      )}
                      {effectiveOverview.pending > 0 && (
                        <div
                          className="h-full bg-amber-400"
                          style={{ width: `${(effectiveOverview.pending / totalPipeline) * 100}%` }}
                        />
                      )}
                      {effectiveOverview.confirmed > 0 && (
                        <div
                          className="h-full bg-emerald-500"
                          style={{ width: `${(effectiveOverview.confirmed / totalPipeline) * 100}%` }}
                        />
                      )}
                      {effectiveOverview.cancelled > 0 && (
                        <div
                          className="h-full bg-rose-500"
                          style={{ width: `${(effectiveOverview.cancelled / totalPipeline) * 100}%` }}
                        />
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600 tabular-nums">
                      <span className="font-medium text-[#E04A00]">
                        {t.dashboard.stats.newRequests}: {effectiveOverview.newRequests}
                      </span>
                      <span aria-hidden="true" className="text-slate-300">
                        ·
                      </span>
                      <span className="font-medium text-amber-700">
                        {t.dashboard.stats.pending}: {effectiveOverview.pending}
                      </span>
                      <span aria-hidden="true" className="text-slate-300">
                        ·
                      </span>
                      <span className="font-medium text-emerald-700">
                        {t.dashboard.stats.confirmed}: {effectiveOverview.confirmed}
                      </span>
                      <span aria-hidden="true" className="text-slate-300">
                        ·
                      </span>
                      <span className="font-medium text-rose-600">
                        {t.dashboard.stats.cancelled}: {effectiveOverview.cancelled}
                      </span>
                    </div>
                  </div>
                </section>

                {/* Top Booked Coaches */}
                <section className="lg:col-span-5 bg-white border border-slate-200/90 rounded-2xl p-6 space-y-4">
                  <div className="flex items-center justify-between gap-3">
                    <h2 className="text-sm font-bold text-slate-900">
                      {t.dashboard.stats.topBuses}
                    </h2>
                    <span className="text-xs font-mono text-emerald-700 font-semibold tabular-nums">
                      {effectiveOverview.topBuses.length} active
                    </span>
                  </div>

                  {effectiveOverview.topBuses.length === 0 ? (
                    <p className="text-sm text-slate-500 py-8 text-center">
                      No bus bookings yet.
                    </p>
                  ) : (
                    <ul className="space-y-4">
                      {effectiveOverview.topBuses.map((bus, idx) => {
                        const style = RANK_STYLES[idx % RANK_STYLES.length];
                        const widthPct = Math.max(12, Math.round((bus.count / maxBusCount) * 100));
                        return (
                          <li key={bus.vehicleId} className="space-y-2">
                            <div className="flex items-center justify-between gap-3 text-sm">
                              <div className="flex items-center gap-2.5 min-w-0">
                                <span
                                  className={`w-6 h-6 rounded-lg bg-gradient-to-br ${style.badge} text-white text-[11px] font-bold font-mono flex items-center justify-center shrink-0`}
                                >
                                  {idx + 1}
                                </span>
                                <span className="font-semibold text-slate-900 truncate">
                                  {bus.name}
                                </span>
                              </div>
                              <span className="font-mono text-xs text-slate-700 whitespace-nowrap tabular-nums">
                                <strong className="text-slate-900">{bus.count}×</strong> ·{' '}
                                {formatEur(bus.value)}
                              </span>
                            </div>
                            <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                              <div
                                className={`h-full rounded-full bg-gradient-to-r ${style.bar}`}
                                style={{ width: `${widthPct}%` }}
                              />
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </section>
              </div>

              {/* Recent Quotations Quick View */}
              <section className="bg-white border border-slate-200/90 rounded-2xl overflow-hidden">
                <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between gap-4 bg-gradient-to-r from-slate-50/80 via-white to-orange-50/40">
                  <h2 className="text-sm font-bold text-slate-900">
                    {t.dashboard.nav.bookings}
                  </h2>
                  <button
                    type="button"
                    onClick={() => setTab('bookings')}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#FF5C00] hover:text-[#D94600] cursor-pointer whitespace-nowrap"
                  >
                    <span>Manage all</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                {recentBookings.length === 0 ? (
                  <p className="p-8 text-center text-sm text-slate-500">
                    {t.dashboard.bookings.noBookings}
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-slate-100 text-xs font-semibold text-slate-500">
                          <th className="py-3 px-6">{t.dashboard.bookings.ref}</th>
                          <th className="py-3 px-4">{t.dashboard.bookings.customer}</th>
                          <th className="py-3 px-4">{t.dashboard.bookings.route}</th>
                          <th className="py-3 px-4">{t.dashboard.bookings.bus}</th>
                          <th className="py-3 px-4">{t.dashboard.bookings.status}</th>
                          <th className="py-3 px-6 text-right">{t.dashboard.bookings.amount}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-xs sm:text-sm">
                        {recentBookings.map((b) => (
                          <tr
                            key={b.id}
                            className="hover:bg-indigo-50/30 transition-colors"
                          >
                            <td className="py-3.5 px-6 font-mono text-xs font-bold text-slate-900 whitespace-nowrap">
                              {b.reference}
                            </td>
                            <td className="py-3.5 px-4">
                              <p className="font-semibold text-slate-900">
                                {b.customer?.fullName}
                              </p>
                              <p className="text-xs text-slate-500">{b.customer?.email}</p>
                            </td>
                            <td className="py-3.5 px-4 max-w-[240px]">
                              <p className="truncate font-medium text-slate-800">
                                {b.departureLocation}
                              </p>
                              {b.destination && (
                                <p className="truncate text-xs text-slate-500">
                                  → {b.destination}
                                </p>
                              )}
                            </td>
                            <td className="py-3.5 px-4 whitespace-nowrap text-slate-700">
                              {b.vehicle?.name}
                            </td>
                            <td className="py-3.5 px-4 whitespace-nowrap text-xs font-semibold">
                              <span className={STATUS_TEXT_COLOR[b.status]}>
                                {t.dashboard.statuses[b.status]}
                              </span>
                            </td>
                            <td className="py-3.5 px-6 text-right font-mono font-bold text-slate-900 whitespace-nowrap tabular-nums">
                              {formatEur(b.totalAmount)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            </div>
          )}

          {tab === 'bookings' && (
            <BookingsPanel
              t={t}
              bookings={bookings}
              vehicles={vehicles}
              authHeaders={authHeaders}
              onMutated={handleMutated}
            />
          )}

          {tab === 'payments' && (
            <PaymentsPanel authHeaders={authHeaders} onMutated={handleMutated} />
          )}

          {tab === 'pricing' && pricingData && (
            <PricingPanel
              t={t}
              pricing={pricingData}
              authHeaders={authHeaders}
              onUpdated={async (next) => {
                setPricing(next);
                await onPublicDataChanged();
              }}
            />
          )}

          {tab === 'fleet' && (
            <FleetPanel
              t={t}
              vehicles={vehicles}
              authHeaders={authHeaders}
              onMutated={handleMutated}
            />
          )}

          {tab === 'calendar' && (
            <AvailabilityPanel
              t={t}
              vehicles={vehicles}
              bookings={bookings}
              blocks={blocks}
              authHeaders={authHeaders}
              onMutated={handleMutated}
            />
          )}
        </main>
      </div>
    </div>
  );
};
