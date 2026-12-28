import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Check, Pencil, Power, Sparkles, ArrowRight } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import Model from '../../components/common/Model';
import Loader from '../../components/common/Loader';
import './CSS/Plans.css';

const EMPTY_FORM = {
  name: '',
  description: '',
  monthlyPrice: 999,
  yearlyPrice: 9990,
  employeeLimit: 50,
  featuresText: '',
  isPopular: false,
};

const Plans = () => {
  const { api } = useAuth();
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [cycle, setCycle] = useState('monthly');
  const [toast, setToast] = useState(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingPlan, setEditingPlan] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [busy, setBusy] = useState(false);

  const showToast = (text, type = 'success') => setToast({ text, type });

  const fetchPlans = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/plans');
      if (data.success) setPlans(data.data || []);
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to load plans.', 'error');
    } finally {
      setLoading(false);
    }
  }, [api]);

  useEffect(() => {
    fetchPlans();
  }, [fetchPlans]);

  const handleSeedDefaults = async () => {
    setBusy(true);
    try {
      const { data } = await api.post('/plans/seed-defaults');
      showToast(data.message || 'Default plans created.');
      fetchPlans();
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to initialize plans.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const openCreate = () => {
    setEditingPlan(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  };

  const openEdit = (plan) => {
    setEditingPlan(plan);
    setForm({
      name: plan.name,
      description: plan.description || '',
      monthlyPrice: plan.monthlyPrice,
      yearlyPrice: plan.yearlyPrice,
      employeeLimit: plan.employeeLimit,
      featuresText: (plan.features || []).join('\n'),
      isPopular: Boolean(plan.isPopular),
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const payload = {
        name: form.name.trim(),
        description: form.description.trim(),
        monthlyPrice: Number(form.monthlyPrice),
        yearlyPrice: Number(form.yearlyPrice),
        employeeLimit: Number(form.employeeLimit),
        features: form.featuresText,
        isPopular: form.isPopular,
      };

      if (editingPlan) {
        await api.put(`/plans/${editingPlan._id}`, payload);
        showToast(`Plan "${payload.name}" updated.`);
      } else {
        await api.post('/plans', payload);
        showToast(`Plan "${payload.name}" created.`);
      }
      setModalOpen(false);
      fetchPlans();
    } catch (err) {
      showToast(err.response?.data?.message || 'Save failed.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const toggleStatus = async (plan) => {
    try {
      const { data } = await api.patch(`/plans/${plan._id}/status`, { isActive: !plan.isActive });
      showToast(data.message);
      fetchPlans();
    } catch (err) {
      showToast(err.response?.data?.message || 'Status update failed.', 'error');
    }
  };

  return (
    <div className="plans-page">
      <header className="plans-header">
        <div>
          <h1>Subscription Plans</h1>
          <p>Manage Basic, Pro, and Enterprise tiers, pricing, employee limits, and features.</p>
        </div>

        <div className="plans-header-actions">
          <Link to="/superadmin/subscriptions" className="plans-btn-secondary">
            <span>Tenant Subscriptions</span>
            <ArrowRight size={15} />
          </Link>
          <button
            type="button"
            className="plans-btn-secondary"
            onClick={handleSeedDefaults}
            disabled={busy}
          >
            <Sparkles size={15} />
            <span>Seed Basic/Pro/Enterprise</span>
          </button>
          <button type="button" className="plans-btn-primary" onClick={openCreate}>
            <Plus size={16} />
            <span>Create Plan</span>
          </button>
        </div>
      </header>

      {toast && (
        <div className={`plans-toast ${toast.type === 'error' ? 'error' : ''}`}>
          <span>{toast.text}</span>
          <button type="button" onClick={() => setToast(null)}>
            ✕
          </button>
        </div>
      )}

      <div className="plans-billing-bar">
        <div className="plans-toggle-group">
          <button
            type="button"
            className={`plans-toggle-btn ${cycle === 'monthly' ? 'active' : ''}`}
            onClick={() => setCycle('monthly')}
          >
            Monthly Billing
          </button>
          <button
            type="button"
            className={`plans-toggle-btn ${cycle === 'yearly' ? 'active' : ''}`}
            onClick={() => setCycle('yearly')}
          >
            Yearly Billing
          </button>
        </div>
      </div>

      {loading ? (
        <Loader label="Loading subscription plans..." />
      ) : plans.length === 0 ? (
        <div className="plans-empty">
          <strong>No subscription plans configured yet</strong>
          <p style={{ margin: 0 }}>
            Click <strong>Seed Basic/Pro/Enterprise</strong> to create starter tiers instantly, or
            build a custom plan.
          </p>
        </div>
      ) : (
        <section className="plans-grid">
          {plans.map((plan) => (
            <article
              key={plan._id}
              className={`plan-card ${plan.isPopular ? 'popular' : ''} ${
                !plan.isActive ? 'inactive' : ''
              }`}
            >
              {plan.isPopular && plan.isActive && <span className="plan-ribbon">Popular</span>}
              {!plan.isActive && <span className="plan-ribbon">Inactive</span>}

              <div>
                <h3>{plan.name}</h3>
                <p className="plan-desc">{plan.description || 'Custom attendance SaaS tier.'}</p>
              </div>

              <div className="plan-price">
                ₹
                {Number(cycle === 'yearly' ? plan.yearlyPrice : plan.monthlyPrice).toLocaleString(
                  'en-IN'
                )}
                <span> / {cycle === 'yearly' ? 'year' : 'month'}</span>
              </div>

              <div className="plan-meta-row">
                <span>
                  Limit: <strong>{plan.employeeLimit} employees</strong>
                </span>
                <span>
                  <strong>{plan.activeSubscribers || 0}</strong> active orgs
                </span>
              </div>

              <ul className="plan-features">
                {(plan.features || []).map((feat) => (
                  <li key={feat}>
                    <Check size={15} />
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>

              <div className="plan-card-actions">
                <button
                  type="button"
                  className="plans-btn-secondary"
                  onClick={() => openEdit(plan)}
                >
                  <Pencil size={14} />
                  <span>Edit</span>
                </button>
                <button
                  type="button"
                  className="plans-btn-secondary"
                  onClick={() => toggleStatus(plan)}
                >
                  <Power size={14} />
                  <span>{plan.isActive ? 'Deactivate' : 'Activate'}</span>
                </button>
              </div>
            </article>
          ))}
        </section>
      )}

      <Model
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingPlan ? `Edit ${editingPlan.name}` : 'Create Subscription Plan'}
        footer={
          <>
            <button
              type="button"
              className="plans-btn-secondary"
              onClick={() => setModalOpen(false)}
            >
              Cancel
            </button>
            <button type="submit" form="plan-form" className="plans-btn-primary" disabled={busy}>
              {busy ? 'Saving...' : editingPlan ? 'Save Plan' : 'Create Plan'}
            </button>
          </>
        }
      >
        <form id="plan-form" className="plans-form-grid" onSubmit={handleSubmit}>
          <div className="plans-form-field">
            <label>Plan Name *</label>
            <input
              value={form.name}
              onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
              placeholder="e.g. Growth"
              required
            />
          </div>
          <div className="plans-form-field">
            <label>Employee Limit *</label>
            <input
              type="number"
              min={1}
              value={form.employeeLimit}
              onChange={(e) => setForm((p) => ({ ...p, employeeLimit: e.target.value }))}
              required
            />
          </div>
          <div className="plans-form-field">
            <label>Monthly Price (INR) *</label>
            <input
              type="number"
              min={0}
              value={form.monthlyPrice}
              onChange={(e) => setForm((p) => ({ ...p, monthlyPrice: e.target.value }))}
              required
            />
          </div>
          <div className="plans-form-field">
            <label>Yearly Price (INR) *</label>
            <input
              type="number"
              min={0}
              value={form.yearlyPrice}
              onChange={(e) => setForm((p) => ({ ...p, yearlyPrice: e.target.value }))}
              required
            />
          </div>
          <div className="plans-form-field span-2">
            <label>Description</label>
            <input
              value={form.description}
              onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
              placeholder="Short summary for this plan"
            />
          </div>
          <div className="plans-form-field span-2">
            <label>Features (one per line)</label>
            <textarea
              value={form.featuresText}
              onChange={(e) => setForm((p) => ({ ...p, featuresText: e.target.value }))}
              placeholder={'Daily Check-In / Check-Out\nPDF & Excel Reports\nPriority Support'}
            />
          </div>
          <div className="plans-form-field span-2">
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={form.isPopular}
                onChange={(e) => setForm((p) => ({ ...p, isPopular: e.target.checked }))}
              />
              <span>Highlight as Popular plan</span>
            </label>
          </div>
        </form>
      </Model>
    </div>
  );
};

export default Plans;
