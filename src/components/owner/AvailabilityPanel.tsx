import React, { useMemo, useState } from 'react';
import { CalendarOff, ChevronLeft, ChevronRight, Loader2, Trash2 } from 'lucide-react';
import type { TranslationBundle } from '../../i18n/translations';
import type { AvailabilityBlock, BookingRecord, Vehicle } from '../../types/booking';
import { hasDateRangeOverlap } from '../../utils/pricing';

interface AvailabilityPanelProps {
  t: TranslationBundle;
  vehicles: Vehicle[];
  bookings: BookingRecord[];
  blocks: AvailabilityBlock[];
  authHeaders: () => Promise<HeadersInit>;
  onMutated: () => Promise<void>;
}

export const AvailabilityPanel: React.FC<AvailabilityPanelProps> = ({
  t,
  vehicles,
  bookings,
  blocks,
  authHeaders,
  onMutated,
}) => {
  const [monthCursor, setMonthCursor] = useState(() => {
    const now = new Date();
    return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
  });

  const [vehicleId, setVehicleId] = useState<number>(vehicles[0]?.id || 0);
  const [startDate, setStartDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [endDate, setEndDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [reason, setReason] = useState<'manual_block' | 'maintenance'>('manual_block');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const year = monthCursor.getUTCFullYear();
  const month = monthCursor.getUTCMonth();
  const daysInMonth = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  const monthLabel = monthCursor.toLocaleDateString('en-GB', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  });

  const days = useMemo(() => {
    return Array.from({ length: daysInMonth }, (_, i) => {
      const dayNum = i + 1;
      const iso = `${year}-${String(month + 1).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`;
      return { dayNum, iso };
    });
  }, [year, month, daysInMonth]);

  const manualBlocks = useMemo(
    () => blocks.filter((b) => b.reason !== 'booking'),
    [blocks]
  );

  const getCellStatus = (vId: number, iso: string) => {
    const manual = blocks.find(
      (b) =>
        b.vehicleId === vId &&
        b.reason !== 'booking' &&
        hasDateRangeOverlap(iso, iso, b.startDate, b.endDate)
    );
    if (manual) {
      return {
        type: 'blocked' as const,
        label: manual.notes || manual.reason,
        short: 'BLK',
      };
    }

    const activeBooking = bookings.find((b) => {
      if (b.vehicleId !== vId || b.status === 'cancelled') return false;
      const end = b.tripType === 'return' && b.returnDate ? b.returnDate : b.outboundDate;
      return hasDateRangeOverlap(iso, iso, b.outboundDate, end);
    });

    if (activeBooking) {
      const isIdle =
        activeBooking.tripType === 'return' &&
        activeBooking.returnDate &&
        iso > activeBooking.outboundDate &&
        iso < activeBooking.returnDate;

      const isConfirmed =
        activeBooking.status === 'confirmed' || activeBooking.status === 'completed';

      return {
        type: isConfirmed ? ('confirmed' as const) : ('pending' as const),
        label: `${activeBooking.reference} · ${activeBooking.customer?.fullName || ''} ${
          isIdle ? '(Idle day)' : ''
        }`,
        short: isIdle ? 'IDL' : iso === activeBooking.outboundDate ? 'OUT' : 'RET',
      };
    }

    return null;
  };

  const handleCreateBlock = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetVehicleId = vehicleId || vehicles[0]?.id;
    if (!targetVehicleId) return;
    setSaving(true);
    setError(null);
    try {
      const headers = await authHeaders();
      const res = await fetch('/api/owner/availability', {
        method: 'POST',
        headers: { ...headers, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          vehicleId: targetVehicleId,
          startDate,
          endDate,
          reason,
          notes: notes.trim() || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not create block.');
      setNotes('');
      await onMutated();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to block dates.');
    } finally {
      setSaving(false);
    }
  };

  const handleRemoveBlock = async (id: number) => {
    const headers = await authHeaders();
    await fetch(`/api/owner/availability/${id}`, {
      method: 'DELETE',
      headers,
    });
    await onMutated();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#0D0D0F]">{t.dashboard.calendar.title}</h2>
          <p className="text-sm text-neutral-500 mt-1">{t.dashboard.calendar.subtitle}</p>
        </div>

        <div className="inline-flex items-center gap-2 bg-white border border-neutral-200 rounded-xl p-1">
          <button
            type="button"
            aria-label="Previous month"
            onClick={() =>
              setMonthCursor(new Date(Date.UTC(year, month - 1, 1)))
            }
            className="p-2 rounded-lg hover:bg-neutral-100 cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="px-3 text-sm font-bold text-[#0D0D0F] min-w-[140px] text-center">
            {monthLabel}
          </span>
          <button
            type="button"
            aria-label="Next month"
            onClick={() =>
              setMonthCursor(new Date(Date.UTC(year, month + 1, 1)))
            }
            className="p-2 rounded-lg hover:bg-neutral-100 cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap items-center gap-5 text-xs text-neutral-600">
        <span className="inline-flex items-center gap-2">
          <span className="w-3 h-3 rounded bg-emerald-600" />
          {t.dashboard.calendar.confirmedLegend}
        </span>
        <span className="inline-flex items-center gap-2">
          <span className="w-3 h-3 rounded bg-[#FF5C00]" />
          {t.dashboard.calendar.pendingLegend}
        </span>
        <span className="inline-flex items-center gap-2">
          <span className="w-3 h-3 rounded bg-[#0D0D0F]" />
          {t.dashboard.calendar.blockedLegend}
        </span>
      </div>

      {/* Monthly Matrix */}
      <div className="bg-white border border-neutral-200 rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-xs">
            <thead>
              <tr className="bg-[#FAFAFB] border-b border-neutral-200">
                <th className="py-2.5 px-3 text-left font-semibold text-neutral-600 sticky left-0 bg-[#FAFAFB] z-10 min-w-[165px] border-r border-neutral-200">
                  Coach
                </th>
                {days.map((d) => (
                  <th
                    key={d.iso}
                    className="py-2 px-0.5 text-center font-mono text-[10px] font-semibold text-neutral-500 min-w-[24px]"
                  >
                    {d.dayNum}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {vehicles.map((v) => (
                <tr key={v.id}>
                  <td className="py-2.5 px-3 font-semibold text-[#0D0D0F] sticky left-0 bg-white z-10 border-r border-neutral-200 whitespace-nowrap">
                    {v.name}{' '}
                    <span className="font-mono text-[11px] text-neutral-400">({v.seats})</span>
                  </td>
                  {days.map((d) => {
                    const cell = getCellStatus(v.id, d.iso);
                    return (
                      <td
                        key={d.iso}
                        title={cell ? cell.label : `${v.name}: Available`}
                        className="p-0.5 text-center"
                      >
                        {cell ? (
                          <div
                            className={`h-7 rounded text-[9px] font-mono font-bold text-white flex items-center justify-center ${
                              cell.type === 'confirmed'
                                ? 'bg-emerald-600'
                                : cell.type === 'pending'
                                  ? 'bg-[#FF5C00]'
                                  : 'bg-[#0D0D0F]'
                            }`}
                          >
                            {cell.short}
                          </div>
                        ) : (
                          <div className="h-7 rounded bg-neutral-50" />
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Block Dates Form + Existing Manual Blocks */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <form
          onSubmit={handleCreateBlock}
          className="lg:col-span-5 bg-white border border-neutral-200 rounded-2xl p-5 space-y-4"
        >
          <div className="flex items-center gap-2">
            <CalendarOff className="w-4 h-4 text-[#FF5C00]" />
            <h3 className="text-sm font-bold text-[#0D0D0F]">{t.dashboard.calendar.addBlock}</h3>
          </div>

          <div>
            <label className="block text-xs font-semibold text-neutral-600 mb-1">
              {t.dashboard.calendar.selectVehicle}
            </label>
            <select
              value={vehicleId || vehicles[0]?.id || ''}
              onChange={(e) => setVehicleId(Number(e.target.value))}
              className="w-full px-3 py-2 text-sm border border-neutral-200 rounded-xl"
            >
              {vehicles.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.name} ({v.seats} seats)
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-neutral-600 mb-1">
                {t.dashboard.calendar.startDate}
              </label>
              <input
                type="date"
                required
                value={startDate}
                onChange={(e) => {
                  setStartDate(e.target.value);
                  if (endDate < e.target.value) setEndDate(e.target.value);
                }}
                className="w-full px-3 py-2 text-sm border border-neutral-200 rounded-xl"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-neutral-600 mb-1">
                {t.dashboard.calendar.endDate}
              </label>
              <input
                type="date"
                required
                min={startDate}
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-neutral-200 rounded-xl"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-neutral-600 mb-1">
              {t.dashboard.calendar.reason}
            </label>
            <select
              value={reason}
              onChange={(e) => setReason(e.target.value as 'manual_block' | 'maintenance')}
              className="w-full px-3 py-2 text-sm border border-neutral-200 rounded-xl"
            >
              <option value="manual_block">Unavailable / Reserved offline</option>
              <option value="maintenance">Scheduled maintenance</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-neutral-600 mb-1">
              {t.dashboard.calendar.notes}
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Optional note"
              className="w-full px-3 py-2 text-sm border border-neutral-200 rounded-xl"
            />
          </div>

          {error && <p className="text-xs text-red-600 font-medium">{error}</p>}

          <button
            type="submit"
            disabled={saving}
            className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-[#0D0D0F] hover:bg-neutral-800 rounded-xl flex items-center justify-center gap-2 cursor-pointer"
          >
            {saving && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>{t.dashboard.calendar.createBlock}</span>
          </button>
        </form>

        <div className="lg:col-span-7 bg-white border border-neutral-200 rounded-2xl p-5 space-y-3">
          <h3 className="text-sm font-bold text-[#0D0D0F]">Manual Unavailability Blocks</h3>
          {manualBlocks.length === 0 ? (
            <p className="text-sm text-neutral-500 py-6 text-center">
              No manual unavailability dates configured.
            </p>
          ) : (
            <ul className="divide-y divide-neutral-100">
              {manualBlocks.map((blk) => {
                const veh = vehicles.find((v) => v.id === blk.vehicleId);
                return (
                  <li key={blk.id} className="py-3 flex items-center justify-between gap-4">
                    <div>
                      <p className="text-sm font-semibold text-[#0D0D0F]">
                        {veh?.name || `Coach #${blk.vehicleId}`}
                      </p>
                      <p className="text-xs font-mono text-neutral-500">
                        {blk.startDate} → {blk.endDate} · {blk.reason}
                        {blk.notes ? ` · ${blk.notes}` : ''}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemoveBlock(blk.id)}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-red-600 hover:underline cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>{t.dashboard.calendar.removeBlock}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
};
