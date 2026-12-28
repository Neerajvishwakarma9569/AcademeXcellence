import React, { useCallback, useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import {
  CalendarOff,
  Send,
  Paperclip,
  XCircle,
  CheckCircle2,
  AlertCircle,
  Clock,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import Loader from '../../components/common/Loader';
import './CSS/ParentLeaves.css';

const formatDate = (d) =>
  d ? new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—';

const ParentLeaves = () => {
  const { api } = useAuth();
  const { selectedChildId, childrenList = [] } = useOutletContext() || {};

  const [leaves, setLeaves] = useState([]);
  const [counts, setCounts] = useState({ total: 0, pending: 0, approved: 0, rejected: 0, cancelled: 0 });
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [statusFilter, setStatusFilter] = useState('');
  const [toast, setToast] = useState(null);

  const [form, setForm] = useState({
    studentId: selectedChildId || '',
    leaveType: 'sick',
    startDate: new Date().toISOString().slice(0, 10),
    endDate: new Date().toISOString().slice(0, 10),
    reason: '',
    document: null,
  });

  useEffect(() => {
    if (selectedChildId) {
      setForm((p) => ({ ...p, studentId: selectedChildId }));
    }
  }, [selectedChildId]);

  const loadLeaves = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (selectedChildId) qs.set('studentId', selectedChildId);
      if (statusFilter) qs.set('status', statusFilter);
      const { data } = await api.get(`/parent/leave?${qs.toString()}`);
      if (data?.success) {
        setLeaves(data.data || []);
        setCounts(data.counts || {});
      }
    } catch (err) {
      setToast({ type: 'error', text: err.response?.data?.message || 'Failed to load leave requests.' });
    } finally {
      setLoading(false);
    }
  }, [api, selectedChildId, statusFilter]);

  useEffect(() => {
    loadLeaves();
  }, [loadLeaves]);

  const calcDays = () => {
    const s = new Date(form.startDate);
    const e = new Date(form.endDate);
    if (Number.isNaN(s.getTime()) || Number.isNaN(e.getTime()) || e < s) return 0;
    return Math.floor((e.getTime() - s.getTime()) / 86400000) + 1;
  };

  const handleApply = async (e) => {
    e.preventDefault();
    if (!form.studentId) {
      setToast({ type: 'error', text: 'Please select a child.' });
      return;
    }
    setBusy(true);
    setToast(null);
    try {
      const fd = new FormData();
      fd.append('studentId', form.studentId);
      fd.append('leaveType', form.leaveType);
      fd.append('startDate', form.startDate);
      fd.append('endDate', form.endDate);
      fd.append('reason', form.reason.trim());
      if (form.document) fd.append('document', form.document);

      const { data } = await api.post('/parent/leave', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setToast({ type: 'success', text: data?.message || 'Leave request submitted.' });
      setForm((p) => ({ ...p, reason: '', document: null }));
      loadLeaves();
    } catch (err) {
      setToast({ type: 'error', text: err.response?.data?.message || 'Could not submit leave request.' });
    } finally {
      setBusy(false);
    }
  };

  const handleCancel = async (leaveId) => {
    if (!window.confirm('Cancel this pending leave request?')) return;
    try {
      await api.put(`/parent/leave/${leaveId}/cancel`);
      setToast({ type: 'success', text: 'Leave request cancelled.' });
      loadLeaves();
    } catch (err) {
      setToast({ type: 'error', text: err.response?.data?.message || 'Could not cancel request.' });
    }
  };

  const totalDaysPreview = calcDays();

  return (
    <div className="plv-page">
      <header className="plv-head">
        <div>
          <h1>Student Leave Requests</h1>
          <p>Apply for student leave, attach supporting documents, and track school approvals.</p>
        </div>
      </header>

      {toast && (
        <div className={`plv-toast ${toast.type}`}>
          {toast.type === 'success' ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
          <span>{toast.text}</span>
          <button type="button" onClick={() => setToast(null)}>✕</button>
        </div>
      )}

      <section className="plv-kpis">
        <div className="plv-kpi"><span>Total</span><strong>{counts.total ?? 0}</strong></div>
        <div className="plv-kpi pending"><span>Pending</span><strong>{counts.pending ?? 0}</strong></div>
        <div className="plv-kpi approved"><span>Approved</span><strong>{counts.approved ?? 0}</strong></div>
        <div className="plv-kpi rejected"><span>Rejected</span><strong>{counts.rejected ?? 0}</strong></div>
        <div className="plv-kpi cancelled"><span>Cancelled</span><strong>{counts.cancelled ?? 0}</strong></div>
      </section>

      <div className="plv-grid">
        <form className="plv-card" onSubmit={handleApply}>
          <h2><CalendarOff size={17} /> Apply for Leave</h2>
          <div className="plv-form-grid">
            <div className="plv-field">
              <label>Student *</label>
              <select
                value={form.studentId}
                onChange={(e) => setForm((p) => ({ ...p, studentId: e.target.value }))}
                required
              >
                <option value="">-- Select Child --</option>
                {childrenList.map((c) => (
                  <option key={c._id} value={c._id}>
                    {c.name} {c.classId ? `(${c.classId.name}-${c.classId.section})` : ''}
                  </option>
                ))}
              </select>
            </div>
            <div className="plv-field">
              <label>Leave Type *</label>
              <select
                value={form.leaveType}
                onChange={(e) => setForm((p) => ({ ...p, leaveType: e.target.value }))}
              >
                <option value="sick">Sick Leave</option>
                <option value="medical">Medical Leave</option>
                <option value="casual">Casual Leave</option>
                <option value="family">Family Function</option>
                <option value="other">Other</option>
              </select>
            </div>
            <div className="plv-field">
              <label>Start Date *</label>
              <input
                type="date"
                value={form.startDate}
                onChange={(e) => setForm((p) => ({ ...p, startDate: e.target.value }))}
                required
              />
            </div>
            <div className="plv-field">
              <label>End Date *</label>
              <input
                type="date"
                value={form.endDate}
                onChange={(e) => setForm((p) => ({ ...p, endDate: e.target.value }))}
                required
              />
            </div>
            <div className="plv-field full">
              <label>Reason * ({totalDaysPreview} day(s))</label>
              <textarea
                rows={3}
                value={form.reason}
                onChange={(e) => setForm((p) => ({ ...p, reason: e.target.value }))}
                placeholder="Write a brief reason for the leave request..."
                required
              />
            </div>
            <div className="plv-field full">
              <label><Paperclip size={13} /> Supporting Document (optional PDF / Image)</label>
              <input
                type="file"
                accept=".pdf,.png,.jpg,.jpeg,.webp,.doc,.docx"
                onChange={(e) => setForm((p) => ({ ...p, document: e.target.files?.[0] || null }))}
              />
            </div>
          </div>
          <button type="submit" className="plv-btn-pri" disabled={busy || totalDaysPreview === 0}>
            <Send size={14} /> {busy ? 'Submitting...' : 'Submit Leave Request'}
          </button>
        </form>

        <section className="plv-card">
          <div className="plv-list-head">
            <h2>Leave History</h2>
            <select
              className="plv-filter"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="">All Status</option>
              <option value="pending">Pending</option>
              <option value="approved">Approved</option>
              <option value="rejected">Rejected</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>

          {loading ? (
            <Loader label="Loading leave requests..." />
          ) : leaves.length === 0 ? (
            <p className="plv-muted">No leave requests submitted yet.</p>
          ) : (
            <div className="plv-list">
              {leaves.map((lv) => (
                <article key={lv._id} className="plv-item">
                  <div className="plv-item-top">
                    <div>
                      <strong>{lv.studentId?.name || 'Student'}</strong>
                      <span className="plv-type">{lv.leaveType} leave &bull; {lv.totalDays} day(s)</span>
                    </div>
                    <span className={`plv-badge ${lv.status}`}>
                      <Clock size={11} /> {lv.status}
                    </span>
                  </div>
                  <p className="plv-dates">
                    {formatDate(lv.startDate)} → {formatDate(lv.endDate)}
                  </p>
                  <p className="plv-reason">{lv.reason}</p>
                  {lv.documentName && (
                    <a
                      href={lv.documentUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="plv-doc-link"
                    >
                      <Paperclip size={12} /> {lv.documentName}
                    </a>
                  )}
                  {lv.reviewRemarks && (
                    <p className="plv-remarks"><strong>School Remarks:</strong> {lv.reviewRemarks}</p>
                  )}
                  {lv.status === 'pending' && (
                    <button
                      type="button"
                      className="plv-cancel-btn"
                      onClick={() => handleCancel(lv._id)}
                    >
                      <XCircle size={13} /> Cancel Request
                    </button>
                  )}
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};

export default ParentLeaves;
