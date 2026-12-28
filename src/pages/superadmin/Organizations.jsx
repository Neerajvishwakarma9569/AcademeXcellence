import React, { useCallback, useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  Plus,
  Search,
  Eye,
  Pencil,
  Ban,
  CheckCircle2,
  Archive,
  RotateCcw,
  Trash2,
  Layers,
  UserPlus,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import Pagination from '../../components/common/Pagination';
import Model from '../../components/common/Model';
import Loader from '../../components/common/Loader';
import './CSS/Organization.css';

const formatDate = (iso) =>
  iso
    ? new Date(iso).toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      })
    : '—';

const Organizations = () => {
  const { api } = useAuth();
  const location = useLocation();

  const [organizations, setOrganizations] = useState([]);
  const [industries, setIndustries] = useState([]);
  const [plans, setPlans] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, limit: 10, totalPages: 1 });
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [industryFilter, setIndustryFilter] = useState('');
  const [archivedFilter, setArchivedFilter] = useState('false');
  const [page, setPage] = useState(1);

  const [toast, setToast] = useState(() =>
    location.state?.toast ? { type: 'success', text: location.state.toast } : null
  );

  // Modals state
  const [viewOrg, setViewOrg] = useState(null);
  const [editOrg, setEditOrg] = useState(null);
  const [editForm, setEditForm] = useState({});
  const [planOrg, setPlanOrg] = useState(null);
  const [planForm, setPlanForm] = useState({ planId: '', employeeLimit: 25, billingCycle: 'monthly' });
  const [adminOrg, setAdminOrg] = useState(null);
  const [adminForm, setAdminForm] = useState({ name: '', email: '', phone: '', password: '' });
  const [confirmAction, setConfirmAction] = useState(null);
  const [busy, setBusy] = useState(false);

  const showToast = (text, type = 'success') => setToast({ text, type });

  const fetchOrganizations = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: '10',
        archived: archivedFilter,
      });
      if (search.trim()) params.set('search', search.trim());
      if (statusFilter) params.set('status', statusFilter);
      if (industryFilter) params.set('industry', industryFilter);

      const { data } = await api.get(`/organizations?${params.toString()}`);
      if (data.success) {
        setOrganizations(data.data || []);
        setIndustries(data.industries || []);
        setPagination(data.pagination);
      }
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to load organizations.', 'error');
    } finally {
      setLoading(false);
    }
  }, [api, page, search, statusFilter, industryFilter, archivedFilter]);

  useEffect(() => {
    fetchOrganizations();
  }, [fetchOrganizations]);

  useEffect(() => {
    const loadPlans = async () => {
      try {
        const { data } = await api.get('/organizations/plans/options');
        if (data.success) setPlans(data.data || []);
      } catch {
        // Optional until plans exist
      }
    };
    loadPlans();
  }, [api]);

  const openDetails = async (org) => {
    try {
      const { data } = await api.get(`/organizations/${org._id}`);
      if (data.success) setViewOrg(data.data);
    } catch (err) {
      showToast(err.response?.data?.message || 'Could not load organization details.', 'error');
    }
  };

  const openEdit = (org) => {
    setEditOrg(org);
    setEditForm({
      companyName: org.companyName || '',
      companyEmail: org.companyEmail || '',
      phoneNumber: org.phoneNumber || '',
      industry: org.industry || 'Education',
      principalName: org.principalName || '',
      board: org.board || 'CBSE',
      affiliationNumber: org.affiliationNumber || '',
      establishedYear: org.establishedYear || '',
      schoolType: org.schoolType || 'Co-Educational',
      medium: org.medium || 'English',
      classesOffered: org.classesOffered || 'LKG to Class 12',
      website: org.website || '',
      address: org.address || '',
      employeeLimit: org.employeeLimit || 25,
      status: org.status || 'active',
    });
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editOrg) return;
    setBusy(true);
    try {
      await api.put(`/organizations/${editOrg._id}`, editForm);
      showToast('Organization updated successfully.');
      setEditOrg(null);
      fetchOrganizations();
    } catch (err) {
      showToast(err.response?.data?.message || 'Update failed.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const openPlanModal = (org) => {
    setPlanOrg(org);
    setPlanForm({
      planId: org.subscriptionPlan?._id || '',
      employeeLimit: org.employeeLimit || 25,
      billingCycle: 'monthly',
    });
  };

  const handleAssignPlan = async (e) => {
    e.preventDefault();
    if (!planOrg) return;
    setBusy(true);
    try {
      await api.patch(`/organizations/${planOrg._id}/plan`, planForm);
      showToast('Plan and employee limit updated.');
      setPlanOrg(null);
      fetchOrganizations();
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to assign plan.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleCreateAdmin = async (e) => {
    e.preventDefault();
    if (!adminOrg) return;
    setBusy(true);
    try {
      await api.post(`/organizations/${adminOrg._id}/admins`, adminForm);
      showToast(`Organization Admin added to "${adminOrg.companyName}".`);
      setAdminOrg(null);
      setAdminForm({ name: '', email: '', phone: '', password: '' });
      fetchOrganizations();
    } catch (err) {
      const errs = err.response?.data?.errors;
      showToast(
        Array.isArray(errs) && errs.length
          ? errs.map((x) => x.message).join(' • ')
          : err.response?.data?.message || 'Failed to create admin.',
        'error'
      );
    } finally {
      setBusy(false);
    }
  };

  const executeConfirmAction = async () => {
    if (!confirmAction) return;
    setBusy(true);
    try {
      const { type, org } = confirmAction;
      if (type === 'suspend' || type === 'activate') {
        const nextStatus = type === 'suspend' ? 'suspended' : 'active';
        await api.patch(`/organizations/${org._id}/status`, { status: nextStatus });
        showToast(`Organization "${org.companyName}" is now ${nextStatus}.`);
      } else if (type === 'archive' || type === 'restore') {
        await api.patch(`/organizations/${org._id}/archive`, { archived: type === 'archive' });
        showToast(
          type === 'archive'
            ? `Organization "${org.companyName}" archived safely.`
            : `Organization "${org.companyName}" restored.`
        );
      } else if (type === 'delete') {
        const { data } = await api.delete(`/organizations/${org._id}?permanent=true`);
        showToast(data.message || `Organization "${org.companyName}" deleted permanently.`);
      }
      setConfirmAction(null);
      fetchOrganizations();
    } catch (err) {
      showToast(err.response?.data?.message || 'Action failed.', 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="orgs-page">
      <header className="orgs-header">
        <div>
          <h1>Schools (Bio-Data)</h1>
          <p>Manage registered schools, bio-data, board &amp; principal info, plans, and School Admins.</p>
        </div>

        <Link to="/superadmin/organizations/create" className="orgs-create-btn">
          <Plus size={17} />
          <span>Add School</span>
        </Link>
      </header>

      {toast && (
        <div className={`orgs-toast ${toast.type === 'error' ? 'error' : ''}`} role="status">
          <span>{toast.text}</span>
          <button type="button" onClick={() => setToast(null)}>
            ✕
          </button>
        </div>
      )}

      <section className="orgs-card">
        <div className="orgs-toolbar">
          <div className="orgs-search">
            <Search size={16} />
            <input
              type="search"
              placeholder="Search by name, email, code, or industry..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
            />
          </div>

          <select
            className="orgs-select"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All Statuses</option>
            <option value="active">Active</option>
            <option value="pending">Pending</option>
            <option value="suspended">Suspended</option>
          </select>

          <select
            className="orgs-select"
            value={industryFilter}
            onChange={(e) => {
              setIndustryFilter(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All Industries</option>
            {industries.map((ind) => (
              <option key={ind} value={ind}>
                {ind}
              </option>
            ))}
          </select>

          <select
            className="orgs-select"
            value={archivedFilter}
            onChange={(e) => {
              setArchivedFilter(e.target.value);
              setPage(1);
            }}
          >
            <option value="false">Active List</option>
            <option value="true">Archived Only</option>
            <option value="all">Include Archived</option>
          </select>
        </div>

        {loading ? (
          <Loader label="Loading organizations..." />
        ) : organizations.length === 0 ? (
          <div className="orgs-empty">
            No organizations match your filters. Click <strong>New Organization</strong> to add one.
          </div>
        ) : (
          <>
            <div className="orgs-table-wrap">
              <table className="orgs-table">
                <thead>
                  <tr>
                    <th>Organization</th>
                    <th>Industry</th>
                    <th>Plan</th>
                    <th>Usage</th>
                    <th>Admins</th>
                    <th>Status</th>
                    <th>Created</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {organizations.map((org) => {
                    const initials = (org.companyName || 'OR').slice(0, 2).toUpperCase();
                    return (
                      <tr key={org._id}>
                        <td>
                          <div className="orgs-company-cell">
                            <div className="orgs-logo-avatar">
                              {org.logo ? (
                                <img src={org.logo} alt={org.companyName} />
                              ) : (
                                initials
                              )}
                            </div>
                            <div>
                              <strong>{org.companyName}</strong>
                              <span className="orgs-subtext">
                                {org.organizationId} • {org.companyEmail}
                              </span>
                            </div>
                          </div>
                        </td>
                        <td>{org.industry || '—'}</td>
                        <td>{org.subscriptionPlan?.name || 'Trial'}</td>
                        <td>
                          <div className="orgs-usage">
                            <span>
                              {org.employeeCount || 0} / {org.employeeLimit || 0}
                            </span>
                            <div className="orgs-usage-bar">
                              <div
                                className={`orgs-usage-fill ${org.usagePercent >= 90 ? 'high' : ''}`}
                                style={{ width: `${org.usagePercent || 0}%` }}
                              />
                            </div>
                          </div>
                        </td>
                        <td>{org.adminCount || 0}</td>
                        <td>
                          <span className={`orgs-badge ${org.isArchived ? 'archived' : org.status}`}>
                            {org.isArchived ? 'archived' : org.status}
                          </span>
                        </td>
                        <td>{formatDate(org.createdAt)}</td>
                        <td>
                          <div className="orgs-actions">
                            <button
                              type="button"
                              className="orgs-act-btn"
                              title="View details"
                              onClick={() => openDetails(org)}
                            >
                              <Eye size={15} />
                            </button>
                            <button
                              type="button"
                              className="orgs-act-btn"
                              title="Edit organization"
                              onClick={() => openEdit(org)}
                            >
                              <Pencil size={15} />
                            </button>
                            <button
                              type="button"
                              className="orgs-act-btn"
                              title="Assign plan & limit"
                              onClick={() => openPlanModal(org)}
                            >
                              <Layers size={15} />
                            </button>
                            <button
                              type="button"
                              className="orgs-act-btn"
                              title="Create Organization Admin"
                              onClick={() => {
                                setAdminOrg(org);
                                setAdminForm({ name: '', email: '', phone: '', password: '' });
                              }}
                            >
                              <UserPlus size={15} />
                            </button>
                            {!org.isArchived && (
                              <button
                                type="button"
                                className={`orgs-act-btn ${org.status === 'active' ? 'danger' : ''}`}
                                title={org.status === 'active' ? 'Suspend' : 'Activate'}
                                onClick={() =>
                                  setConfirmAction({
                                    type: org.status === 'active' ? 'suspend' : 'activate',
                                    org,
                                  })
                                }
                              >
                                {org.status === 'active' ? (
                                  <Ban size={15} />
                                ) : (
                                  <CheckCircle2 size={15} />
                                )}
                              </button>
                            )}
                            {org.isArchived ? (
                              <>
                                <button
                                  type="button"
                                  className="orgs-act-btn"
                                  title="Restore organization"
                                  onClick={() => setConfirmAction({ type: 'restore', org })}
                                >
                                  <RotateCcw size={15} />
                                </button>
                                <button
                                  type="button"
                                  className="orgs-act-btn danger"
                                  title="Permanently delete"
                                  onClick={() => setConfirmAction({ type: 'delete', org })}
                                >
                                  <Trash2 size={15} />
                                </button>
                              </>
                            ) : (
                              <>
                                <button
                                  type="button"
                                  className="orgs-act-btn"
                                  title="Archive safely"
                                  onClick={() => setConfirmAction({ type: 'archive', org })}
                                >
                                  <Archive size={15} />
                                </button>
                                <button
                                  type="button"
                                  className="orgs-act-btn danger"
                                  title="Delete organization permanently"
                                  onClick={() => setConfirmAction({ type: 'delete', org })}
                                >
                                  <Trash2 size={15} />
                                </button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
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

      {/* View Details Modal */}
      <Model
        isOpen={Boolean(viewOrg)}
        onClose={() => setViewOrg(null)}
        title={viewOrg?.companyName || 'Organization Details'}
        size="lg"
        footer={
          <button type="button" className="orgs-btn-secondary" onClick={() => setViewOrg(null)}>
            Close
          </button>
        }
      >
        {viewOrg && (
          <div>
            <div className="orgs-detail-grid">
              <div className="orgs-detail-item">
                <span>Organization ID</span>
                <strong>{viewOrg.organizationId}</strong>
              </div>
              <div className="orgs-detail-item">
                <span>Company Email</span>
                <strong>{viewOrg.companyEmail}</strong>
              </div>
              <div className="orgs-detail-item">
                <span>Phone</span>
                <strong>{viewOrg.phoneNumber || '—'}</strong>
              </div>
              <div className="orgs-detail-item">
                <span>Industry</span>
                <strong>{viewOrg.industry || '—'}</strong>
              </div>
              <div className="orgs-detail-item">
                <span>Principal</span>
                <strong>{viewOrg.principalName || '—'}</strong>
              </div>
              <div className="orgs-detail-item">
                <span>Board / Affiliation</span>
                <strong>
                  {viewOrg.board || 'CBSE'}
                  {viewOrg.affiliationNumber ? ` • ${viewOrg.affiliationNumber}` : ''}
                </strong>
              </div>
              <div className="orgs-detail-item">
                <span>Type / Medium</span>
                <strong>
                  {viewOrg.schoolType || 'Co-Educational'} • {viewOrg.medium || 'English'}
                </strong>
              </div>
              <div className="orgs-detail-item">
                <span>Classes / Estd.</span>
                <strong>
                  {viewOrg.classesOffered || 'LKG to Class 12'}
                  {viewOrg.establishedYear ? ` (Estd. ${viewOrg.establishedYear})` : ''}
                </strong>
              </div>
              <div className="orgs-detail-item">
                <span>Plan</span>
                <strong>{viewOrg.subscriptionPlan?.name || 'Trial'}</strong>
              </div>
              <div className="orgs-detail-item">
                <span>Usage</span>
                <strong>
                  {viewOrg.employeeCount || 0} / {viewOrg.employeeLimit || 0} staff (
                  {viewOrg.usagePercent || 0}%)
                </strong>
              </div>
              <div className="orgs-detail-item">
                <span>Status</span>
                <strong style={{ textTransform: 'capitalize' }}>
                  {viewOrg.isArchived ? 'Archived' : viewOrg.status}
                </strong>
              </div>
              <div className="orgs-detail-item">
                <span>Created</span>
                <strong>{formatDate(viewOrg.createdAt)}</strong>
              </div>
            </div>

            {viewOrg.address && (
              <div className="orgs-detail-item" style={{ marginBottom: 16 }}>
                <span>Address</span>
                <strong>{viewOrg.address}</strong>
              </div>
            )}

            <h4 style={{ margin: '0 0 10px' }}>Assigned Organization Admins</h4>
            {viewOrg.admins?.length ? (
              <table className="orgs-table">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Email</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {viewOrg.admins.map((a) => (
                    <tr key={a._id}>
                      <td>{a.name}</td>
                      <td>{a.email}</td>
                      <td>
                        <span className={`orgs-badge ${a.status}`}>{a.status}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <div className="orgs-empty">No Organization Admin assigned yet.</div>
            )}
          </div>
        )}
      </Model>

      {/* Edit Modal */}
      <Model
        isOpen={Boolean(editOrg)}
        onClose={() => setEditOrg(null)}
        title={`Edit ${editOrg?.companyName || ''}`}
        footer={
          <>
            <button type="button" className="orgs-btn-secondary" onClick={() => setEditOrg(null)}>
              Cancel
            </button>
            <button type="submit" form="edit-org-form" className="orgs-btn-primary" disabled={busy}>
              {busy ? 'Saving...' : 'Save Changes'}
            </button>
          </>
        }
      >
        <form id="edit-org-form" className="orgs-form-grid" onSubmit={handleSaveEdit}>
          <div className="orgs-form-field">
            <label>School Name</label>
            <input
              value={editForm.companyName || ''}
              onChange={(e) => setEditForm((p) => ({ ...p, companyName: e.target.value }))}
              required
            />
          </div>
          <div className="orgs-form-field">
            <label>Principal Name</label>
            <input
              value={editForm.principalName || ''}
              onChange={(e) => setEditForm((p) => ({ ...p, principalName: e.target.value }))}
              placeholder="Principal / Headmaster"
            />
          </div>
          <div className="orgs-form-field">
            <label>Board</label>
            <select
              value={editForm.board || 'CBSE'}
              onChange={(e) => setEditForm((p) => ({ ...p, board: e.target.value }))}
            >
              <option value="CBSE">CBSE</option>
              <option value="ICSE">ICSE</option>
              <option value="State Board">State Board</option>
              <option value="IB">IB</option>
              <option value="NIOS">NIOS</option>
              <option value="Other">Other</option>
            </select>
          </div>
          <div className="orgs-form-field">
            <label>Affiliation / UDISE Code</label>
            <input
              value={editForm.affiliationNumber || ''}
              onChange={(e) => setEditForm((p) => ({ ...p, affiliationNumber: e.target.value }))}
            />
          </div>
          <div className="orgs-form-field">
            <label>School Type</label>
            <select
              value={editForm.schoolType || 'Co-Educational'}
              onChange={(e) => setEditForm((p) => ({ ...p, schoolType: e.target.value }))}
            >
              <option value="Co-Educational">Co-Educational</option>
              <option value="Boys School">Boys School</option>
              <option value="Girls School">Girls School</option>
            </select>
          </div>
          <div className="orgs-form-field">
            <label>Medium</label>
            <select
              value={editForm.medium || 'English'}
              onChange={(e) => setEditForm((p) => ({ ...p, medium: e.target.value }))}
            >
              <option value="English">English</option>
              <option value="Hindi">Hindi</option>
              <option value="Bilingual (Hindi & English)">Bilingual</option>
              <option value="Regional">Regional</option>
            </select>
          </div>
          <div className="orgs-form-field">
            <label>Classes Offered</label>
            <input
              value={editForm.classesOffered || ''}
              onChange={(e) => setEditForm((p) => ({ ...p, classesOffered: e.target.value }))}
            />
          </div>
          <div className="orgs-form-field">
            <label>Established Year</label>
            <input
              value={editForm.establishedYear || ''}
              onChange={(e) => setEditForm((p) => ({ ...p, establishedYear: e.target.value }))}
            />
          </div>
          <div className="orgs-form-field">
            <label>School Email</label>
            <input
              type="email"
              value={editForm.companyEmail || ''}
              onChange={(e) => setEditForm((p) => ({ ...p, companyEmail: e.target.value }))}
              required
            />
          </div>
          <div className="orgs-form-field">
            <label>Phone Number</label>
            <input
              value={editForm.phoneNumber || ''}
              onChange={(e) => setEditForm((p) => ({ ...p, phoneNumber: e.target.value }))}
            />
          </div>
          <div className="orgs-form-field">
            <label>Industry</label>
            <input
              value={editForm.industry || ''}
              onChange={(e) => setEditForm((p) => ({ ...p, industry: e.target.value }))}
            />
          </div>
          <div className="orgs-form-field">
            <label>Employee Limit</label>
            <input
              type="number"
              min={1}
              value={editForm.employeeLimit || 25}
              onChange={(e) => setEditForm((p) => ({ ...p, employeeLimit: Number(e.target.value) }))}
            />
          </div>
          <div className="orgs-form-field">
            <label>Status</label>
            <select
              value={editForm.status || 'active'}
              onChange={(e) => setEditForm((p) => ({ ...p, status: e.target.value }))}
            >
              <option value="active">Active</option>
              <option value="pending">Pending</option>
              <option value="suspended">Suspended</option>
            </select>
          </div>
          <div className="orgs-form-field span-2">
            <label>Address</label>
            <textarea
              value={editForm.address || ''}
              onChange={(e) => setEditForm((p) => ({ ...p, address: e.target.value }))}
            />
          </div>
        </form>
      </Model>

      {/* Assign Plan Modal */}
      <Model
        isOpen={Boolean(planOrg)}
        onClose={() => setPlanOrg(null)}
        title={`Plan & Limit — ${planOrg?.companyName || ''}`}
        size="sm"
        footer={
          <>
            <button type="button" className="orgs-btn-secondary" onClick={() => setPlanOrg(null)}>
              Cancel
            </button>
            <button type="submit" form="plan-org-form" className="orgs-btn-primary" disabled={busy}>
              {busy ? 'Updating...' : 'Apply'}
            </button>
          </>
        }
      >
        <form id="plan-org-form" className="orgs-form-grid" onSubmit={handleAssignPlan}>
          <div className="orgs-form-field span-2">
            <label>Subscription Plan</label>
            <select
              value={planForm.planId}
              onChange={(e) => {
                const val = e.target.value;
                const matched = plans.find((p) => p._id === val);
                setPlanForm((prev) => ({
                  ...prev,
                  planId: val,
                  employeeLimit: matched ? matched.employeeLimit : prev.employeeLimit,
                }));
              }}
            >
              <option value="">Keep current / limit only</option>
              {plans.map((p) => (
                <option key={p._id} value={p._id}>
                  {p.name} ({p.employeeLimit} seats)
                </option>
              ))}
            </select>
          </div>
          <div className="orgs-form-field">
            <label>Billing Cycle</label>
            <select
              value={planForm.billingCycle}
              onChange={(e) => setPlanForm((p) => ({ ...p, billingCycle: e.target.value }))}
            >
              <option value="monthly">Monthly</option>
              <option value="yearly">Yearly</option>
            </select>
          </div>
          <div className="orgs-form-field">
            <label>Employee Limit</label>
            <input
              type="number"
              min={1}
              value={planForm.employeeLimit}
              onChange={(e) => setPlanForm((p) => ({ ...p, employeeLimit: Number(e.target.value) }))}
              required
            />
          </div>
        </form>
      </Model>

      {/* Add Org Admin Modal */}
      <Model
        isOpen={Boolean(adminOrg)}
        onClose={() => setAdminOrg(null)}
        title={`Add Admin — ${adminOrg?.companyName || ''}`}
        size="sm"
        footer={
          <>
            <button type="button" className="orgs-btn-secondary" onClick={() => setAdminOrg(null)}>
              Cancel
            </button>
            <button type="submit" form="add-admin-form" className="orgs-btn-primary" disabled={busy}>
              {busy ? 'Creating...' : 'Create Admin'}
            </button>
          </>
        }
      >
        <form id="add-admin-form" className="orgs-form-grid" onSubmit={handleCreateAdmin}>
          <div className="orgs-form-field span-2">
            <label>Full Name</label>
            <input
              value={adminForm.name}
              onChange={(e) => setAdminForm((p) => ({ ...p, name: e.target.value }))}
              required
            />
          </div>
          <div className="orgs-form-field span-2">
            <label>Email</label>
            <input
              type="email"
              value={adminForm.email}
              onChange={(e) => setAdminForm((p) => ({ ...p, email: e.target.value }))}
              required
            />
          </div>
          <div className="orgs-form-field span-2">
            <label>Phone</label>
            <input
              value={adminForm.phone}
              onChange={(e) => setAdminForm((p) => ({ ...p, phone: e.target.value }))}
            />
          </div>
          <div className="orgs-form-field span-2">
            <label>Temporary Password</label>
            <input
              type="password"
              value={adminForm.password}
              onChange={(e) => setAdminForm((p) => ({ ...p, password: e.target.value }))}
              placeholder="Min 8 chars, upper, lower & number"
              required
            />
          </div>
        </form>
      </Model>

      {/* Confirmation Modal */}
      <Model
        isOpen={Boolean(confirmAction)}
        onClose={() => setConfirmAction(null)}
        title="Confirm Action"
        size="sm"
        footer={
          <>
            <button
              type="button"
              className="orgs-btn-secondary"
              onClick={() => setConfirmAction(null)}
            >
              Cancel
            </button>
            <button
              type="button"
              className={
                confirmAction?.type === 'activate' || confirmAction?.type === 'restore'
                  ? 'orgs-btn-primary'
                  : 'orgs-btn-danger'
              }
              onClick={executeConfirmAction}
              disabled={busy}
            >
              {busy ? 'Processing...' : 'Confirm'}
            </button>
          </>
        }
      >
        {confirmAction && (
          <p style={{ margin: 0, lineHeight: 1.55 }}>
            Are you sure you want to <strong>{confirmAction.type}</strong>{' '}
            <strong>{confirmAction.org.companyName}</strong>?
            {confirmAction.type === 'delete' &&
              ' This permanently deletes this organization along with its admins, teachers, classes, students, attendance, and fee records.'}
          </p>
        )}
      </Model>
    </div>
  );
};

export default Organizations;
