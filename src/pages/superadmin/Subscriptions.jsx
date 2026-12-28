import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, RefreshCw, Ban, ArrowLeft } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import Pagination from '../../components/common/Pagination';
import Model from '../../components/common/Model';
import Loader from '../../components/common/Loader';
import './CSS/Subscriptions.css';

const formatDate = (iso) =>
  iso
    ? new Date(iso).toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      })
    : '—';

const Subscriptions = () => {
  const { api } = useAuth();
  const [subscriptions, setSubscriptions] = useState([]);
  const [organizations, setOrganizations] = useState([]);
  const [plans, setPlans] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, limit: 10, totalPages: 1 });
  const [loading, setLoading] = useState(true);

  const [statusFilter, setStatusFilter] = useState('');
  const [expiringSoon, setExpiringSoon] = useState(false);
  const [page, setPage] = useState(1);

  const [toast, setToast] = useState(null);
  const [assignOpen, setAssignOpen] = useState(false);
  const [assignForm, setAssignForm] = useState({
    organizationId: '',
    planId: '',
    billingCycle: 'monthly',
    recordPayment: true,
  });
  const [busy, setBusy] = useState(false);

  const showToast = (text, type = 'success') => setToast({ text, type });

  const fetchSubscriptions = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: String(page), limit: '10' });
      if (statusFilter) params.set('status', statusFilter);
      if (expiringSoon) params.set('expiringSoon', 'true');

      const { data } = await api.get(`/subscriptions?${params.toString()}`);
      if (data.success) {
        setSubscriptions(data.data || []);
        setOrganizations(data.meta?.organizations || []);
        setPlans(data.meta?.plans || []);
        setPagination(data.pagination);
      }
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to load subscriptions.', 'error');
    } finally {
      setLoading(false);
    }
  }, [api, page, statusFilter, expiringSoon]);

  useEffect(() => {
    fetchSubscriptions();
  }, [fetchSubscriptions]);

  const handleAssign = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const { data } = await api.post('/subscriptions/assign', assignForm);
      showToast(data.message || 'Plan assigned successfully.');
      setAssignOpen(false);
      setAssignForm({ organizationId: '', planId: '', billingCycle: 'monthly', recordPayment: true });
      fetchSubscriptions();
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to assign plan.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleRenew = async (sub) => {
    try {
      await api.patch(`/subscriptions/${sub._id}/renew`, { billingCycle: sub.billingCycle });
      showToast('Subscription renewed & invoice recorded.');
      fetchSubscriptions();
    } catch (err) {
      showToast(err.response?.data?.message || 'Renewal failed.', 'error');
    }
  };

  const handleCancel = async (sub) => {
    try {
      await api.patch(`/subscriptions/${sub._id}/cancel`);
      showToast('Subscription cancelled.');
      fetchSubscriptions();
    } catch (err) {
      showToast(err.response?.data?.message || 'Cancel failed.', 'error');
    }
  };

  return (
    <div className="subs-page">
      <header className="subs-header">
        <div>
          <h1>Tenant Subscriptions</h1>
          <p>Assign plans, track expiry windows, renew billing cycles, and cancel subscriptions.</p>
        </div>

        <div className="subs-header-actions">
          <Link to="/superadmin/plans" className="subs-btn-secondary">
            <ArrowLeft size={15} />
            <span>Manage Plans</span>
          </Link>
          <button
            type="button"
            className="subs-btn-primary"
            onClick={() => setAssignOpen(true)}
          >
            <Plus size={16} />
            <span>Assign Plan</span>
          </button>
        </div>
      </header>

      {toast && (
        <div className={`subs-toast ${toast.type === 'error' ? 'error' : ''}`}>
          <span>{toast.text}</span>
          <button type="button" onClick={() => setToast(null)}>
            ✕
          </button>
        </div>
      )}

      <section className="subs-card">
        <div className="subs-toolbar">
          <select
            className="subs-select"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All Statuses</option>
            <option value="active">Active</option>
            <option value="trial">Trial</option>
            <option value="expired">Expired</option>
            <option value="cancelled">Cancelled</option>
          </select>

          <label className="subs-check">
            <input
              type="checkbox"
              checked={expiringSoon}
              onChange={(e) => {
                setExpiringSoon(e.target.checked);
                setPage(1);
              }}
            />
            <span>Expiring in next 15 days</span>
          </label>
        </div>

        {loading ? (
          <Loader label="Loading subscriptions..." />
        ) : subscriptions.length === 0 ? (
          <div className="subs-empty">
            No subscriptions found. Assign a plan to an organization to begin tracking billing.
          </div>
        ) : (
          <>
            <div className="subs-table-wrap">
              <table className="subs-table">
                <thead>
                  <tr>
                    <th>Organization</th>
                    <th>Plan</th>
                    <th>Cycle</th>
                    <th>Amount</th>
                    <th>Expiry</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {subscriptions.map((sub) => (
                    <tr key={sub._id}>
                      <td>
                        <strong>{sub.organizationId?.companyName || '—'}</strong>
                        <span className="subs-subtext">
                          {sub.organizationId?.organizationId || ''}
                        </span>
                      </td>
                      <td>{sub.planId?.name || '—'}</td>
                      <td style={{ textTransform: 'capitalize' }}>{sub.billingCycle}</td>
                      <td>₹{Number(sub.amount || 0).toLocaleString('en-IN')}</td>
                      <td>
                        <strong>{formatDate(sub.endDate)}</strong>
                        <span className="subs-subtext">
                          {sub.daysRemaining > 0
                            ? `${sub.daysRemaining} day(s) left`
                            : 'Expired'}
                        </span>
                      </td>
                      <td>
                        <span className={`subs-badge ${sub.status}`}>
                          {sub.status.replaceAll('_', ' ')}
                        </span>
                      </td>
                      <td>
                        <div className="subs-actions">
                          <button
                            type="button"
                            className="subs-act-btn"
                            onClick={() => handleRenew(sub)}
                          >
                            <RefreshCw size={13} />
                            <span>Renew</span>
                          </button>
                          {sub.status === 'active' && (
                            <button
                              type="button"
                              className="subs-act-btn danger"
                              onClick={() => handleCancel(sub)}
                            >
                              <Ban size={13} />
                              <span>Cancel</span>
                            </button>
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

      <Model
        isOpen={assignOpen}
        onClose={() => setAssignOpen(false)}
        title="Assign Subscription Plan"
        size="sm"
        footer={
          <>
            <button
              type="button"
              className="subs-btn-secondary"
              onClick={() => setAssignOpen(false)}
            >
              Cancel
            </button>
            <button type="submit" form="assign-sub-form" className="subs-btn-primary" disabled={busy}>
              {busy ? 'Assigning...' : 'Assign Plan'}
            </button>
          </>
        }
      >
        <form id="assign-sub-form" className="subs-form-grid" onSubmit={handleAssign}>
          <div className="subs-form-field">
            <label>Organization *</label>
            <select
              value={assignForm.organizationId}
              onChange={(e) => setAssignForm((p) => ({ ...p, organizationId: e.target.value }))}
              required
            >
              <option value="">Select organization</option>
              {organizations.map((org) => (
                <option key={org._id} value={org._id}>
                  {org.companyName}
                </option>
              ))}
            </select>
          </div>
          <div className="subs-form-field">
            <label>Plan *</label>
            <select
              value={assignForm.planId}
              onChange={(e) => setAssignForm((p) => ({ ...p, planId: e.target.value }))}
              required
            >
              <option value="">Select plan</option>
              {plans.map((p) => (
                <option key={p._id} value={p._id}>
                  {p.name} ({p.employeeLimit} seats — ₹{p.monthlyPrice}/mo)
                </option>
              ))}
            </select>
          </div>
          <div className="subs-form-field">
            <label>Billing Cycle</label>
            <select
              value={assignForm.billingCycle}
              onChange={(e) => setAssignForm((p) => ({ ...p, billingCycle: e.target.value }))}
            >
              <option value="monthly">Monthly</option>
              <option value="yearly">Yearly</option>
            </select>
          </div>
          <label className="subs-check">
            <input
              type="checkbox"
              checked={assignForm.recordPayment}
              onChange={(e) => setAssignForm((p) => ({ ...p, recordPayment: e.target.checked }))}
            />
            <span>Record paid invoice automatically</span>
          </label>
        </form>
      </Model>
    </div>
  );
};

export default Subscriptions;
