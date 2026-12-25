import React, { useMemo, useState } from 'react';
import { Plus, CreditCard, Trash2, Download, CheckCircle2 } from 'lucide-react';
import {
  PageHeader,
  MetricBlock,
  EmptyState,
  Modal,
  InlineBanner,
  FieldError,
  FeeStatusLabel,
  inputClass,
  labelClass,
  primaryBtnClass,
  secondaryBtnClass,
} from './ui';
import { createFeeInvoice, deleteFeeInvoice, recordFeePayment } from '../lib/academyService';
import { formatCurrency, formatDisplayDate, toCsvCell, todayISO } from '../lib/validation';
import type { FeeInvoice, Student, UserRole } from '../types/academy';

export function FeesSection({
  role,
  students,
  fees,
  onRefresh,
}: {
  role: UserRole;
  students: Student[];
  fees: FeeInvoice[];
  onRefresh: () => Promise<void>;
}) {
  const isAdmin = role === 'admin';
  const [statusFilter, setStatusFilter] = useState('all');
  const [banner, setBanner] = useState<{ kind: 'success' | 'error'; message: string } | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  // Create invoice modal
  const [createOpen, setCreateOpen] = useState(false);
  const [studentId, setStudentId] = useState('');
  const [title, setTitle] = useState('Term 2 Tuition Fee');
  const [term, setTerm] = useState('Term 2 2026');
  const [amount, setAmount] = useState('650');
  const [dueDate, setDueDate] = useState(todayISO());
  const [saving, setSaving] = useState(false);

  // Record payment modal
  const [payTarget, setPayTarget] = useState<FeeInvoice | null>(null);
  const [payAmount, setPayAmount] = useState('');
  const [payMethod, setPayMethod] = useState('Bank Transfer');

  const totals = useMemo(() => {
    const billed = fees.reduce((s, f) => s + f.amount, 0);
    const collected = fees.reduce((s, f) => s + f.paidAmount, 0);
    const due = Math.max(0, billed - collected);
    const overdueCount = fees.filter((f) => f.status === 'overdue').length;
    return { billed, collected, due, overdueCount };
  }, [fees]);

  const filtered = useMemo(() => {
    if (statusFilter === 'all') return fees;
    return fees.filter((f) => f.status === statusFilter);
  }, [fees, statusFilter]);

  const openCreate = () => {
    setFormError(null);
    setStudentId(students[0]?.id ?? '');
    setTitle('Term 2 Tuition Fee');
    setTerm('Term 2 2026');
    setAmount('650');
    const d = new Date();
    d.setDate(d.getDate() + 14);
    setDueDate(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`);
    setCreateOpen(true);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const stu = students.find((s) => s.id === studentId);
    if (!stu) {
      setFormError('Please select a student.');
      return;
    }
    setSaving(true);
    try {
      await createFeeInvoice({
        student: stu,
        title,
        term,
        amount: Number(amount),
        dueDate,
      });
      await onRefresh();
      setCreateOpen(false);
      setBanner({ kind: 'success', message: `Issued fee invoice for ${stu.fullName}.` });
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to create invoice.');
    } finally {
      setSaving(false);
    }
  };

  const openPayment = (fee: FeeInvoice) => {
    setFormError(null);
    setPayTarget(fee);
    setPayAmount(String(Math.max(0, Number((fee.amount - fee.paidAmount).toFixed(2)))));
    setPayMethod('Card');
  };

  const handlePayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payTarget) return;
    const amt = Number(payAmount);
    if (!Number.isFinite(amt) || amt <= 0) {
      setFormError('Enter a payment amount greater than zero.');
      return;
    }
    setSaving(true);
    try {
      await recordFeePayment(payTarget, amt, payMethod);
      await onRefresh();
      setPayTarget(null);
      setBanner({ kind: 'success', message: `Recorded payment of ${formatCurrency(amt)} on ${payTarget.invoiceNo}.` });
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Payment update failed.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (fee: FeeInvoice) => {
    if (!window.confirm(`Delete invoice ${fee.invoiceNo} for ${fee.studentName}?`)) return;
    try {
      await deleteFeeInvoice(fee.id);
      await onRefresh();
      setBanner({ kind: 'success', message: `Deleted ${fee.invoiceNo}.` });
    } catch (err) {
      setBanner({ kind: 'error', message: err instanceof Error ? err.message : 'Delete failed.' });
    }
  };

  const handleExportCsv = () => {
    const header = ['Invoice No', 'Student', 'Class', 'Title', 'Term', 'Amount', 'Paid', 'Due Date', 'Status', 'Receipt'];
    const rows = filtered.map((f) =>
      [f.invoiceNo, f.studentName, f.className, f.title, f.term, f.amount, f.paidAmount, f.dueDate, f.status, f.receiptRef ?? '']
        .map(toCsvCell)
        .join(',')
    );
    const blob = new Blob([[header.join(','), ...rows].join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'child-academy-fees.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Fees & Receipts"
        subtitle={
          isAdmin
            ? 'Issue student invoices, log partial or full payments, and track overdue balances.'
            : 'Review tuition invoices, payment history, and receipts.'
        }
        action={
          <>
            {fees.length > 0 && (
              <button type="button" onClick={handleExportCsv} className={secondaryBtnClass}>
                <Download className="h-4 w-4" />
                Export CSV
              </button>
            )}
            {isAdmin && (
              <button type="button" onClick={openCreate} className={primaryBtnClass}>
                <Plus className="h-4 w-4" />
                Issue Invoice
              </button>
            )}
          </>
        }
      />

      {banner && <InlineBanner kind={banner.kind} message={banner.message} onDismiss={() => setBanner(null)} />}

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricBlock label="Total Billed" value={formatCurrency(totals.billed)} />
        <MetricBlock label="Collected" value={formatCurrency(totals.collected)} />
        <MetricBlock label="Outstanding" value={formatCurrency(totals.due)} />
        <MetricBlock label="Overdue Invoices" value={totals.overdueCount} />
      </div>

      <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg w-fit">
        {['all', 'paid', 'partial', 'pending', 'overdue'].map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => setStatusFilter(st)}
            className={`px-3 py-1.5 text-xs font-medium capitalize rounded-md transition-colors cursor-pointer ${
              statusFilter === st ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {st}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<CreditCard className="h-5 w-5" />}
          title="No fee invoices found"
          description={
            isAdmin
              ? 'Issue a tuition or activity fee invoice to track family payments.'
              : 'There are no fee invoices matching this filter.'
          }
        />
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs font-medium text-slate-500">
                <tr>
                  <th className="px-5 py-3">Invoice</th>
                  <th className="px-4 py-3">Student</th>
                  <th className="px-4 py-3">Description</th>
                  <th className="px-4 py-3 text-right">Amount</th>
                  <th className="px-4 py-3 text-right">Paid</th>
                  <th className="px-4 py-3">Due</th>
                  <th className="px-4 py-3">Status</th>
                  {isAdmin && <th className="px-5 py-3 text-right">Actions</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((fee) => (
                  <tr key={fee.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3.5 whitespace-nowrap">
                      <p className="font-mono text-xs font-medium text-slate-800 tabular-nums">{fee.invoiceNo}</p>
                      {fee.receiptRef && (
                        <p className="font-mono text-[11px] text-slate-400 tabular-nums">{fee.receiptRef}</p>
                      )}
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <p className="font-semibold text-slate-900">{fee.studentName}</p>
                      <p className="text-xs text-slate-500">{fee.className}</p>
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="text-slate-800">{fee.title}</p>
                      <p className="text-xs text-slate-500">{fee.term}</p>
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono tabular-nums text-slate-900 whitespace-nowrap">
                      {formatCurrency(fee.amount)}
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono tabular-nums text-emerald-700 whitespace-nowrap">
                      {formatCurrency(fee.paidAmount)}
                    </td>
                    <td className="px-4 py-3.5 font-mono text-xs text-slate-500 tabular-nums whitespace-nowrap">
                      {formatDisplayDate(fee.dueDate)}
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <FeeStatusLabel status={fee.status} />
                    </td>
                    {isAdmin && (
                      <td className="px-5 py-3.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          {fee.status !== 'paid' && (
                            <button
                              type="button"
                              onClick={() => openPayment(fee)}
                              className="inline-flex items-center gap-1 text-xs font-semibold text-[#1D4ED8] hover:underline cursor-pointer"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              Record Payment
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => void handleDelete(fee)}
                            aria-label={`Delete ${fee.invoiceNo}`}
                            className="p-1.5 rounded-lg text-slate-500 hover:bg-red-50 hover:text-red-700 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Create Invoice Modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Issue Fee Invoice"
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label htmlFor="fee-student" className={labelClass}>Student</label>
            <select
              id="fee-student"
              required
              value={studentId}
              onChange={(e) => setStudentId(e.target.value)}
              className={inputClass}
            >
              <option value="">Select student...</option>
              {students.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.fullName} · {s.className}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="fee-title" className={labelClass}>Fee Title</label>
            <input
              id="fee-title"
              type="text"
              required
              maxLength={120}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className={inputClass}
            />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label htmlFor="fee-term" className={labelClass}>Term</label>
              <input
                id="fee-term"
                type="text"
                required
                maxLength={40}
                value={term}
                onChange={(e) => setTerm(e.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label htmlFor="fee-amount" className={labelClass}>Amount ($)</label>
              <input
                id="fee-amount"
                type="number"
                required
                min={1}
                step="0.01"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label htmlFor="fee-due" className={labelClass}>Due Date</label>
              <input
                id="fee-due"
                type="date"
                required
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className={inputClass}
              />
            </div>
          </div>
          <FieldError message={formError} />
          <div className="pt-2 flex items-center justify-end gap-2">
            <button type="button" onClick={() => setCreateOpen(false)} className={secondaryBtnClass}>
              Cancel
            </button>
            <button type="submit" disabled={saving} className={primaryBtnClass}>
              {saving ? 'Issuing...' : 'Issue Invoice'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Record Payment Modal */}
      <Modal
        open={Boolean(payTarget)}
        onClose={() => setPayTarget(null)}
        title="Record Fee Payment"
        subtitle={
          payTarget
            ? `${payTarget.invoiceNo} · Balance: ${formatCurrency(payTarget.amount - payTarget.paidAmount)}`
            : undefined
        }
      >
        <form onSubmit={handlePayment} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label htmlFor="pay-amount" className={labelClass}>Payment Amount ($)</label>
              <input
                id="pay-amount"
                type="number"
                required
                min={0.01}
                step="0.01"
                value={payAmount}
                onChange={(e) => setPayAmount(e.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label htmlFor="pay-method" className={labelClass}>Payment Method</label>
              <select
                id="pay-method"
                value={payMethod}
                onChange={(e) => setPayMethod(e.target.value)}
                className={inputClass}
              >
                <option value="Card">Card</option>
                <option value="Bank Transfer">Bank Transfer</option>
                <option value="Cash">Cash</option>
                <option value="Check">Check</option>
              </select>
            </div>
          </div>
          <FieldError message={formError} />
          <div className="pt-2 flex items-center justify-end gap-2">
            <button type="button" onClick={() => setPayTarget(null)} className={secondaryBtnClass}>
              Cancel
            </button>
            <button type="submit" disabled={saving} className={primaryBtnClass}>
              {saving ? 'Saving...' : 'Confirm Payment'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
