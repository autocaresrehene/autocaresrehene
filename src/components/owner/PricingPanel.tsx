import React, { useEffect, useState } from 'react';
import { Check, Loader2, Save } from 'lucide-react';
import type { TranslationBundle } from '../../i18n/translations';
import type { DowntimePricingMode, PricingSettings } from '../../types/booking';

interface PricingPanelProps {
  t: TranslationBundle;
  pricing: PricingSettings;
  authHeaders: () => Promise<HeadersInit>;
  onUpdated: (next: PricingSettings) => Promise<void>;
}

export const PricingPanel: React.FC<PricingPanelProps> = ({
  t,
  pricing,
  authHeaders,
  onUpdated,
}) => {
  const [form, setForm] = useState<PricingSettings>(pricing);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setForm(pricing);
  }, [pricing]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSaved(false);
    setError(null);

    try {
      const headers = await authHeaders();
      const res = await fetch('/api/owner/pricing', {
        method: 'PUT',
        headers: { ...headers, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          oneWayRatePerKm: Number(form.oneWayRatePerKm),
          returnRatePerKm: Number(form.returnRatePerKm),
          defaultDowntimeFee: Number(form.defaultDowntimeFee),
          downtimePricingMode: form.downtimePricingMode,
          valenciaHalfDayDurationHours: Number(form.valenciaHalfDayDurationHours),
          valenciaHalfDayPrice: Number(form.valenciaHalfDayPrice),
          valenciaFullDayDurationHours: Number(form.valenciaFullDayDurationHours),
          valenciaFullDayPrice: Number(form.valenciaFullDayPrice),
          depotEnabled: Boolean(form.depotEnabled),
          depotAddress: (form.depotAddress || 'Parking - Valencia').trim(),
          depotLat: form.depotLat !== null && form.depotLat !== undefined && String(form.depotLat) !== '' ? Number(form.depotLat) : null,
          depotLng: form.depotLng !== null && form.depotLng !== undefined && String(form.depotLng) !== '' ? Number(form.depotLng) : null,
          oneWayDeadheadOutbound: Boolean(form.oneWayDeadheadOutbound),
          oneWayDeadheadReturn: Boolean(form.oneWayDeadheadReturn),
          returnDeadheadOutbound: Boolean(form.returnDeadheadOutbound),
          returnDeadheadReturn: Boolean(form.returnDeadheadReturn),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save pricing.');

      await onUpdated(data.pricing);
      setSaved(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Save failed.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="max-w-3xl space-y-6">
      <div>
        <h2 className="text-xl font-bold text-[#0D0D0F]">{t.dashboard.pricing.title}</h2>
        <p className="text-sm text-neutral-500 mt-1">{t.dashboard.pricing.subtitle}</p>
      </div>

      {/* Kilometre Rates */}
      <section className="bg-white border border-neutral-200 rounded-2xl p-6 space-y-4">
        <h3 className="text-sm font-bold text-[#0D0D0F]">Distance Rates (EUR / km)</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-neutral-600 mb-1.5">
              {t.dashboard.pricing.oneWayRate}
            </label>
            <input
              type="number"
              step="0.05"
              min="0.10"
              required
              value={form.oneWayRatePerKm}
              onChange={(e) =>
                setForm((f) => ({ ...f, oneWayRatePerKm: Number(e.target.value) }))
              }
              className="w-full px-3.5 py-2.5 text-sm font-mono border border-neutral-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF5C00]/25 focus:border-[#FF5C00]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-neutral-600 mb-1.5">
              {t.dashboard.pricing.returnRate}
            </label>
            <input
              type="number"
              step="0.05"
              min="0.10"
              required
              value={form.returnRatePerKm}
              onChange={(e) =>
                setForm((f) => ({ ...f, returnRatePerKm: Number(e.target.value) }))
              }
              className="w-full px-3.5 py-2.5 text-sm font-mono border border-neutral-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF5C00]/25 focus:border-[#FF5C00]"
            />
          </div>
        </div>
      </section>

      {/* Bus Downtime / Idle Charge Settings */}
      <section className="bg-white border border-neutral-200 rounded-2xl p-6 space-y-4">
        <h3 className="text-sm font-bold text-[#0D0D0F]">
          Bus Downtime / Vehicle Idle Charge
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-neutral-600 mb-1.5">
              {t.dashboard.pricing.defaultDowntime}
            </label>
            <input
              type="number"
              step="1"
              min="0"
              required
              value={form.defaultDowntimeFee}
              onChange={(e) =>
                setForm((f) => ({ ...f, defaultDowntimeFee: Number(e.target.value) }))
              }
              className="w-full px-3.5 py-2.5 text-sm font-mono border border-neutral-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF5C00]/25 focus:border-[#FF5C00]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-neutral-600 mb-1.5">
              {t.dashboard.pricing.downtimeMode}
            </label>
            <select
              value={form.downtimePricingMode}
              onChange={(e) =>
                setForm((f) => ({
                  ...f,
                  downtimePricingMode: e.target.value as DowntimePricingMode,
                }))
              }
              className="w-full px-3.5 py-2.5 text-sm border border-neutral-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF5C00]/25 focus:border-[#FF5C00]"
            >
              <option value="fixed">{t.dashboard.pricing.modeFixed}</option>
              <option value="per_idle_day">{t.dashboard.pricing.modePerDay}</option>
            </select>
          </div>
        </div>
      </section>

      {/* Valencia City Tour Packages */}
      <section className="bg-white border border-neutral-200 rounded-2xl p-6 space-y-4">
        <h3 className="text-sm font-bold text-[#0D0D0F]">Valencia City Tour Fixed Packages</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-neutral-600 mb-1.5">
              {t.dashboard.pricing.valenciaHalfDur}
            </label>
            <input
              type="number"
              min="1"
              max="24"
              required
              value={form.valenciaHalfDayDurationHours}
              onChange={(e) =>
                setForm((f) => ({
                  ...f,
                  valenciaHalfDayDurationHours: Number(e.target.value),
                }))
              }
              className="w-full px-3.5 py-2.5 text-sm font-mono border border-neutral-200 rounded-xl"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-neutral-600 mb-1.5">
              {t.dashboard.pricing.valenciaHalfPrice}
            </label>
            <input
              type="number"
              min="1"
              step="1"
              required
              value={form.valenciaHalfDayPrice}
              onChange={(e) =>
                setForm((f) => ({ ...f, valenciaHalfDayPrice: Number(e.target.value) }))
              }
              className="w-full px-3.5 py-2.5 text-sm font-mono border border-neutral-200 rounded-xl"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-neutral-600 mb-1.5">
              {t.dashboard.pricing.valenciaFullDur}
            </label>
            <input
              type="number"
              min="1"
              max="24"
              required
              value={form.valenciaFullDayDurationHours}
              onChange={(e) =>
                setForm((f) => ({
                  ...f,
                  valenciaFullDayDurationHours: Number(e.target.value),
                }))
              }
              className="w-full px-3.5 py-2.5 text-sm font-mono border border-neutral-200 rounded-xl"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-neutral-600 mb-1.5">
              {t.dashboard.pricing.valenciaFullPrice}
            </label>
            <input
              type="number"
              min="1"
              step="1"
              required
              value={form.valenciaFullDayPrice}
              onChange={(e) =>
                setForm((f) => ({ ...f, valenciaFullDayPrice: Number(e.target.value) }))
              }
              className="w-full px-3.5 py-2.5 text-sm font-mono border border-neutral-200 rounded-xl"
            />
          </div>
        </div>
      </section>

      {/* Bus Parking / Depot Positioning (Deadhead) Settings */}
      <section className="bg-white border border-neutral-200 rounded-2xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-[#0D0D0F]">
              Bus Parking / Depot Positioning (Deadhead KM)
            </h3>
            <p className="text-xs text-neutral-500 mt-0.5">
              Charge positioning distance from where your bus is parked to the customer&apos;s pickup (and optionally return to parking). Shown as a separate line on quotes, PDFs, and emails.
            </p>
          </div>
          {form.depotLat !== null && form.depotLng !== null && (
            <a
              href={`https://www.google.com/maps?q=${form.depotLat},${form.depotLng}`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs font-semibold text-[#FF5C00] hover:underline whitespace-nowrap"
            >
              Open in Google Maps
            </a>
          )}
        </div>

        <label className="flex items-center gap-2.5 text-sm font-semibold text-[#0D0D0F] cursor-pointer">
          <input
            type="checkbox"
            checked={Boolean(form.depotEnabled)}
            onChange={(e) => setForm((f) => ({ ...f, depotEnabled: e.target.checked }))}
            className="w-4 h-4 accent-[#FF5C00]"
          />
          <span>Enable parking / depot positioning distance calculation</span>
        </label>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="sm:col-span-3">
            <label className="block text-xs font-semibold text-neutral-600 mb-1.5">
              Parking / Depot Label or Address
            </label>
            <input
              type="text"
              value={form.depotAddress || ''}
              onChange={(e) => setForm((f) => ({ ...f, depotAddress: e.target.value }))}
              placeholder="Parking - Valencia"
              className="w-full px-3.5 py-2.5 text-sm border border-neutral-200 rounded-xl"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-neutral-600 mb-1.5">
              Latitude
            </label>
            <input
              type="number"
              step="0.000001"
              value={form.depotLat ?? ''}
              onChange={(e) =>
                setForm((f) => ({
                  ...f,
                  depotLat: e.target.value === '' ? null : Number(e.target.value),
                }))
              }
              className="w-full px-3.5 py-2.5 text-sm border border-neutral-200 rounded-xl tabular-nums"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-neutral-600 mb-1.5">
              Longitude
            </label>
            <input
              type="number"
              step="0.000001"
              value={form.depotLng ?? ''}
              onChange={(e) =>
                setForm((f) => ({
                  ...f,
                  depotLng: e.target.value === '' ? null : Number(e.target.value),
                }))
              }
              className="w-full px-3.5 py-2.5 text-sm border border-neutral-200 rounded-xl tabular-nums"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-neutral-100">
          <div className="space-y-2">
            <p className="text-xs font-bold text-neutral-700">One-Way Trips</p>
            <label className="flex items-center gap-2 text-xs text-neutral-700 cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(form.oneWayDeadheadOutbound)}
                onChange={(e) =>
                  setForm((f) => ({ ...f, oneWayDeadheadOutbound: e.target.checked }))
                }
                className="w-4 h-4 accent-[#FF5C00]"
              />
              <span>Charge Parking → Pickup</span>
            </label>
            <label className="flex items-center gap-2 text-xs text-neutral-700 cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(form.oneWayDeadheadReturn)}
                onChange={(e) =>
                  setForm((f) => ({ ...f, oneWayDeadheadReturn: e.target.checked }))
                }
                className="w-4 h-4 accent-[#FF5C00]"
              />
              <span>Charge Destination → Parking</span>
            </label>
          </div>
          <div className="space-y-2">
            <p className="text-xs font-bold text-neutral-700">Return Trips</p>
            <label className="flex items-center gap-2 text-xs text-neutral-700 cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(form.returnDeadheadOutbound)}
                onChange={(e) =>
                  setForm((f) => ({ ...f, returnDeadheadOutbound: e.target.checked }))
                }
                className="w-4 h-4 accent-[#FF5C00]"
              />
              <span>Charge Parking → Pickup</span>
            </label>
            <label className="flex items-center gap-2 text-xs text-neutral-700 cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(form.returnDeadheadReturn)}
                onChange={(e) =>
                  setForm((f) => ({ ...f, returnDeadheadReturn: e.target.checked }))
                }
                className="w-4 h-4 accent-[#FF5C00]"
              />
              <span>Charge Pickup → Parking (return empty)</span>
            </label>
          </div>
        </div>
      </section>

      {error && (
        <div
          role="alert"
          className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs font-medium text-red-700"
        >
          {error}
        </div>
      )}

      {saved && (
        <div
          role="status"
          className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-medium text-emerald-800 flex items-center gap-2"
        >
          <Check className="w-4 h-4" />
          <span>{t.dashboard.pricing.savedSuccess}</span>
        </div>
      )}

      <button
        type="submit"
        disabled={saving}
        className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-gradient-to-r from-[#FF6B00] to-[#E04A00] hover:opacity-95 disabled:opacity-60 rounded-xl shadow-xs cursor-pointer"
      >
        {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
        <span>{t.dashboard.pricing.savePricing}</span>
      </button>
    </form>
  );
};
