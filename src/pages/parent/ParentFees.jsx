import React, { useCallback, useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import {
  Wallet,
  CheckCircle2,
  AlertTriangle,
  FileDown,
  CreditCard,
  Calendar,
  Info,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import Loader from '../../components/common/Loader';
import './CSS/ParentFees.css';

const formatInr = (v) =>
  `₹${Number(v || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;

const formatDate = (d) =>
  d ? new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—';

const ParentFees = () => {
  const { api } = useAuth();
  const { selectedChild, selectedChildId } = useOutletContext() || {};

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [dlBusy, setDlBusy] = useState('');

  const loadFees = useCallback(async () => {
    if (!selectedChildId) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    try {
      const res = await api.get(`/parent/fees/${selectedChildId}`);
      if (res.data?.success) setData(res.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load fee details.');
    } finally {
      setLoading(false);
    }
  }, [api, selectedChildId]);

  useEffect(() => {
    loadFees();
  }, [loadFees]);

  const handleDownloadReceipt = async (payment) => {
    setDlBusy(payment._id);
    setError('');
    try {
      const res = await api.get(`/parent/receipts/${payment._id}`, { responseType: 'blob' });
      const label = payment.receiptNo || String(payment._id).slice(-6);
      const url = window.URL.createObjectURL(new Blob([res.data], { type: 'application/pdf' }));
      const a = document.createElement('a');
      a.href = url;
      a.download = `fee-receipt-${label}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not download fee receipt PDF.');
    } finally {
      setDlBusy('');
    }
  };

  if (!selectedChildId) {
    return (
      <div className="pf-empty">
        <Wallet size={36} />
        <h3>No Student Selected</h3>
        <p>Link a student account to view fee ledger and download receipts.</p>
      </div>
    );
  }

  if (loading) return <Loader label="Loading fees & payment history..." />;

  const s = data?.summary || {};
  const payments = data?.payments || [];

  return (
    <div className="pf-page">
      <header className="pf-head">
        <div>
          <h1>Fees &amp; Payments — {selectedChild?.name || 'Student'}</h1>
          <p>{s.feeTitle || 'Annual Tuition Fee'} &bull; Session {s.academicYear || '—'}</p>
        </div>
        <span className={`pf-status-badge ${String(s.status || 'DUE').toLowerCase()}`}>
          {s.status === 'PAID' ? <CheckCircle2 size={14} /> : <AlertTriangle size={14} />}
          {s.status || 'DUE'}
        </span>
      </header>

      {error && <div className="pf-error">{error}</div>}

      {s.isOverdue && (
        <div className="pf-overdue-alert" role="alert">
          <AlertTriangle size={18} />
          <div>
            <strong>Fee Payment Overdue</strong>
            <span>{s.lateFeeInfo}</span>
          </div>
        </div>
      )}

      <section className="pf-kpis">
        <div className="pf-kpi blue"><span>Total Net Fee</span><strong>{formatInr(s.netPayable)}</strong><small>Gross: {formatInr(s.totalFee)} &bull; Disc: {formatInr(s.discount)}</small></div>
        <div className="pf-kpi success"><span>Paid Amount</span><strong>{formatInr(s.paidAmount)}</strong><small>{s.paidPercent ?? 0}% completed</small></div>
        <div className="pf-kpi danger"><span>Pending Due</span><strong>{formatInr(s.dueAmount)}</strong><small>{s.dueAmount > 0 ? 'Balance remaining' : 'All dues cleared'}</small></div>
        <div className="pf-kpi sky">
          <span><Calendar size={12} /> Due Date</span>
          <strong>{formatDate(s.dueDate)}</strong>
          <small>{s.isOverdue ? `${s.overdueDays} day(s) overdue` : s.lateFeeInfo}</small>
        </div>
      </section>

      <section className="pf-progress-card">
        <div className="pf-progress-top">
          <strong>Fee Payment Progress</strong>
          <span>{s.paidPercent ?? 0}% Paid</span>
        </div>
        <div className="pf-progress-bar">
          <div className="pf-progress-fill" style={{ width: `${Math.min(100, s.paidPercent || 0)}%` }} />
        </div>
      </section>

      {!s.gatewayConfigured && (s.dueAmount || 0) > 0 && (
        <div className="pf-gateway-note">
          <Info size={16} />
          <span>
            Online payment gateway is not currently enabled by the school. Please pay pending dues at the school accounts office — your official PDF receipt will appear below immediately after recording.
          </span>
        </div>
      )}

      <section className="pf-card">
        <div className="pf-card-head">
          <h2><CreditCard size={17} /> Payment History &amp; Receipts ({payments.length})</h2>
        </div>

        {payments.length === 0 ? (
          <p className="pf-muted">No fee payments recorded yet for {selectedChild?.name}.</p>
        ) : (
          <div className="pf-table-wrap">
            <table className="pf-table">
              <thead>
                <tr>
                  <th>Receipt No</th>
                  <th>Payment Date</th>
                  <th>Mode</th>
                  <th>Amount</th>
                  <th>Remarks</th>
                  <th>Receipt</th>
                </tr>
              </thead>
              <tbody>
                {payments.map((pm) => (
                  <tr key={pm._id}>
                    <td><strong>{pm.receiptNo || `RCP-${String(pm._id).slice(-6).toUpperCase()}`}</strong></td>
                    <td>{formatDate(pm.paidAt || pm.createdAt)}</td>
                    <td className="pf-mode">{String(pm.mode || 'cash').replace(/_/g, ' ')}</td>
                    <td className="pf-amt">{formatInr(pm.amount)}</td>
                    <td>{pm.remarks || '—'}</td>
                    <td>
                      <button
                        type="button"
                        className="pf-dl-btn"
                        disabled={dlBusy === pm._id}
                        onClick={() => handleDownloadReceipt(pm)}
                      >
                        <FileDown size={13} /> {dlBusy === pm._id ? 'Generating...' : 'PDF Receipt'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};

export default ParentFees;
