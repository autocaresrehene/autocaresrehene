import React, { useState } from 'react';
import {
  Bus,
  Edit3,
  Loader2,
  Plus,
  Star,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type { TranslationBundle } from '../../i18n/translations';
import type {
  DowntimePricingMode,
  ObservatorioScenario,
  ObservatorioTier,
  Vehicle,
  VehiclePricingMode,
  WheelchairSurchargeBase,
} from '../../types/booking';
import {
  findObservatorioPreset,
  formatEur,
  suggestObservatorioTier,
} from '../../utils/pricing';

interface FleetPanelProps {
  t: TranslationBundle;
  vehicles: Vehicle[];
  authHeaders: () => Promise<HeadersInit>;
  onMutated: () => Promise<void>;
}

interface VehicleFormState {
  id: number | null;
  name: string;
  category: string;
  seats: number;
  luggageCapacity: string;
  transmission: string;
  doors: string;
  downtimeFee: number;
  pricingMode: VehiclePricingMode;
  oneWayRatePerKm: string;
  returnRatePerKm: string;
  hourlyRate: string;
  mixedHourlyRate: string;
  mixedKmRate: string;
  downtimePricingMode: '' | DowntimePricingMode;
  wheelchairSurchargePercent: number;
  wheelchairSurchargeBase: WheelchairSurchargeBase;
  extraSuitcaseFee: number;
  marginPercent: number;
  vatPercent: number;
  tollsAndParking: number;
  observatorioTier: ObservatorioTier;
  observatorioScenario: ObservatorioScenario;
  description: string;
  featuresText: string;
  enabled: boolean;
  mainPhoto: string;
  photos: string[];
}

const EMPTY_FORM: VehicleFormState = {
  id: null,
  name: '',
  category: 'MAN BUS',
  seats: 55,
  luggageCapacity: '',
  transmission: 'Automatic',
  doors: '2',
  downtimeFee: 400,
  pricingMode: 'per_km',
  oneWayRatePerKm: '',
  returnRatePerKm: '',
  hourlyRate: '',
  mixedHourlyRate: '',
  mixedKmRate: '',
  downtimePricingMode: '',
  wheelchairSurchargePercent: 30,
  wheelchairSurchargeBase: 'base_only',
  extraSuitcaseFee: 5,
  marginPercent: 0,
  vatPercent: 0,
  tollsAndParking: 0,
  observatorioTier: '39_55',
  observatorioScenario: 'media',
  description: '',
  featuresText: '',
  enabled: true,
  mainPhoto: '/assets/fleet/man-53.jpg',
  photos: ['/assets/fleet/man-53.jpg'],
};

export const FleetPanel: React.FC<FleetPanelProps> = ({
  t,
  vehicles,
  authHeaders,
  onMutated,
}) => {
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<VehicleFormState>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<Vehicle | null>(null);

  const openAdd = () => {
    setForm(EMPTY_FORM);
    setError(null);
    setModalOpen(true);
  };

  const openEdit = (v: Vehicle) => {
    setForm({
      id: v.id,
      name: v.name,
      category: v.category,
      seats: v.seats,
      luggageCapacity: v.luggageCapacity !== null ? String(v.luggageCapacity) : '',
      transmission: v.transmission || '',
      doors: v.doors !== null ? String(v.doors) : '',
      downtimeFee: v.downtimeFee,
      pricingMode: v.pricingMode || 'per_km',
      oneWayRatePerKm: v.oneWayRatePerKm !== null && v.oneWayRatePerKm !== undefined ? String(v.oneWayRatePerKm) : '',
      returnRatePerKm: v.returnRatePerKm !== null && v.returnRatePerKm !== undefined ? String(v.returnRatePerKm) : '',
      hourlyRate: v.hourlyRate !== null && v.hourlyRate !== undefined ? String(v.hourlyRate) : '',
      mixedHourlyRate: v.mixedHourlyRate !== null && v.mixedHourlyRate !== undefined ? String(v.mixedHourlyRate) : '',
      mixedKmRate: v.mixedKmRate !== null && v.mixedKmRate !== undefined ? String(v.mixedKmRate) : '',
      downtimePricingMode: v.downtimePricingMode || '',
      wheelchairSurchargePercent: v.wheelchairSurchargePercent ?? 30,
      wheelchairSurchargeBase: v.wheelchairSurchargeBase || 'base_only',
      extraSuitcaseFee: v.extraSuitcaseFee ?? 5,
      marginPercent: v.marginPercent ?? 0,
      vatPercent: v.vatPercent ?? 0,
      tollsAndParking: v.tollsAndParking ?? 0,
      observatorioTier: v.observatorioTier || suggestObservatorioTier(v.seats),
      observatorioScenario: v.observatorioScenario || 'media',
      description: v.description || '',
      featuresText: (v.features || []).join(', '),
      enabled: v.enabled,
      mainPhoto: v.mainPhoto,
      photos: v.photos && v.photos.length > 0 ? v.photos : [v.mainPhoto],
    });
    setError(null);
    setModalOpen(true);
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setUploading(true);
    setError(null);

    try {
      const headers = await authHeaders();
      const uploadedUrls: string[] = [];

      for (const file of Array.from(files)) {
        const dataUrl = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result));
          reader.onerror = () => reject(new Error('Failed to read image file.'));
          reader.readAsDataURL(file);
        });

        const res = await fetch('/api/owner/uploads', {
          method: 'POST',
          headers: { ...headers, 'Content-Type': 'application/json' },
          body: JSON.stringify({ dataUrl }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Image upload failed.');
        uploadedUrls.push(data.url);
      }

      setForm((prev) => {
        const nextPhotos = [...prev.photos, ...uploadedUrls];
        return {
          ...prev,
          photos: nextPhotos,
          mainPhoto: prev.mainPhoto || uploadedUrls[0] || nextPhotos[0],
        };
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const applyObservatorioPreset = () => {
    const preset = findObservatorioPreset(form.observatorioTier, form.observatorioScenario);
    if (!preset) return;
    setForm((f) => ({
      ...f,
      oneWayRatePerKm: String(preset.kmRate),
      returnRatePerKm: String(preset.kmRate),
      hourlyRate: String(preset.hourlyRate),
      mixedHourlyRate: String(preset.mixedHourlyRate),
      mixedKmRate: String(preset.mixedKmRate),
      marginPercent: f.marginPercent > 0 ? f.marginPercent : 15,
      vatPercent: f.vatPercent > 0 ? f.vatPercent : 10,
    }));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);

    try {
      const headers = await authHeaders();
      const features = form.featuresText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

      const payload = {
        name: form.name.trim(),
        category: form.category.trim(),
        seats: Number(form.seats),
        luggageCapacity: form.luggageCapacity.trim() ? Number(form.luggageCapacity) : null,
        transmission: form.transmission.trim() || null,
        doors: form.doors.trim() ? Number(form.doors) : null,
        downtimeFee: Number(form.downtimeFee),
        pricingMode: form.pricingMode,
        oneWayRatePerKm: form.oneWayRatePerKm.trim() === '' ? null : Number(form.oneWayRatePerKm),
        returnRatePerKm: form.returnRatePerKm.trim() === '' ? null : Number(form.returnRatePerKm),
        hourlyRate: form.hourlyRate.trim() === '' ? null : Number(form.hourlyRate),
        mixedHourlyRate: form.mixedHourlyRate.trim() === '' ? null : Number(form.mixedHourlyRate),
        mixedKmRate: form.mixedKmRate.trim() === '' ? null : Number(form.mixedKmRate),
        downtimePricingMode: form.downtimePricingMode === '' ? null : form.downtimePricingMode,
        wheelchairSurchargePercent: Number(form.wheelchairSurchargePercent),
        wheelchairSurchargeBase: form.wheelchairSurchargeBase,
        extraSuitcaseFee: Number(form.extraSuitcaseFee),
        marginPercent: Number(form.marginPercent),
        vatPercent: Number(form.vatPercent),
        tollsAndParking: Number(form.tollsAndParking),
        observatorioTier: form.observatorioTier,
        observatorioScenario: form.observatorioScenario,
        description: form.description.trim() || null,
        features,
        enabled: form.enabled,
        mainPhoto: form.mainPhoto,
        photos: form.photos.length > 0 ? form.photos : [form.mainPhoto],
      };

      const url = form.id ? `/api/owner/vehicles/${form.id}` : '/api/owner/vehicles';
      const method = form.id ? 'PATCH' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { ...headers, 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save vehicle.');

      await onMutated();
      setModalOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Save failed.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleEnabled = async (v: Vehicle) => {
    const headers = await authHeaders();
    await fetch(`/api/owner/vehicles/${v.id}`, {
      method: 'PATCH',
      headers: { ...headers, 'Content-Type': 'application/json' },
      body: JSON.stringify({ enabled: !v.enabled }),
    });
    await onMutated();
  };

  const handleDelete = async (v: Vehicle) => {
    const headers = await authHeaders();
    await fetch(`/api/owner/vehicles/${v.id}`, {
      method: 'DELETE',
      headers,
    });
    setConfirmDelete(null);
    await onMutated();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#0D0D0F]">{t.dashboard.fleet.title}</h2>
          <p className="text-sm text-neutral-500 mt-1">{t.dashboard.fleet.subtitle}</p>
        </div>

        <button
          type="button"
          onClick={openAdd}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-gradient-to-r from-[#FF6B00] to-[#E04A00] hover:opacity-95 rounded-xl shadow-xs cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>{t.dashboard.fleet.addVehicle}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
        {vehicles.map((v) => (
          <div
            key={v.id}
            className={`bg-white border rounded-2xl overflow-hidden flex flex-col ${
              v.enabled ? 'border-neutral-200' : 'border-neutral-200 opacity-65'
            }`}
          >
            <div className="aspect-[16/10] bg-neutral-100 relative overflow-hidden">
              <img
                src={v.mainPhoto}
                alt={v.name}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
              {!v.enabled && (
                <div className="absolute inset-0 bg-black/45 flex items-center justify-center">
                  <span className="px-3 py-1 bg-black/80 text-white text-xs font-semibold rounded-lg">
                    Disabled
                  </span>
                </div>
              )}
            </div>

            <div className="p-4 flex-1 flex flex-col">
              <div className="text-xs text-neutral-500 flex items-center gap-1.5">
                <span className="font-semibold text-[#FF5C00]">{v.category}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono">{v.seats} seats</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono">{formatEur(v.downtimeFee)} idle</span>
              </div>
              <h3 className="text-base font-bold text-[#0D0D0F] mt-1">{v.name}</h3>
              <div className="mt-2 flex flex-wrap gap-1.5 text-[11px] font-mono">
                <span className="px-2 py-0.5 rounded-md bg-orange-50 text-[#C94800] border border-orange-200 font-semibold">
                  {v.pricingMode === 'mixed'
                    ? 'MIXED h+km'
                    : v.pricingMode === 'per_hour'
                      ? 'PER HOUR'
                      : 'PER KM'}
                </span>
                {v.pricingMode === 'mixed' && (v.mixedHourlyRate !== null || v.mixedKmRate !== null) && (
                  <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700">
                    €{Number(v.mixedHourlyRate ?? 0).toFixed(2)}/h + €{Number(v.mixedKmRate ?? 0).toFixed(4)}/km
                  </span>
                )}
                {v.pricingMode === 'per_hour' && v.hourlyRate !== null && (
                  <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700">
                    €{Number(v.hourlyRate).toFixed(2)}/h
                  </span>
                )}
                {v.pricingMode === 'per_km' && (v.oneWayRatePerKm !== null || v.returnRatePerKm !== null) && (
                  <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700">
                    OW €{v.oneWayRatePerKm !== null ? Number(v.oneWayRatePerKm).toFixed(2) : '—'} · RT €{v.returnRatePerKm !== null ? Number(v.returnRatePerKm).toFixed(2) : '—'}
                  </span>
                )}
                <span className="px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 border border-indigo-200">
                  WC +{Number(v.wheelchairSurchargePercent ?? 30)}% flat
                </span>
                {Number(v.vatPercent || 0) > 0 && (
                  <span className="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700">
                    IVA {Number(v.vatPercent)}%
                  </span>
                )}
              </div>
              {v.features.length > 0 && (
                <p className="text-xs text-neutral-500 mt-1.5 line-clamp-2">
                  {v.features.join(' · ')}
                </p>
              )}

              <div className="mt-auto pt-4 flex items-center justify-between gap-2 border-t border-neutral-100 mt-4">
                <button
                  type="button"
                  onClick={() => handleToggleEnabled(v)}
                  className="text-xs font-semibold text-neutral-600 hover:text-[#0D0D0F] cursor-pointer"
                >
                  {v.enabled ? 'Disable' : 'Enable'}
                </button>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => openEdit(v)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-[#0D0D0F] bg-neutral-100 hover:bg-neutral-200 rounded-lg cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>Edit</span>
                  </button>
                  <button
                    type="button"
                    aria-label={`Delete ${v.name}`}
                    onClick={() => setConfirmDelete(v)}
                    className="p-1.5 text-neutral-400 hover:text-red-600 hover:bg-red-50 rounded-lg cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Add / Edit Coach Modal */}
      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setModalOpen(false)}
        >
          <form
            onSubmit={handleSave}
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl max-w-2xl w-full p-6 shadow-xl border border-neutral-200 max-h-[90vh] overflow-y-auto space-y-5"
          >
            <div className="flex items-center justify-between pb-3 border-b border-neutral-100">
              <div className="flex items-center gap-2">
                <Bus className="w-5 h-5 text-[#FF5C00]" />
                <h3 className="text-lg font-bold text-[#0D0D0F]">
                  {form.id ? t.dashboard.fleet.editVehicle : t.dashboard.fleet.addVehicle}
                </h3>
              </div>
              <button
                type="button"
                aria-label="Close modal"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg text-neutral-500 hover:bg-neutral-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-neutral-600 mb-1">
                  {t.dashboard.fleet.name} *
                </label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                  className="w-full px-3 py-2 text-sm border border-neutral-200 rounded-xl"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-neutral-600 mb-1">
                  {t.dashboard.fleet.category} *
                </label>
                <input
                  type="text"
                  required
                  value={form.category}
                  onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
                  className="w-full px-3 py-2 text-sm border border-neutral-200 rounded-xl"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-neutral-600 mb-1">
                  {t.dashboard.fleet.seats} *
                </label>
                <input
                  type="number"
                  min={4}
                  max={150}
                  required
                  value={form.seats}
                  onChange={(e) => setForm((f) => ({ ...f, seats: Number(e.target.value) }))}
                  className="w-full px-3 py-2 text-sm font-mono border border-neutral-200 rounded-xl"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-neutral-600 mb-1">
                  {t.dashboard.fleet.luggage}
                </label>
                <input
                  type="number"
                  min={0}
                  max={300}
                  value={form.luggageCapacity}
                  onChange={(e) => setForm((f) => ({ ...f, luggageCapacity: e.target.value }))}
                  className="w-full px-3 py-2 text-sm font-mono border border-neutral-200 rounded-xl"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-neutral-600 mb-1">
                  {t.dashboard.fleet.transmission}
                </label>
                <input
                  type="text"
                  value={form.transmission}
                  onChange={(e) => setForm((f) => ({ ...f, transmission: e.target.value }))}
                  placeholder="Automatic / Manual"
                  className="w-full px-3 py-2 text-sm border border-neutral-200 rounded-xl"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-neutral-600 mb-1">
                  {t.dashboard.fleet.downtimeFee} *
                </label>
                <input
                  type="number"
                  min={0}
                  step="1"
                  required
                  value={form.downtimeFee}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, downtimeFee: Number(e.target.value) }))
                  }
                  className="w-full px-3 py-2 text-sm font-mono border border-neutral-200 rounded-xl"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-neutral-600 mb-1">
                  {t.dashboard.fleet.features}
                </label>
                <input
                  type="text"
                  value={form.featuresText}
                  onChange={(e) => setForm((f) => ({ ...f, featuresText: e.target.value }))}
                  placeholder="Reclining seats, Air conditioning, USB charging, WC"
                  className="w-full px-3 py-2 text-sm border border-neutral-200 rounded-xl"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-neutral-600 mb-1">
                  {t.dashboard.fleet.description}
                </label>
                <textarea
                  rows={2}
                  value={form.description}
                  onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                  className="w-full px-3 py-2 text-sm border border-neutral-200 rounded-xl"
                />
              </div>
            </div>

            {/* Per-Bus Custom Pricing & MITMS Observatorio nº 47 Preset */}
            <div className="space-y-4 pt-3 border-t border-neutral-100">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h4 className="text-sm font-bold text-[#0D0D0F]">
                    Pricing &amp; Cost Rules (Per Bus)
                  </h4>
                  <p className="text-[11px] text-neutral-500">
                    Leave rate fields blank to inherit global Pricing Settings. Wheelchair surcharge is always a flat % once per booking.
                  </p>
                </div>
              </div>

              {/* Observatorio nº 47 Preset Loader */}
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex flex-wrap items-end gap-2.5">
                <div className="flex-1 min-w-[140px]">
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    MITMS Observatorio Tier
                  </label>
                  <select
                    value={form.observatorioTier}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, observatorioTier: e.target.value as ObservatorioTier }))
                    }
                    className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg"
                  >
                    <option value="over_55">Autocar &gt; 55 plazas</option>
                    <option value="39_55">Autocar 39–55 plazas</option>
                    <option value="26_38">Autocar 26–38 plazas</option>
                    <option value="10_25">Microbús 10–25 plazas</option>
                    <option value="custom">Custom</option>
                  </select>
                </div>
                <div className="flex-1 min-w-[140px]">
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Cost Scenario (Oct 2026)
                  </label>
                  <select
                    value={form.observatorioScenario}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, observatorioScenario: e.target.value as ObservatorioScenario }))
                    }
                    className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg"
                  >
                    <option value="bajo">Coste personal más bajo</option>
                    <option value="media">Media nacional</option>
                    <option value="alto">Coste personal más alto</option>
                    <option value="custom">Custom</option>
                  </select>
                </div>
                <button
                  type="button"
                  onClick={applyObservatorioPreset}
                  className="px-3 py-1.5 text-xs font-semibold text-white bg-slate-800 hover:bg-slate-900 rounded-lg cursor-pointer"
                >
                  Apply Preset
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-neutral-600 mb-1">
                    Pricing Mode
                  </label>
                  <select
                    value={form.pricingMode}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, pricingMode: e.target.value as VehiclePricingMode }))
                    }
                    className="w-full px-3 py-2 text-sm border border-neutral-200 rounded-xl"
                  >
                    <option value="per_km">Per KM (classic)</option>
                    <option value="mixed">Mixed (Hour + KM)</option>
                    <option value="per_hour">Per Hour</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-neutral-600 mb-1">
                    One-Way €/km
                  </label>
                  <input
                    type="number"
                    min={0}
                    step="0.0001"
                    value={form.oneWayRatePerKm}
                    onChange={(e) => setForm((f) => ({ ...f, oneWayRatePerKm: e.target.value }))}
                    placeholder="Global default"
                    className="w-full px-3 py-2 text-sm font-mono border border-neutral-200 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-neutral-600 mb-1">
                    Return €/km
                  </label>
                  <input
                    type="number"
                    min={0}
                    step="0.0001"
                    value={form.returnRatePerKm}
                    onChange={(e) => setForm((f) => ({ ...f, returnRatePerKm: e.target.value }))}
                    placeholder="Global default"
                    className="w-full px-3 py-2 text-sm font-mono border border-neutral-200 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-neutral-600 mb-1">
                    Hourly Rate (€/h)
                  </label>
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    value={form.hourlyRate}
                    onChange={(e) => setForm((f) => ({ ...f, hourlyRate: e.target.value }))}
                    placeholder="e.g. 68.56"
                    className="w-full px-3 py-2 text-sm font-mono border border-neutral-200 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-neutral-600 mb-1">
                    Mixed: Hourly Part (€/h)
                  </label>
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    value={form.mixedHourlyRate}
                    onChange={(e) => setForm((f) => ({ ...f, mixedHourlyRate: e.target.value }))}
                    placeholder="e.g. 42.09"
                    className="w-full px-3 py-2 text-sm font-mono border border-neutral-200 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-neutral-600 mb-1">
                    Mixed: KM Part (€/km)
                  </label>
                  <input
                    type="number"
                    min={0}
                    step="0.0001"
                    value={form.mixedKmRate}
                    onChange={(e) => setForm((f) => ({ ...f, mixedKmRate: e.target.value }))}
                    placeholder="e.g. 0.7330"
                    className="w-full px-3 py-2 text-sm font-mono border border-neutral-200 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-neutral-600 mb-1">
                    Downtime Mode
                  </label>
                  <select
                    value={form.downtimePricingMode}
                    onChange={(e) =>
                      setForm((f) => ({
                        ...f,
                        downtimePricingMode: e.target.value as '' | DowntimePricingMode,
                      }))
                    }
                    className="w-full px-3 py-2 text-sm border border-neutral-200 rounded-xl"
                  >
                    <option value="">Inherit global</option>
                    <option value="fixed">Fixed per booking</option>
                    <option value="per_idle_day">Per idle day</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-neutral-600 mb-1">
                    Wheelchair % (flat once)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={200}
                    step="0.5"
                    value={form.wheelchairSurchargePercent}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, wheelchairSurchargePercent: Number(e.target.value) }))
                    }
                    className="w-full px-3 py-2 text-sm font-mono border border-neutral-200 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-neutral-600 mb-1">
                    Wheelchair % Applies To
                  </label>
                  <select
                    value={form.wheelchairSurchargeBase}
                    onChange={(e) =>
                      setForm((f) => ({
                        ...f,
                        wheelchairSurchargeBase: e.target.value as WheelchairSurchargeBase,
                      }))
                    }
                    className="w-full px-3 py-2 text-sm border border-neutral-200 rounded-xl"
                  >
                    <option value="base_only">Base fare only</option>
                    <option value="total">Base + Downtime</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-neutral-600 mb-1">
                    Extra Suitcase Fee (€)
                  </label>
                  <input
                    type="number"
                    min={0}
                    step="0.5"
                    value={form.extraSuitcaseFee}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, extraSuitcaseFee: Number(e.target.value) }))
                    }
                    className="w-full px-3 py-2 text-sm font-mono border border-neutral-200 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-neutral-600 mb-1">
                    Default Tolls/Parking (€)
                  </label>
                  <input
                    type="number"
                    min={0}
                    step="1"
                    value={form.tollsAndParking}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, tollsAndParking: Number(e.target.value) }))
                    }
                    className="w-full px-3 py-2 text-sm font-mono border border-neutral-200 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-neutral-600 mb-1">
                    Margin % / IVA %
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="number"
                      min={0}
                      max={200}
                      step="0.5"
                      aria-label="Commercial margin percent"
                      placeholder="Margin %"
                      value={form.marginPercent}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, marginPercent: Number(e.target.value) }))
                      }
                      className="w-1/2 px-2.5 py-2 text-sm font-mono border border-neutral-200 rounded-xl"
                    />
                    <input
                      type="number"
                      min={0}
                      max={50}
                      step="0.5"
                      aria-label="VAT percent"
                      placeholder="IVA %"
                      value={form.vatPercent}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, vatPercent: Number(e.target.value) }))
                      }
                      className="w-1/2 px-2.5 py-2 text-sm font-mono border border-neutral-200 rounded-xl"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Multi-Photo Upload & Main Photo Selection */}
            <div className="space-y-3 pt-2 border-t border-neutral-100">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-neutral-600">
                  {t.dashboard.fleet.photos}
                </label>
                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#0D0D0F] bg-neutral-100 hover:bg-neutral-200 rounded-lg cursor-pointer">
                  {uploading ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Upload className="w-3.5 h-3.5" />
                  )}
                  <span>{t.dashboard.fleet.uploadPhoto}</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/avif"
                    multiple
                    onChange={handlePhotoUpload}
                    className="sr-only"
                  />
                </label>
              </div>

              <div className="grid grid-cols-3 sm:grid-cols-4 gap-3">
                {form.photos.map((url) => {
                  const isMain = url === form.mainPhoto;
                  return (
                    <div
                      key={url}
                      className={`relative rounded-xl overflow-hidden border ${
                        isMain ? 'border-[#FF5C00] ring-2 ring-[#FF5C00]/25' : 'border-neutral-200'
                      }`}
                    >
                      <img src={url} alt="Coach" className="w-full h-20 object-cover" />
                      <div className="p-1.5 bg-white flex items-center justify-between gap-1 text-[10px]">
                        <button
                          type="button"
                          onClick={() => setForm((f) => ({ ...f, mainPhoto: url }))}
                          className={`inline-flex items-center gap-0.5 font-semibold cursor-pointer ${
                            isMain ? 'text-[#FF5C00]' : 'text-neutral-600 hover:text-[#0D0D0F]'
                          }`}
                        >
                          <Star className={`w-3 h-3 ${isMain ? 'fill-current' : ''}`} />
                          <span>{isMain ? t.dashboard.fleet.mainLabel : t.dashboard.fleet.setMain}</span>
                        </button>
                        {form.photos.length > 1 && (
                          <button
                            type="button"
                            aria-label="Remove photo"
                            onClick={() =>
                              setForm((f) => {
                                const remaining = f.photos.filter((p) => p !== url);
                                return {
                                  ...f,
                                  photos: remaining,
                                  mainPhoto:
                                    f.mainPhoto === url ? remaining[0] || '' : f.mainPhoto,
                                };
                              })
                            }
                            className="text-neutral-400 hover:text-red-600 cursor-pointer"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <label className="flex items-center gap-2.5 text-sm font-medium text-[#0D0D0F] cursor-pointer">
              <input
                type="checkbox"
                checked={form.enabled}
                onChange={(e) => setForm((f) => ({ ...f, enabled: e.target.checked }))}
                className="w-4 h-4 accent-[#FF5C00]"
              />
              <span>{t.dashboard.fleet.enabled}</span>
            </label>

            {error && (
              <div
                role="alert"
                className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700"
              >
                {error}
              </div>
            )}

            <div className="pt-3 border-t border-neutral-100 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="px-4 py-2 text-sm font-semibold text-neutral-700 bg-neutral-100 rounded-xl cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2 text-sm font-semibold text-white bg-gradient-to-r from-[#FF6B00] to-[#E04A00] rounded-xl flex items-center gap-2 cursor-pointer"
              >
                {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>{t.dashboard.fleet.saveVehicle}</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Confirm Vehicle Delete */}
      {confirmDelete && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
          onClick={() => setConfirmDelete(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-xl border border-neutral-200 space-y-4"
          >
            <h3 className="text-base font-bold text-[#0D0D0F]">{confirmDelete.name}</h3>
            <p className="text-sm text-neutral-600">{t.dashboard.fleet.confirmDeleteVehicle}</p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmDelete(null)}
                className="px-4 py-2 text-sm font-semibold text-neutral-700 bg-neutral-100 rounded-xl cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => handleDelete(confirmDelete)}
                className="px-4 py-2 text-sm font-semibold text-white bg-red-600 rounded-xl cursor-pointer"
              >
                {t.dashboard.fleet.deleteVehicle}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
