import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Download,
  History,
  Loader2,
  RefreshCw,
  RotateCcw,
  Search,
  X,
} from 'lucide-react';
import type { PaymentRecord, PaymentStatus } from '../../types/booking';
import { formatEur } from '../../utils/pricing';

interface PaymentStats {
  totalTransactions: number;
  paidCount: number;
  pendingCount: number;
  failedCount: number;
  cancelledCount: number;
  refundedCount: number;
  totalCollected: number;
  totalRefunded: number;
  netRevenue: number;
}

interface PaymentsPanelProps {
  authHeaders: () => Promise<HeadersInit>;
  onMutated?: () => Promise<void>;
}

const BADGE_MAP: Record<PaymentStatus, { label: string; cls: string }> = {
  paid: { label: 'Paid', cls: 'bg-emerald-100 text-emerald-800 border-emerald-200' },
  pending: { label: 'Pending', cls: 'bg-amber-100 text-amber-800 border-amber-200' },
  processing: { label: 'Processing', cls: 'bg-blue-100 text-blue-800 border-blue-200' },
  failed: { label: 'Failed', cls: 'bg-red-100 text-red-800 border-red-200' },
  cancelled: { label: 'Cancelled', cls: 'bg-slate-100 text-slate-700 border-slate-200' },
  refunded: { label: 'Refunded', cls: 'bg-indigo-100 text-indigo-800 border-indigo-200' },
  partially_refunded: { label: 'Partially Refunded', cls: 'bg-indigo-100 text-indigo-800 border-indigo-200' },
  unpaid: { label: 'Unpaid', cls: 'bg-slate-100 text-slate-600 border-slate-200' },
};

