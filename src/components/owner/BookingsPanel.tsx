import React, { useMemo, useState } from 'react';
import {
  Download,
  Edit3,
  Loader2,
  Mail,
  MessageCircle,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import type { TranslationBundle } from '../../i18n/translations';
import type { BookingRecord, BookingStatus, Vehicle } from '../../types/booking';
import { buildWhatsAppUrl, formatEur } from '../../utils/pricing';

interface BookingsPanelProps {
  t: TranslationBundle;
  bookings: BookingRecord[];
  vehicles: Vehicle[];
  authHeaders: () => Promise<HeadersInit>;
  onMutated: () => Promise<void>;
}

const ALL_STATUSES: BookingStatus[] = [
  'new',
  'pending',
  'quotation_sent',
  'confirmed',
  'completed',
  'cancelled',
];

const STATUS_STYLE: Record<BookingStatus, string> = {
  new: 'text-[#FF5C00] font-semibold',
  pending: 'text-amber-700 font-semibold',
  quotation_sent: 'text-blue-700 font-semibold',
  confirmed: 'text-emerald-700 font-semibold',
  completed: 'text-neutral-700 font-semibold',
  cancelled: 'text-red-600 font-semibold',
};

export const BookingsPanel: React.FC<BookingsPanelProps> = ({
  t,
  bookings,
  vehicles,
  authHeaders,
  onMutated,
}) => {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [editing, setEditing] = useState<BookingRecord | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Edit form state
  const [editStatus, setEditStatus] = useState<BookingStatus>('new');
  const [editVehicleId, setEditVehicleId] = useState<number>(0);
  const [editOutboundDate, setEditOutboundDate] = useState('');
  const [editReturnDate, setEditReturnDate] = useState('');
  const [editPassengers, setEditPassengers] = useState(1);
  const [editDowntimeOverride, setEditDowntimeOverride] = useState('');
  const [editTollsAndParking, setEditTollsAndParking] = useState('');
  const [editTotalOverride, setEditTotalOverride] = useState('');
  const [editComments, setEditComments] = useState('');

  const openEditor = (b: BookingRecord) => {
    setEditing(b);
    setEditStatus(b.status);
    setEditVehicleId(b.vehicleId);
    setEditOutboundDate(b.outboundDate);
    setEditReturnDate(b.returnDate || '');
    setEditPassengers(b.passengers);
    setEditDowntimeOverride(b.downtimeOverride !== null ? String(b.downtimeOverride) : '');
    setEditTollsAndParking(b.tollsAndParking ? String(b.tollsAndParking) : '');
    setEditTotalOverride('');
    setEditComments(b.comments || '');
    setFeedback(null);
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return bookings.filter((b) => {
      if (statusFilter !== 'all' && b.status !== statusFilter) return false;
      if (!q) return true;
      return (
        b.reference.toLowerCase().includes(q) ||
        (b.customer?.fullName || '').toLowerCase().includes(q) ||
        (b.customer?.email || '').toLowerCase().includes(q) ||
        b.departureLocation.toLowerCase().includes(q) ||
        b.destination.toLowerCase().includes(q) ||
        (b.vehicle?.name || '').toLowerCase().includes(q)
      );
    });
  }, [bookings, search, statusFilter]);

  const handleSaveBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setBusyId(editing.id);
    setFeedback(null);
    try {
      const headers = await authHeaders();
      const body: Record<string, unknown> = {
        status: editStatus,
        vehicleId: editVehicleId,
        outboundDate: editOutboundDate,
        returnDate: editing.tripType === 'return' ? editReturnDate || null : null,
        passengers: Number(editPassengers),
        downtimeOverride:
          editDowntimeOverride.trim() === '' ? null : Number(editDowntimeOverride),
        tollsAndParking:
          editTollsAndParking.trim() === '' ? 0 : Number(editTollsAndParking),
        comments: editComments.trim() || null,
      };
      if (editTotalOverride.trim() !== '') {
        body.totalAmountOverride = Number(editTotalOverride);
      }

      const res = await fetch(`/api/owner/bookings/${editing.id}`, {
        method: 'PATCH',
        headers: { ...headers, 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to update booking.');

      await onMutated();
      setEditing(null);
      setFeedback({ type: 'ok', text: `Booking ${editing.reference} updated.` });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Update failed.',
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleEmailQuotation = async (b: BookingRecord) => {
    setBusyId(b.id);
    setFeedback(null);
    try {
      const res = await fetch(`/api/quotations/${encodeURIComponent(b.reference)}/email`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: b.customer?.email, language: b.language }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Email failed.');
      await onMutated();
      setFeedback({
        type: data.status === 'failed' ? 'err' : 'ok',
        text:
          data.status === 'sent'
            ? data.ownerCopyEmail && data.ownerCopyEmail !== data.recipientEmail
              ? `Quotation PDF emailed to ${data.recipientEmail} (copy sent to ${data.ownerCopyEmail}).`
              : `Quotation PDF emailed to ${data.recipientEmail}.`
            : data.message,
      });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Could not send email.',
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (id: number) => {
    setBusyId(id);
    setFeedback(null);
    try {
      const headers = await authHeaders();
      const res = await fetch(`/api/owner/bookings/${id}`, {
        method: 'DELETE',
        headers,
      });
      if (!res.ok) {
        const d = await res.json();
        throw new Error(d.error || 'Delete failed.');
      }
      setConfirmDeleteId(null);
      await onMutated();
      setFeedback({ type: 'ok', text: 'Booking permanently deleted.' });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Delete failed.',
      });
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-5">
      {/* Search & Status Filter */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t.dashboard.bookings.searchPlaceholder}
            className="w-full pl-10 pr-4 py-2.5 text-sm bg-white border border-neutral-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF5C00]/25 focus:border-[#FF5C00]"
          />
        </div>

        <select
          aria-label="Filter bookings by status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3.5 py-2.5 text-sm bg-white border border-neutral-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF5C00]/25"
        >
          <option value="all">{t.dashboard.bookings.allStatuses}</option>
          {ALL_STATUSES.map((st) => (
            <option key={st} value={st}>
              {t.dashboard.statuses[st]}
            </option>
          ))}
        </select>
      </div>

      {feedback && (
        <div
          role="status"
          className={`px-4 py-3 rounded-xl text-xs font-medium ${
            feedback.type === 'ok'
              ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
              : 'bg-red-50 text-red-700 border border-red-200'
          }`}
        >
          {feedback.text}
        </div>
      )}

      {/* Bookings Data Table */}
      <div className="bg-white border border-neutral-200 rounded-2xl overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-12 text-center text-sm text-neutral-500">
            {t.dashboard.bookings.noBookings}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-gradient-to-r from-indigo-50/70 via-slate-50 to-orange-50/60 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-4">{t.dashboard.bookings.ref}</th>
                  <th className="py-3 px-4">{t.dashboard.bookings.customer}</th>
                  <th className="py-3 px-4">{t.dashboard.bookings.trip}</th>
                  <th className="py-3 px-4">{t.dashboard.bookings.route}</th>
                  <th className="py-3 px-4">{t.dashboard.bookings.dates}</th>
                  <th className="py-3 px-4">{t.dashboard.bookings.bus}</th>
                  <th className="py-3 px-4 text-right">{t.dashboard.bookings.amount}</th>
                  <th className="py-3 px-4">{t.dashboard.bookings.status}</th>
                  <th className="py-3 px-4 text-right">{t.dashboard.bookings.actions}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100 text-xs sm:text-sm">
                {filtered.map((b) => (
                  <tr key={b.id} className="hover:bg-neutral-50/70 transition-colors">
                    <td className="py-3.5 px-4 font-mono text-xs font-semibold text-[#0D0D0F] whitespace-nowrap">
                      {b.reference}
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="font-semibold text-[#0D0D0F]">{b.customer?.fullName}</p>
                      <p className="text-xs text-neutral-500">
                        {b.customer?.email} · {b.customer?.phone}
                      </p>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap text-xs text-neutral-700">
                      {b.tripType === 'one_way'
                        ? t.tripTypes.oneWay.title
                        : b.tripType === 'return'
                          ? t.tripTypes.returnTrip.title
                          : t.tripTypes.valenciaTour.title}
                    </td>
                    <td className="py-3.5 px-4 max-w-[220px]">
                      <p className="truncate font-medium text-[#0D0D0F]">{b.departureLocation}</p>
                      {b.tripType !== 'valencia_tour' && (
                        <p className="truncate text-xs text-neutral-500">→ {b.destination}</p>
                      )}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-xs whitespace-nowrap tabular-nums">
                      <div>{b.outboundDate}</div>
                      {b.returnDate && (
                        <div className="text-neutral-500">
                          ↩ {b.returnDate}
                          {b.idleDays > 0 && ` (${b.idleDays}d idle)`}
                        </div>
                      )}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <p className="font-medium text-[#0D0D0F]">{b.vehicle?.name}</p>
                      <p className="text-xs text-neutral-500 tabular-nums">
                        {b.passengers} pax
                      </p>
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono font-bold text-[#0D0D0F] whitespace-nowrap tabular-nums">
                      {formatEur(b.totalAmount)}
                      {b.downtimeCharge > 0 && (
                        <div className="text-[11px] font-normal text-neutral-500">
                          incl. {formatEur(b.downtimeCharge)} idle
                        </div>
                      )}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap text-xs">
                      <span className={STATUS_STYLE[b.status]}>
                        {t.dashboard.statuses[b.status]}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          aria-label={`Manage booking ${b.reference}`}
                          onClick={() => openEditor(b)}
                          className="p-2 rounded-lg text-neutral-600 hover:bg-neutral-100 hover:text-[#0D0D0F] cursor-pointer"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <a
                          href={`/api/quotations/${encodeURIComponent(b.reference)}/pdf?download=1&lang=${b.language}`}
                          download
                          aria-label={`Download PDF ${b.reference}`}
                          className="p-2 rounded-lg text-neutral-600 hover:bg-neutral-100 hover:text-[#FF5C00]"
                        >
                          <Download className="w-4 h-4" />
                        </a>
                        <button
                          type="button"
                          aria-label={`Email quotation ${b.reference}`}
                          disabled={busyId === b.id}
                          onClick={() => handleEmailQuotation(b)}
                          className="p-2 rounded-lg text-neutral-600 hover:bg-neutral-100 hover:text-[#0D0D0F] cursor-pointer"
                        >
                          {busyId === b.id ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : (
                            <Mail className="w-4 h-4" />
                          )}
                        </button>
                        <a
                          href={buildWhatsAppUrl({
                            reference: b.reference,
                            departure: b.departureLocation,
                            destination: b.destination,
                            date: b.outboundDate,
                            passengers: b.passengers,
                            language: b.language || 'es',
                          })}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`WhatsApp for ${b.reference}`}
                          className="p-2 rounded-lg text-neutral-600 hover:bg-emerald-50 hover:text-[#25D366]"
                        >
                          <MessageCircle className="w-4 h-4" />
                        </a>
                        <button
                          type="button"
                          aria-label={`Delete booking ${b.reference}`}
                          onClick={() => setConfirmDeleteId(b.id)}
                          className="p-2 rounded-lg text-neutral-400 hover:bg-red-50 hover:text-red-600 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Booking Edit / Manage Modal */}
      {editing && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setEditing(null)}
        >
          <form
            onSubmit={handleSaveBooking}
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl max-w-xl w-full p-6 shadow-xl border border-neutral-200 max-h-[90vh] overflow-y-auto space-y-4"
          >
            <div className="flex items-center justify-between pb-3 border-b border-neutral-100">
              <div>
                <h3 className="text-lg font-bold text-[#0D0D0F]">
                  {t.dashboard.bookings.editBooking}
                </h3>
                <p className="text-xs font-mono text-[#FF5C00]">{editing.reference}</p>
              </div>
              <button
                type="button"
                aria-label="Close modal"
                onClick={() => setEditing(null)}
                className="p-1.5 rounded-lg text-neutral-500 hover:bg-neutral-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Saved Customer Filled-Up Data Summary */}
            <div className="bg-orange-50/50 rounded-xl p-3.5 border border-orange-200/60 space-y-1 text-xs">
              <p className="font-bold text-[#0D0D0F]">Customer: {editing.customer?.fullName}</p>
              {editing.customer?.companyName && (
                <p className="text-neutral-700">Company: {editing.customer.companyName}</p>
              )}
              <p className="text-neutral-700">Email: {editing.customer?.email} · Phone: {editing.customer?.phone}</p>
              <p className="text-neutral-600 font-mono">
                Luggage: {editing.luggageCount} bags {editing.intermediateStops && editing.intermediateStops.length > 0 ? `· Stops: ${editing.intermediateStops.join(' → ')}` : ''}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-neutral-600 mb-1">
                  {t.dashboard.bookings.status}
                </label>
                <select
                  value={editStatus}
                  onChange={(e) => setEditStatus(e.target.value as BookingStatus)}
                  className="w-full px-3 py-2 text-sm border border-neutral-200 rounded-xl"
                >
                  {ALL_STATUSES.map((st) => (
                    <option key={st} value={st}>
                      {t.dashboard.statuses[st]}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-600 mb-1">
                  {t.dashboard.bookings.bus}
                </label>
                <select
                  value={editVehicleId}
                  onChange={(e) => setEditVehicleId(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm border border-neutral-200 rounded-xl"
                >
                  {vehicles.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.name} ({v.seats} seats · €{v.downtimeFee} idle)
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-600 mb-1">
                  {t.form.outboundDate}
                </label>
                <input
                  type="date"
                  value={editOutboundDate}
                  onChange={(e) => setEditOutboundDate(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-neutral-200 rounded-xl"
                />
              </div>

              {editing.tripType === 'return' && (
                <div>
                  <label className="block text-xs font-semibold text-neutral-600 mb-1">
                    {t.form.returnDate}
                  </label>
                  <input
                    type="date"
                    value={editReturnDate}
                    onChange={(e) => setEditReturnDate(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-neutral-200 rounded-xl"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-neutral-600 mb-1">
                  {t.form.passengers}
                </label>
                <input
                  type="number"
                  min={1}
                  max={200}
                  value={editPassengers}
                  onChange={(e) => setEditPassengers(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm border border-neutral-200 rounded-xl font-mono"
                />
              </div>

              {editing.tripType === 'return' && (
                <div>
                  <label className="block text-xs font-semibold text-neutral-600 mb-1">
                    {t.dashboard.bookings.downtimeOverrideLabel}
                  </label>
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    value={editDowntimeOverride}
                    onChange={(e) => setEditDowntimeOverride(e.target.value)}
                    placeholder={`Auto (${editing.idleDays} idle days)`}
                    className="w-full px-3 py-2 text-sm border border-neutral-200 rounded-xl font-mono"
                  />
                  <p className="text-[11px] text-neutral-500 mt-1">
                    {t.dashboard.bookings.downtimeOverrideHint}
                  </p>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-neutral-600 mb-1">
                  Tolls &amp; Parking (EUR)
                </label>
                <input
                  type="number"
                  min={0}
                  step="0.01"
                  value={editTollsAndParking}
                  onChange={(e) => setEditTollsAndParking(e.target.value)}
                  placeholder="0.00"
                  className="w-full px-3 py-2 text-sm border border-neutral-200 rounded-xl font-mono"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-neutral-600 mb-1">
                  Custom Total Override (EUR, optional)
                </label>
                <input
                  type="number"
                  min={0}
                  step="0.01"
                  value={editTotalOverride}
                  onChange={(e) => setEditTotalOverride(e.target.value)}
                  placeholder={`Current: ${formatEur(editing.totalAmount)}`}
                  className="w-full px-3 py-2 text-sm border border-neutral-200 rounded-xl font-mono"
                />
                <p className="text-[11px] text-neutral-500 mt-1">
                  {t.dashboard.bookings.manualTotalHint}
                </p>
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-neutral-600 mb-1">
                  {t.form.comments}
                </label>
                <textarea
                  rows={2}
                  value={editComments}
                  onChange={(e) => setEditComments(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-neutral-200 rounded-xl"
                />
              </div>
            </div>

            <div className="pt-3 flex items-center justify-end gap-2.5 border-t border-neutral-100">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="px-4 py-2 text-sm font-semibold text-neutral-700 bg-neutral-100 rounded-xl cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={busyId === editing.id}
                className="px-5 py-2 text-sm font-semibold text-white bg-gradient-to-r from-[#FF6B00] to-[#E04A00] rounded-xl flex items-center gap-2 cursor-pointer"
              >
                {busyId === editing.id && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>{t.dashboard.bookings.saveChanges}</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Confirm Delete Modal */}
      {confirmDeleteId !== null && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
          onClick={() => setConfirmDeleteId(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-xl border border-neutral-200 space-y-4"
          >
            <h3 className="text-base font-bold text-[#0D0D0F]">
              {t.dashboard.bookings.deleteBooking}
            </h3>
            <p className="text-sm text-neutral-600">{t.dashboard.bookings.confirmDelete}</p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmDeleteId(null)}
                className="px-4 py-2 text-sm font-semibold text-neutral-700 bg-neutral-100 rounded-xl cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => handleDelete(confirmDeleteId)}
                className="px-4 py-2 text-sm font-semibold text-white bg-red-600 hover:bg-red-700 rounded-xl cursor-pointer"
              >
                {t.dashboard.bookings.deleteBooking}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
