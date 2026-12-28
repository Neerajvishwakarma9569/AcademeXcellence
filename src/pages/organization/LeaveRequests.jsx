import React, { useCallback, useEffect, useState } from 'react';
import { Plus, Check, X, Settings } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import Model from '../../components/common/Model';
import Loader from '../../components/common/Loader';
import './CSS/LeaveRewursts.css';

const formatDate = (iso) =>
  iso ? new Date(iso).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—';

const LeaveRequests = () => {
  const { api } = useAuth();
  const [tab, setTab] = useState('requests');
  const [statusFilter, setStatusFilter] = useState('');
  const [leaves, setLeaves] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [balances, setBalances] = useState([]);
  const [policy, setPolicy] = useState({ casual: 12, sick: 10, earned: 15, paid: 12, unpaid: 30 });
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);

  const [createOpen, setCreateOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({
    employeeId: '',
    leaveType: 'casual',
    startDate: new Date().toISOString().slice(0, 10),
    endDate: new Date().toISOString().slice(0, 10),
    reason: '',
  });

  const showToast = (text, type = 'success') => setToast({ text, type });

  const fetchLeaves = useCallback(async () => {
    setLoading(true);
    try {
      const qs = statusFilter ? `?status=${statusFilter}` : '';
      const { data } = await api.get(`/leaves${qs}`);
      if (data.success) {
        setLeaves(data.data || []);
        setEmployees(data.employees || []);
        setBalances(data.balances || []);
        if (data.policy) setPolicy(data.policy);
      }
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to load leaves.', 'error');
    } finally {
      setLoading(false);
    }
  }, [api, statusFilter]);

  useEffect(() => {
    fetchLeaves();
  }, [fetchLeaves]);

  const handleCreate = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const { data } = await api.post('/leaves', form);
      showToast(data.message || 'Leave created.');
      setCreateOpen(false);
      fetchLeaves();
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to submit leave.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleReview = async (lv, status) => {
    try {
      const { data } = await api.patch(`/leaves/${lv._id}/review`, { status });
      showToast(data.message);
      fetchLeaves();
    } catch (err) {
      showToast(err.response?.data?.message || 'Action failed.', 'error');
    }
  };

  const handleSavePolicy = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const { data } = await api.put('/leaves/policy', policy);
      showToast(data.message);
      fetchLeaves();
    } catch (err) {
      showToast(err.response?.data?.message || 'Policy save failed.', 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="lv-page">
      <header className="lv-head">
        <div>
          <h1>Leave Management</h1>
          <p>Review requests, auto-sync approved attendance, manage annual limits, and track balances.</p>
        </div>
        <div className="lv-head-actions">
          <button type="button" className="lv-btn-sec" onClick={() => setTab('policy')}>
            <Settings size={15} />
            <span>Leave Policy</span>
          </button>
          <button type="button" className="lv-btn-pri" onClick={() => setCreateOpen(true)}>
            <Plus size={16} />
            <span>Add Leave Entry</span>
          </button>
        </div>
      </header>

      <div className="lv-tabs">
        <button type="button" className={`lv-tab ${tab === 'requests' ? 'active' : ''}`} onClick={() => setTab('requests')}>
          Requests &amp; History
        </button>
        <button type="button" className={`lv-tab ${tab === 'balances' ? 'active' : ''}`} onClick={() => setTab('balances')}>
          Leave Balances
        </button>
        <button type="button" className={`lv-tab ${tab === 'policy' ? 'active' : ''}`} onClick={() => setTab('policy')}>
          Types &amp; Annual Limits
        </button>
      </div>

      {toast && (
        <div className={`lv-toast ${toast.type === 'error' ? 'error' : ''}`}>
          <span>{toast.text}</span>
          <button type="button" onClick={() => setToast(null)}>✕</button>
        </div>
      )}

      {loading ? (
        <Loader label="Loading leave management..." />
      ) : tab === 'requests' ? (
        <section className="lv-card">
          <div>
            <select
              className="lv-tab"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="">All Statuses</option>
              <option value="pending">Pending</option>
              <option value="approved">Approved</option>
              <option value="rejected">Rejected</option>
            </select>
          </div>

          {leaves.length === 0 ? (
            <div className="lv-empty">No leave requests found.</div>
          ) : (
            <div className="lv-table-wrap">
              <table className="lv-table">
                <thead>
                  <tr>
                    <th>Teacher</th>
                    <th>Type</th>
                    <th>Dates</th>
                    <th>Days</th>
                    <th>Reason</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {leaves.map((lv) => (
                    <tr key={lv._id}>
                      <td>
                        <strong>{lv.employeeId?.name || 'Teacher'}</strong>
                        <span className="lv-sub">{lv.employeeId?.employeeCode || ''}</span>
                      </td>
                      <td style={{ textTransform: 'capitalize' }}>{lv.leaveType}</td>
                      <td>
                        {formatDate(lv.startDate)} – {formatDate(lv.endDate)}
                      </td>
                      <td>{lv.totalDays}</td>
                      <td>{lv.reason}</td>
                      <td>
                        <span className={`lv-pill ${lv.status}`}>{lv.status}</span>
                      </td>
                      <td>
                        {lv.status === 'pending' ? (
                          <div style={{ display: 'flex', gap: 6 }}>
                            <button type="button" className="lv-act-btn approve" onClick={() => handleReview(lv, 'approved')}>
                              <Check size={14} /> Approve
                            </button>
                            <button type="button" className="lv-act-btn reject" onClick={() => handleReview(lv, 'rejected')}>
                              <X size={14} /> Reject
                            </button>
                          </div>
                        ) : (
                          <span style={{ fontSize: '0.77rem', color: 'var(--text-muted)' }}>Reviewed</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      ) : tab === 'balances' ? (
        <section className="lv-card">
          {balances.length === 0 ? (
            <div className="lv-empty">No active employees found.</div>
          ) : (
            <div className="lv-table-wrap">
              <table className="lv-table">
                <thead>
                  <tr>
                    <th>Teacher</th>
                    <th>Casual Left</th>
                    <th>Sick Left</th>
                    <th>Earned Left</th>
                    <th>Paid Left</th>
                    <th>Unpaid Used</th>
                  </tr>
                </thead>
                <tbody>
                  {balances.map((b) => (
                    <tr key={b.employeeId}>
                      <td>
                        <strong>{b.name}</strong>
                        <span className="lv-sub">{b.employeeCode}</span>
                      </td>
                      <td>{b.casual}</td>
                      <td>{b.sick}</td>
                      <td>{b.earned}</td>
                      <td>{b.paid}</td>
                      <td>{b.unpaidUsed}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      ) : (
        <section className="lv-card">
          <h3 style={{ margin: 0 }}>Annual Leave Quotas (Days / Year)</h3>
          <form className="lv-form-grid" onSubmit={handleSavePolicy}>
            {['casual', 'sick', 'earned', 'paid', 'unpaid'].map((key) => (
              <div key={key} className="lv-field">
                <label style={{ textTransform: 'capitalize' }}>{key} Leave</label>
                <input
                  type="number"
                  min={0}
                  value={policy[key] ?? 0}
                  onChange={(e) => setPolicy((p) => ({ ...p, [key]: Number(e.target.value) }))}
                />
              </div>
            ))}
            <div style={{ display: 'flex', alignItems: 'flex-end' }}>
              <button type="submit" className="lv-btn-pri" disabled={busy}>
                {busy ? 'Saving...' : 'Save Leave Policy'}
              </button>
            </div>
          </form>
        </section>
      )}

      <Model
        isOpen={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Add Leave Request"
        size="sm"
        footer={
          <>
            <button type="button" className="lv-btn-sec" onClick={() => setCreateOpen(false)}>Cancel</button>
            <button type="submit" form="leave-form" className="lv-btn-pri" disabled={busy}>
              {busy ? 'Submitting...' : 'Submit'}
            </button>
          </>
        }
      >
        <form id="leave-form" className="lv-form-grid" onSubmit={handleCreate}>
          <div className="lv-field span-2">
            <label>Teacher *</label>
            <select value={form.employeeId} onChange={(e) => setForm((p) => ({ ...p, employeeId: e.target.value }))} required>
              <option value="">Select teacher</option>
              {employees.map((e) => (
                <option key={e._id} value={e._id}>{e.name} ({e.employeeCode})</option>
              ))}
            </select>
          </div>
          <div className="lv-field span-2">
            <label>Leave Type</label>
            <select value={form.leaveType} onChange={(e) => setForm((p) => ({ ...p, leaveType: e.target.value }))}>
              <option value="casual">Casual Leave</option>
              <option value="sick">Sick Leave</option>
              <option value="earned">Earned Leave</option>
              <option value="paid">Paid Leave</option>
              <option value="unpaid">Unpaid Leave</option>
            </select>
          </div>
          <div className="lv-field">
            <label>Start Date *</label>
            <input type="date" value={form.startDate} onChange={(e) => setForm((p) => ({ ...p, startDate: e.target.value }))} required />
          </div>
          <div className="lv-field">
            <label>End Date *</label>
            <input type="date" value={form.endDate} onChange={(e) => setForm((p) => ({ ...p, endDate: e.target.value }))} required />
          </div>
          <div className="lv-field span-2">
            <label>Reason *</label>
            <textarea rows={3} value={form.reason} onChange={(e) => setForm((p) => ({ ...p, reason: e.target.value }))} required />
          </div>
        </form>
      </Model>
    </div>
  );
};

export default LeaveRequests;