export const PaymentsPanel: React.FC<PaymentsPanelProps> = ({ authHeaders, onMutated }) => {
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [stats, setStats] = useState<PaymentStats | null>(null);
  const [stripeMode, setStripeMode] = useState<string | null>(null);
  const [stripeConfigured, setStripeConfigured] = useState(false);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const [refundTarget, setRefundTarget] = useState<PaymentRecord | null>(null);
  const [refundAmount, setRefundAmount] = useState('');
  const [refundReason, setRefundReason] = useState('');
  const [refunding, setRefunding] = useState(false);
  const [historyTarget, setHistoryTarget] = useState<PaymentRecord | null>(null);

  const loadPayments = useCallback(async () => {
    setLoading(true);
    try {
      const headers = await authHeaders();
      const res = await fetch('/api/owner/payments', { headers });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to load payments.');
      setPayments(data.payments || []);
      setStats(data.stats || null);
      setStripeMode(data.stripe?.mode || null);
      setStripeConfigured(Boolean(data.stripe?.configured));
    } catch (err) {
      setFeedback({ type: 'err', text: err instanceof Error ? err.message : 'Load error.' });
    } finally {
      setLoading(false);
    }
  }, [authHeaders]);

  useEffect(() => {
    void loadPayments();
  }, [loadPayments]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return payments.filter((p) => {
      if (statusFilter !== 'all' && p.status !== statusFilter) return false;
      if (!q) return true;
      return (
        p.bookingReference.toLowerCase().includes(q) ||
        (p.customerName || '').toLowerCase().includes(q) ||
        (p.customerEmail || '').toLowerCase().includes(q) ||
        (p.transactionId || '').toLowerCase().includes(q) ||
        (p.stripePaymentIntentId || '').toLowerCase().includes(q)
      );
    });
  }, [payments, search, statusFilter]);

  const handleExportCsv = async () => {
    try {
      const headers = await authHeaders();
      const res = await fetch('/api/owner/payments/export.csv', { headers });
      if (!res.ok) throw new Error('CSV export failed.');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'autocares-rehene-payments.csv';
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 5000);
    } catch (err) {
      setFeedback({ type: 'err', text: err instanceof Error ? err.message : 'Export failed.' });
    }
  };

  const handleIssueRefund = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!refundTarget) return;
    setRefunding(true);
    setFeedback(null);
    try {
      const headers = await authHeaders();
      const body: Record<string, unknown> = {
        reason: refundReason.trim() || null,
      };
      if (refundAmount.trim() !== '') {
        body.amount = Number(refundAmount);
      }
      const res = await fetch(`/api/owner/payments/${refundTarget.id}/refund`, {
        method: 'POST',
        headers: { ...headers, 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Refund failed.');
      setRefundTarget(null);
      setRefundAmount('');
      setRefundReason('');
      await loadPayments();
      if (onMutated) await onMutated();
      setFeedback({
        type: 'ok',
        text: `Refund of ${formatEur(data.refund?.amount || 0)} issued (${data.refund?.stripeRefundId}).`,
      });
    } catch (err) {
      setFeedback({ type: 'err', text: err instanceof Error ? err.message : 'Refund failed.' });
    } finally {
      setRefunding(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-[#0D0D0F]">Payments &amp; Refunds (Stripe)</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            {stripeConfigured
              ? `Stripe connected (${(stripeMode || 'test').toUpperCase()} mode)`
              : 'Stripe keys not configured in environment yet.'}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void loadPayments()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-white border border-slate-200 rounded-xl hover:bg-slate-50 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
          <button
            type="button"
            onClick={() => void handleExportCsv()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-[#0D0D0F] text-white rounded-xl hover:opacity-90 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV (Excel)</span>
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      {stats && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 tabular-nums">
          <div className="bg-white border border-slate-200 rounded-2xl p-4">
            <p className="text-xs font-semibold text-slate-500">Total Collected</p>
            <p className="text-2xl font-extrabold text-emerald-700 mt-1">{formatEur(stats.totalCollected)}</p>
            <p className="text-[11px] text-slate-500 mt-1">{stats.paidCount} paid · {stats.pendingCount} pending</p>
          </div>
          <div className="bg-white border border-slate-200 rounded-2xl p-4">
            <p className="text-xs font-semibold text-slate-500">Total Refunded</p>
            <p className="text-2xl font-extrabold text-indigo-700 mt-1">{formatEur(stats.totalRefunded)}</p>
            <p className="text-[11px] text-slate-500 mt-1">{stats.refundedCount} refunded tx</p>
          </div>
          <div className="bg-white border border-slate-200 rounded-2xl p-4">
            <p className="text-xs font-semibold text-slate-500">Net Revenue</p>
            <p className="text-2xl font-extrabold text-[#0D0D0F] mt-1">{formatEur(stats.netRevenue)}</p>
            <p className="text-[11px] text-slate-500 mt-1">{stats.totalTransactions} total records</p>
          </div>
          <div className="bg-white border border-slate-200 rounded-2xl p-4">
            <p className="text-xs font-semibold text-slate-500">Failed / Cancelled</p>
            <p className="text-2xl font-extrabold text-rose-600 mt-1">{stats.failedCount + stats.cancelledCount}</p>
            <p className="text-[11px] text-slate-500 mt-1">{stats.failedCount} failed · {stats.cancelledCount} cancelled</p>
          </div>
        </div>
      )}

      {feedback && (
        <div
          role="status"
          className={`px-4 py-3 rounded-xl text-xs font-medium flex items-center gap-2 ${
            feedback.type === 'ok'
              ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
              : 'bg-red-50 text-red-700 border border-red-200'
          }`}
        >
          {feedback.type === 'err' && <AlertCircle className="w-4 h-4 shrink-0" />}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Search & Status Filter */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search booking ref, customer name, email, or tx ID..."
            className="w-full pl-10 pr-4 py-2.5 text-sm bg-white border border-slate-200 rounded-xl"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3.5 py-2.5 text-sm bg-white border border-slate-200 rounded-xl"
        >
          <option value="all">All Statuses</option>
          <option value="paid">Paid</option>
          <option value="pending">Pending</option>
          <option value="processing">Processing</option>
          <option value="failed">Failed</option>
          <option value="cancelled">Cancelled</option>
          <option value="partially_refunded">Partially Refunded</option>
          <option value="refunded">Refunded</option>
        </select>
      </div>

      {/* Table */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        {loading ? (
          <div className="p-12 flex justify-center">
            <Loader2 className="w-6 h-6 animate-spin text-[#FF5C00]" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-12 text-center text-sm text-slate-500">No transactions found.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs sm:text-sm tabular-nums">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-4">Booking</th>
                  <th className="py-3 px-4">Customer</th>
                  <th className="py-3 px-4">Transaction ID</th>
                  <th className="py-3 px-4">Method</th>
                  <th className="py-3 px-4 text-right">Amount</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((p) => {
                  const badge = BADGE_MAP[p.status] || BADGE_MAP.pending;
                  const canRefund = p.status === 'paid' || p.status === 'partially_refunded';
                  const remaining = Math.max(0, p.amount - p.refundedAmount);
                  return (
                    <tr key={p.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4 font-bold text-[#0D0D0F] whitespace-nowrap">{p.bookingReference}</td>
                      <td className="py-3 px-4">
                        <p className="font-semibold text-slate-900">{p.customerName || '—'}</p>
                        <p className="text-xs text-slate-500">{p.customerEmail || ''}</p>
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-600 max-w-[160px] truncate" title={p.transactionId || p.stripePaymentIntentId || ''}>
                        {p.transactionId || p.stripePaymentIntentId || '—'}
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-700 whitespace-nowrap">
                        {p.cardBrand ? `${p.cardBrand.toUpperCase()} •••• ${p.cardLast4}` : p.paymentMethodType || 'Stripe'}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <p className="font-bold text-slate-900">{formatEur(p.amount)}</p>
                        {p.refundedAmount > 0 && (
                          <p className="text-[11px] text-indigo-600">-{formatEur(p.refundedAmount)} ref.</p>
                        )}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span className={`px-2.5 py-0.5 rounded-full border text-[11px] font-semibold ${badge.cls}`}>
                          {badge.label}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-500 whitespace-nowrap">
                        {(p.completedAt || p.createdAt).slice(0, 10)}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          {p.refunds && p.refunds.length > 0 && (
                            <button
                              type="button"
                              onClick={() => setHistoryTarget(p)}
                              className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer"
                              title="View refund history"
                            >
                              <History className="w-3.5 h-3.5" />
                            </button>
                          )}
                          {canRefund && remaining > 0 && (
                            <button
                              type="button"
                              onClick={() => {
                                setRefundTarget(p);
                                setRefundAmount(remaining.toFixed(2));
                                setRefundReason('');
                              }}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-semibold cursor-pointer"
                            >
                              <RotateCcw className="w-3 h-3" />
                              <span>Refund</span>
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Refund Modal */}
      {refundTarget && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setRefundTarget(null)}
        >
          <form
            onSubmit={handleIssueRefund}
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-[#0D0D0F]">Issue Stripe Refund</h3>
              <button type="button" onClick={() => setRefundTarget(null)} className="p-1 text-slate-500 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-slate-600">
              Booking <strong>{refundTarget.bookingReference}</strong> · Paid{' '}
              <strong>{formatEur(refundTarget.amount)}</strong> · Refundable:{' '}
              <strong>{formatEur(Math.max(0, refundTarget.amount - refundTarget.refundedAmount))}</strong>
            </p>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Refund Amount (EUR — leave full for complete refund)
              </label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                max={Math.max(0.01, refundTarget.amount - refundTarget.refundedAmount)}
                value={refundAmount}
                onChange={(e) => setRefundAmount(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Reason (optional)</label>
              <input
                type="text"
                value={refundReason}
                onChange={(e) => setRefundReason(e.target.value)}
                placeholder="Customer cancelled within 72h"
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setRefundTarget(null)}
                className="px-4 py-2 text-xs font-semibold bg-slate-100 rounded-xl cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={refunding}
                className="px-4 py-2 text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl inline-flex items-center gap-1.5 cursor-pointer"
              >
                {refunding && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>Confirm Refund</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Refund History Modal */}
      {historyTarget && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setHistoryTarget(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-[#0D0D0F]">Refund History · {historyTarget.bookingReference}</h3>
              <button type="button" onClick={() => setHistoryTarget(null)} className="p-1 text-slate-500 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <ul className="space-y-2.5 text-xs">
              {(historyTarget.refunds || []).map((r) => (
                <li key={r.id} className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                  <div className="flex justify-between font-bold text-slate-900">
                    <span>{formatEur(r.amount)}</span>
                    <span className="text-indigo-700">{r.status}</span>
                  </div>
                  <p className="text-slate-600">{r.stripeRefundId}</p>
                  {r.reason && <p className="text-slate-500">{r.reason}</p>}
                  <p className="text-slate-400">{r.createdAt.slice(0, 16).replace('T', ' ')} · {r.createdByEmail || 'Admin'}</p>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
};
