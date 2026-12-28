import React, { useCallback, useEffect, useState } from 'react';
import { Plus, Search, FileDown, CheckCircle2, RotateCcw } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import Pagination from '../../components/common/Pagination';
import Model from '../../components/common/Model';
import Loader from '../../components/common/Loader';
import './CSS/Payments.css';

const formatCurrency = (val) =>
  `₹${Number(val || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;

const formatDate = (iso) =>
  iso
    ? new Date(iso).toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      })
    : '—';

const Payments = () => {
  const { api } = useAuth();

  const [payments, setPayments] = useState([]);
  const [summary, setSummary] = useState({});
  const [organizations, setOrganizations] = useState([]);
  const [plans, setPlans] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, limit: 10, totalPages: 1 });
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);

  const [toast, setToast] = useState(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [refundTarget, setRefundTarget] = useState(null);
  const [refundReason, setRefundReason] = useState('');
  const [busy, setBusy] = useState(false);

  const [form, setForm] = useState({
    organizationId: '',
    planId: '',
    amount: '',
    billingCycle: 'monthly',
    paymentMethod: 'bank_transfer',
    transactionId: '',
    status: 'paid',
    notes: '',
  });

  const showToast = (text, type = 'success') => setToast({ text, type });

  const fetchPayments = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: String(page), limit: '10' });
      if (search.trim()) params.set('search', search.trim());
      if (statusFilter) params.set('status', statusFilter);

      const { data } = await api.get(`/payments?${params.toString()}`);
      if (data.success) {
        setPayments(data.data || []);
        setSummary(data.summary || {});
        setOrganizations(data.meta?.organizations || []);
        setPlans(data.meta?.plans || []);
        setPagination(data.pagination);
      }
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to load payments.', 'error');
    } finally {
      setLoading(false);
    }
  }, [api, page, search, statusFilter]);

  useEffect(() => {
    fetchPayments();
  }, [fetchPayments]);

  const handleCreateInvoice = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const { data } = await api.post('/payments', {
        ...form,
        amount: Number(form.amount),
      });
      showToast(data.message || 'Invoice created.');
      setCreateOpen(false);
      setForm({
        organizationId: '',
        planId: '',
        amount: '',
        billingCycle: 'monthly',
        paymentMethod: 'bank_transfer',
        transactionId: '',
        status: 'paid',
        notes: '',
      });
      fetchPayments();
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to create invoice.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleStatusChange = async (paymentId, status, reason = '') => {
    setBusy(true);
    try {
      const { data } = await api.patch(`/payments/${paymentId}/status`, {
        status,
        refundReason: reason,
      });
      showToast(data.message || 'Payment updated.');
      setRefundTarget(null);
      setRefundReason('');
      fetchPayments();
    } catch (err) {
      showToast(err.response?.data?.message || 'Status update failed.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleDownloadPdf = async (payment) => {
    try {
      const response = await api.get(`/payments/${payment._id}/invoice`, {
        responseType: 'blob',
      });
      const blob = new Blob([response.data], { type: 'application/pdf' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${payment.invoiceNumber}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } catch {
      showToast('Failed to download PDF invoice.', 'error');
    }
  };

  return (
    <div className="pay-page">
      <header className="pay-header">
        <div>
          <h1>Payments &amp; Billing</h1>
          <p>Track subscription revenue, generate PDF invoices, and manage refund requests.</p>
        </div>

        <button type="button" className="pay-btn-primary" onClick={() => setCreateOpen(true)}>
          <Plus size={16} />
          <span>Generate Invoice</span>
        </button>
      </header>

      <section className="pay-summary-grid">
        <div className="pay-summary-card">
          <span>Collected Revenue</span>
          <strong style={{ color: 'var(--color-success)' }}>
            {formatCurrency(summary.paidAmount)}
          </strong>
        </div>
        <div className="pay-summary-card">
          <span>Pending Amount</span>
          <strong style={{ color: 'var(--color-warning)' }}>
            {formatCurrency(summary.pendingAmount)}
          </strong>
        </div>
        <div className="pay-summary-card">
          <span>Refunded Total</span>
          <strong style={{ color: 'var(--color-danger)' }}>
            {formatCurrency(summary.refundedAmount)}
          </strong>
        </div>
        <div className="pay-summary-card">
          <span>Failed / Refund Requests</span>
          <strong>
            {summary.failedCount || 0} / {summary.refundRequestedCount || 0}
          </strong>
        </div>
      </section>

      {toast && (
        <div className={`pay-toast ${toast.type === 'error' ? 'error' : ''}`}>
          <span>{toast.text}</span>
          <button type="button" onClick={() => setToast(null)}>
            ✕
          </button>
        </div>
      )}

      <section className="pay-card">
        <div className="pay-toolbar">
          <div className="pay-search">
            <Search size={16} />
            <input
              type="search"
              placeholder="Search invoice number, transaction ID, or organization..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
            />
          </div>

          <select
            className="pay-select"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All Statuses</option>
            <option value="paid">Paid</option>
            <option value="pending">Pending</option>
            <option value="failed">Failed</option>
            <option value="refund_requested">Refund Requested</option>
            <option value="refunded">Refunded</option>
          </select>
        </div>

        {loading ? (
          <Loader label="Loading payments & invoices..." />
        ) : payments.length === 0 ? (
          <div className="pay-empty">No payments or invoices match your filter.</div>
        ) : (
          <>
            <div className="pay-table-wrap">
              <table className="pay-table">
                <thead>
                  <tr>
                    <th>Invoice</th>
                    <th>Organization</th>
                    <th>Plan</th>
                    <th>Amount</th>
                    <th>Method</th>
                    <th>Status</th>
                    <th>Date</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {payments.map((pay) => (
                    <tr key={pay._id}>
                      <td>
                        <strong>{pay.invoiceNumber}</strong>
                        {pay.transactionId && (
                          <span className="pay-subtext">TX: {pay.transactionId}</span>
                        )}
                      </td>
                      <td>{pay.organizationId?.companyName || '—'}</td>
                      <td>
                        {pay.planId?.name || 'Custom'}
                        <span className="pay-subtext" style={{ textTransform: 'capitalize' }}>
                          {pay.billingCycle}
                        </span>
                      </td>
                      <td>
                        <strong>{formatCurrency(pay.amount)}</strong>
                      </td>
                      <td style={{ textTransform: 'capitalize' }}>
                        {String(pay.paymentMethod || '').replaceAll('_', ' ')}
                      </td>
                      <td>
                        <span className={`pay-badge ${pay.status}`}>
                          {pay.status.replaceAll('_', ' ')}
                        </span>
                      </td>
                      <td>{formatDate(pay.paidAt || pay.createdAt)}</td>
                      <td>
                        <div className="pay-actions">
                          <button
                            type="button"
                            className="pay-act-btn"
                            title="Download PDF Invoice"
                            onClick={() => handleDownloadPdf(pay)}
                          >
                            <FileDown size={14} />
                            <span>PDF</span>
                          </button>

                          {pay.status === 'pending' && (
                            <button
                              type="button"
                              className="pay-act-btn"
                              onClick={() => handleStatusChange(pay._id, 'paid')}
                            >
                              <CheckCircle2 size={14} />
                              <span>Mark Paid</span>
                            </button>
                          )}

                          {pay.status === 'paid' && (
                            <button
                              type="button"
                              className="pay-act-btn"
                              onClick={() => {
                                setRefundTarget(pay);
                                setRefundReason('');
                              }}
                            >
                              <RotateCcw size={14} />
                              <span>Refund</span>
                            </button>
                          )}

                          {pay.status === 'refund_requested' && (
                            <>
                              <button
                                type="button"
                                className="pay-act-btn"
                                onClick={() => handleStatusChange(pay._id, 'refunded')}
                              >
                                Approve
                              </button>
                              <button
                                type="button"
                                className="pay-act-btn"
                                onClick={() => handleStatusChange(pay._id, 'paid')}
                              >
                                Reject
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <Pagination
              page={pagination.page}
              totalPages={pagination.totalPages}
              total={pagination.total}
              limit={pagination.limit}
              onPageChange={setPage}
            />
          </>
        )}
      </section>

      {/* Generate Invoice Modal */}
      <Model
        isOpen={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Generate Invoice / Record Payment"
        footer={
          <>
            <button
              type="button"
              className="pay-btn-secondary"
              onClick={() => setCreateOpen(false)}
            >
              Cancel
            </button>
            <button type="submit" form="create-pay-form" className="pay-btn-primary" disabled={busy}>
              {busy ? 'Saving...' : 'Generate Invoice'}
            </button>
          </>
        }
      >
        <form id="create-pay-form" className="pay-form-grid" onSubmit={handleCreateInvoice}>
          <div className="pay-form-field">
            <label>Organization *</label>
            <select
              value={form.organizationId}
              onChange={(e) => setForm((p) => ({ ...p, organizationId: e.target.value }))}
              required
            >
              <option value="">Select organization</option>
              {organizations.map((o) => (
                <option key={o._id} value={o._id}>
                  {o.companyName}
                </option>
              ))}
            </select>
          </div>
          <div className="pay-form-field">
            <label>Plan (optional)</label>
            <select
              value={form.planId}
              onChange={(e) => {
                const pid = e.target.value;
                const plan = plans.find((x) => x._id === pid);
                setForm((prev) => ({
                  ...prev,
                  planId: pid,
                  amount: plan
                    ? String(prev.billingCycle === 'yearly' ? plan.yearlyPrice : plan.monthlyPrice)
                    : prev.amount,
                }));
              }}
            >
              <option value="">Custom charge</option>
              {plans.map((p) => (
                <option key={p._id} value={p._id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>
          <div className="pay-form-field">
            <label>Amount (INR) *</label>
            <input
              type="number"
              min={1}
              value={form.amount}
              onChange={(e) => setForm((p) => ({ ...p, amount: e.target.value }))}
              required
            />
          </div>
          <div className="pay-form-field">
            <label>Billing Cycle</label>
            <select
              value={form.billingCycle}
              onChange={(e) => setForm((p) => ({ ...p, billingCycle: e.target.value }))}
            >
              <option value="monthly">Monthly</option>
              <option value="yearly">Yearly</option>
            </select>
          </div>
          <div className="pay-form-field">
            <label>Payment Method</label>
            <select
              value={form.paymentMethod}
              onChange={(e) => setForm((p) => ({ ...p, paymentMethod: e.target.value }))}
            >
              <option value="bank_transfer">Bank Transfer</option>
              <option value="upi">UPI</option>
              <option value="card">Card</option>
              <option value="manual">Manual</option>
            </select>
          </div>
          <div className="pay-form-field">
            <label>Status</label>
            <select
              value={form.status}
              onChange={(e) => setForm((p) => ({ ...p, status: e.target.value }))}
            >
              <option value="paid">Paid</option>
              <option value="pending">Pending</option>
              <option value="failed">Failed</option>
            </select>
          </div>
          <div className="pay-form-field span-2">
            <label>Transaction Reference ID</label>
            <input
              value={form.transactionId}
              onChange={(e) => setForm((p) => ({ ...p, transactionId: e.target.value }))}
              placeholder="Optional bank / gateway reference"
            />
          </div>
          <div className="pay-form-field span-2">
            <label>Notes</label>
            <textarea
              value={form.notes}
              onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))}
              placeholder="Optional invoice notes"
            />
          </div>
        </form>
      </Model>

      {/* Refund Modal */}
      <Model
        isOpen={Boolean(refundTarget)}
        onClose={() => setRefundTarget(null)}
        title={`Process Refund — ${refundTarget?.invoiceNumber || ''}`}
        size="sm"
        footer={
          <>
            <button
              type="button"
              className="pay-btn-secondary"
              onClick={() => setRefundTarget(null)}
            >
              Cancel
            </button>
            <button
              type="button"
              className="pay-btn-primary"
              disabled={busy}
              onClick={() => handleStatusChange(refundTarget._id, 'refunded', refundReason)}
            >
              {busy ? 'Processing...' : 'Issue Refund'}
            </button>
          </>
        }
      >
        <div className="pay-form-field">
          <label>Refund Reason</label>
          <textarea
            value={refundReason}
            onChange={(e) => setRefundReason(e.target.value)}
            placeholder="Reason for issuing refund..."
          />
        </div>
      </Model>
    </div>
  );
};

export default Payments;
