import React, { useCallback, useEffect, useState } from 'react';
import {
  UserPlus,
  Search,
  Pencil,
  Shield,
  KeyRound,
  History,
  UserCheck,
  UserX,
  Copy,
  Trash2,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import Pagination from '../../components/common/Pagination';
import Model from '../../components/common/Model';
import Loader from '../../components/common/Loader';
import './CSS/Admins.css';

const formatDateTime = (iso) =>
  iso
    ? new Date(iso).toLocaleString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
    : 'Never';

const Admins = () => {
  const { api } = useAuth();

  const [admins, setAdmins] = useState([]);
  const [organizations, setOrganizations] = useState([]);
  const [availablePerms, setAvailablePerms] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, limit: 10, totalPages: 1 });
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [orgFilter, setOrgFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);

  const [toast, setToast] = useState(null);
  const [busy, setBusy] = useState(false);

  // Modals
  const [createOpen, setCreateOpen] = useState(false);
  const [createForm, setCreateForm] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    organizationId: '',
  });
  const [editAdmin, setEditAdmin] = useState(null);
  const [editForm, setEditForm] = useState({});
  const [permAdmin, setPermAdmin] = useState(null);
  const [selectedPerms, setSelectedPerms] = useState([]);
  const [historyData, setHistoryData] = useState(null);
  const [resetResult, setResetResult] = useState(null);

  const showToast = (text, type = 'success') => setToast({ text, type });

  const fetchMeta = useCallback(async () => {
    try {
      const { data } = await api.get('/superadmin/admins/meta');
      if (data.success) {
        setOrganizations(data.organizations || []);
        setAvailablePerms(data.availablePermissions || []);
      }
    } catch {
      // Ignore meta error cleanly
    }
  }, [api]);

  const fetchAdmins = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: String(page), limit: '10' });
      if (search.trim()) params.set('search', search.trim());
      if (orgFilter) params.set('organizationId', orgFilter);
      if (statusFilter) params.set('status', statusFilter);

      const { data } = await api.get(`/superadmin/admins?${params.toString()}`);
      if (data.success) {
        setAdmins(data.data || []);
        setPagination(data.pagination);
      }
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to load admins.', 'error');
    } finally {
      setLoading(false);
    }
  }, [api, page, search, orgFilter, statusFilter]);

  useEffect(() => {
    fetchMeta();
  }, [fetchMeta]);

  useEffect(() => {
    fetchAdmins();
  }, [fetchAdmins]);

  const handleCreate = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await api.post('/superadmin/admins', createForm);
      showToast('Organization Admin created successfully.');
      setCreateOpen(false);
      setCreateForm({ name: '', email: '', phone: '', password: '', organizationId: '' });
      fetchAdmins();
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

  const openEdit = (admin) => {
    setEditAdmin(admin);
    setEditForm({
      name: admin.name || '',
      email: admin.email || '',
      phone: admin.phone || '',
      organizationId: admin.organizationId?._id || '',
    });
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editAdmin) return;
    setBusy(true);
    try {
      await api.put(`/superadmin/admins/${editAdmin._id}`, editForm);
      showToast('Admin updated successfully.');
      setEditAdmin(null);
      fetchAdmins();
    } catch (err) {
      showToast(err.response?.data?.message || 'Update failed.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const toggleStatus = async (admin) => {
    const nextStatus = admin.status === 'active' ? 'inactive' : 'active';
    try {
      await api.patch(`/superadmin/admins/${admin._id}/status`, { status: nextStatus });
      showToast(`${admin.email} marked as ${nextStatus}.`);
      fetchAdmins();
    } catch (err) {
      showToast(err.response?.data?.message || 'Status update failed.', 'error');
    }
  };

  const openPermissions = (admin) => {
    setPermAdmin(admin);
    setSelectedPerms(admin.permissions || []);
  };

  const togglePerm = (perm) => {
    setSelectedPerms((prev) =>
      prev.includes(perm) ? prev.filter((p) => p !== perm) : [...prev, perm]
    );
  };

  const savePermissions = async () => {
    if (!permAdmin) return;
    setBusy(true);
    try {
      await api.patch(`/superadmin/admins/${permAdmin._id}/permissions`, {
        permissions: selectedPerms,
      });
      showToast(`Permissions updated for ${permAdmin.email}.`);
      setPermAdmin(null);
      fetchAdmins();
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to save permissions.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const generateResetLink = async (admin) => {
    try {
      const { data } = await api.post(`/superadmin/admins/${admin._id}/reset-link`);
      if (data.success) {
        setResetResult({
          email: admin.email,
          resetUrl: data.resetUrl,
          expiresAt: data.expiresAt,
        });
      }
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to generate reset link.', 'error');
    }
  };

  const openHistory = async (admin) => {
    try {
      const { data } = await api.get(`/superadmin/admins/${admin._id}/login-history`);
      if (data.success) setHistoryData(data.data);
    } catch (err) {
      showToast(err.response?.data?.message || 'Could not load login history.', 'error');
    }
  };

  const copyResetUrl = () => {
    if (!resetResult?.resetUrl) return;
    navigator.clipboard?.writeText(resetResult.resetUrl);
    showToast('Reset link copied to clipboard.');
  };

  return (
    <div className="admins-page">
      <header className="admins-header">
        <div>
          <h1>Admin Management</h1>
          <p>Create Organization Admins, assign tenants, manage permissions, and audit logins.</p>
        </div>

        <button
          type="button"
          className="admins-create-btn"
          onClick={() => setCreateOpen(true)}
        >
          <UserPlus size={17} />
          <span>Add Organization Admin</span>
        </button>
      </header>

      {toast && (
        <div className={`admins-toast ${toast.type === 'error' ? 'error' : ''}`}>
          <span>{toast.text}</span>
          <button type="button" onClick={() => setToast(null)}>
            ✕
          </button>
        </div>
      )}

      <section className="admins-card">
        <div className="admins-toolbar">
          <div className="admins-search">
            <Search size={16} />
            <input
              type="search"
              placeholder="Search admin name, email, or phone..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
            />
          </div>

          <select
            className="admins-select"
            value={orgFilter}
            onChange={(e) => {
              setOrgFilter(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All Organizations</option>
            {organizations.map((org) => (
              <option key={org._id} value={org._id}>
                {org.companyName}
              </option>
            ))}
          </select>

          <select
            className="admins-select"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All Statuses</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
            <option value="suspended">Suspended</option>
          </select>
        </div>

        {loading ? (
          <Loader label="Loading Organization Admins..." />
        ) : admins.length === 0 ? (
          <div className="admins-empty">No Organization Admins found.</div>
        ) : (
          <>
            <div className="admins-table-wrap">
              <table className="admins-table">
                <thead>
                  <tr>
                    <th>Admin</th>
                    <th>Organization</th>
                    <th>Permissions</th>
                    <th>Last Login</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {admins.map((admin) => (
                    <tr key={admin._id}>
                      <td>
                        <strong>{admin.name}</strong>
                        <span className="admins-subtext">
                          {admin.email}
                          {admin.phone ? ` • ${admin.phone}` : ''}
                        </span>
                      </td>
                      <td>
                        <strong>{admin.organizationId?.companyName || 'Unassigned'}</strong>
                        <span className="admins-subtext">
                          {admin.organizationId?.organizationId || ''}
                        </span>
                      </td>
                      <td>{admin.permissions?.length || 0} granted</td>
                      <td>{formatDateTime(admin.lastLoginAt)}</td>
                      <td>
                        <span className={`admins-badge ${admin.status}`}>{admin.status}</span>
                      </td>
                      <td>
                        <div className="admins-actions">
                          <button
                            type="button"
                            className="admins-act-btn"
                            title="Edit admin"
                            onClick={() => openEdit(admin)}
                          >
                            <Pencil size={15} />
                          </button>
                          <button
                            type="button"
                            className="admins-act-btn"
                            title="Manage permissions"
                            onClick={() => openPermissions(admin)}
                          >
                            <Shield size={15} />
                          </button>
                          <button
                            type="button"
                            className="admins-act-btn"
                            title="Generate password reset link"
                            onClick={() => generateResetLink(admin)}
                          >
                            <KeyRound size={15} />
                          </button>
                          <button
                            type="button"
                            className="admins-act-btn"
                            title="View login history"
                            onClick={() => openHistory(admin)}
                          >
                            <History size={15} />
                          </button>
                          <button
                            type="button"
                            className={`admins-act-btn ${admin.status === 'active' ? 'danger' : ''}`}
                            title={admin.status === 'active' ? 'Deactivate' : 'Activate'}
                            onClick={() => toggleStatus(admin)}
                          >
                            {admin.status === 'active' ? (
                              <UserX size={15} />
                            ) : (
                              <UserCheck size={15} />
                            )}
                          </button>
                          <button
                            type="button"
                            className="admins-act-btn danger"
                            title="Delete admin"
                            onClick={async () => {
                              if (!window.confirm(`Permanently delete Admin "${admin.name}" (${admin.email})?`)) return;
                              try {
                                const { data } = await api.delete(`/superadmin/admins/${admin._id}`);
                                showToast(data.message || 'Admin deleted.');
                                fetchAdmins();
                              } catch (err) {
                                showToast(err.response?.data?.message || 'Delete failed.', 'error');
                              }
                            }}
                          >
                            <Trash2 size={15} />
                          </button>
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

      {/* Create Admin Modal */}
      <Model
        isOpen={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Create Organization Admin"
        footer={
          <>
            <button
              type="button"
              className="admins-btn-secondary"
              onClick={() => setCreateOpen(false)}
            >
              Cancel
            </button>
            <button type="submit" form="create-admin-form" className="admins-btn-primary" disabled={busy}>
              {busy ? 'Creating...' : 'Create Admin'}
            </button>
          </>
        }
      >
        <form id="create-admin-form" className="admins-form-grid" onSubmit={handleCreate}>
          <div className="admins-form-field">
            <label>Full Name *</label>
            <input
              value={createForm.name}
              onChange={(e) => setCreateForm((p) => ({ ...p, name: e.target.value }))}
              required
            />
          </div>
          <div className="admins-form-field">
            <label>Email *</label>
            <input
              type="email"
              value={createForm.email}
              onChange={(e) => setCreateForm((p) => ({ ...p, email: e.target.value }))}
              required
            />
          </div>
          <div className="admins-form-field">
            <label>Phone</label>
            <input
              value={createForm.phone}
              onChange={(e) => setCreateForm((p) => ({ ...p, phone: e.target.value }))}
            />
          </div>
          <div className="admins-form-field">
            <label>Organization *</label>
            <select
              value={createForm.organizationId}
              onChange={(e) => setCreateForm((p) => ({ ...p, organizationId: e.target.value }))}
              required
            >
              <option value="">Select organization</option>
              {organizations.map((org) => (
                <option key={org._id} value={org._id}>
                  {org.companyName} ({org.organizationId})
                </option>
              ))}
            </select>
          </div>
          <div className="admins-form-field span-2">
            <label>Temporary Password *</label>
            <input
              type="password"
              placeholder="Min 8 chars, upper, lower & number"
              value={createForm.password}
              onChange={(e) => setCreateForm((p) => ({ ...p, password: e.target.value }))}
              required
            />
          </div>
        </form>
      </Model>

      {/* Edit Admin Modal */}
      <Model
        isOpen={Boolean(editAdmin)}
        onClose={() => setEditAdmin(null)}
        title={`Edit ${editAdmin?.name || 'Admin'}`}
        footer={
          <>
            <button type="button" className="admins-btn-secondary" onClick={() => setEditAdmin(null)}>
              Cancel
            </button>
            <button type="submit" form="edit-admin-form" className="admins-btn-primary" disabled={busy}>
              {busy ? 'Saving...' : 'Save Changes'}
            </button>
          </>
        }
      >
        <form id="edit-admin-form" className="admins-form-grid" onSubmit={handleSaveEdit}>
          <div className="admins-form-field">
            <label>Name</label>
            <input
              value={editForm.name || ''}
              onChange={(e) => setEditForm((p) => ({ ...p, name: e.target.value }))}
              required
            />
          </div>
          <div className="admins-form-field">
            <label>Email</label>
            <input
              type="email"
              value={editForm.email || ''}
              onChange={(e) => setEditForm((p) => ({ ...p, email: e.target.value }))}
              required
            />
          </div>
          <div className="admins-form-field">
            <label>Phone</label>
            <input
              value={editForm.phone || ''}
              onChange={(e) => setEditForm((p) => ({ ...p, phone: e.target.value }))}
            />
          </div>
          <div className="admins-form-field">
            <label>Assigned Organization</label>
            <select
              value={editForm.organizationId || ''}
              onChange={(e) => setEditForm((p) => ({ ...p, organizationId: e.target.value }))}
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
        </form>
      </Model>

      {/* Permissions Modal */}
      <Model
        isOpen={Boolean(permAdmin)}
        onClose={() => setPermAdmin(null)}
        title={`Permissions — ${permAdmin?.name || ''}`}
        footer={
          <>
            <button type="button" className="admins-btn-secondary" onClick={() => setPermAdmin(null)}>
              Cancel
            </button>
            <button
              type="button"
              className="admins-btn-primary"
              onClick={savePermissions}
              disabled={busy}
            >
              {busy ? 'Saving...' : 'Save Permissions'}
            </button>
          </>
        }
      >
        <div className="admins-perm-grid">
          {availablePerms.map((perm) => (
            <label key={perm} className="admins-perm-item">
              <input
                type="checkbox"
                checked={selectedPerms.includes(perm)}
                onChange={() => togglePerm(perm)}
              />
              <span>{perm.replaceAll('_', ' ').replace(':', ' → ')}</span>
            </label>
          ))}
        </div>
      </Model>

      {/* Reset Link Modal */}
      <Model
        isOpen={Boolean(resetResult)}
        onClose={() => setResetResult(null)}
        title="Secure Password Reset Link"
        size="sm"
        footer={
          <>
            <button
              type="button"
              className="admins-btn-secondary"
              onClick={() => setResetResult(null)}
            >
              Close
            </button>
            <button type="button" className="admins-btn-primary" onClick={copyResetUrl}>
              <Copy size={15} />
              <span>Copy Link</span>
            </button>
          </>
        }
      >
        {resetResult && (
          <div>
            <p style={{ margin: '0 0 8px', fontSize: '0.88rem' }}>
              Share this single-use 15-minute link with <strong>{resetResult.email}</strong>:
            </p>
            <div className="admins-reset-box">{resetResult.resetUrl}</div>
            <p style={{ margin: '10px 0 0', fontSize: '0.78rem', color: 'var(--text-muted)' }}>
              Expires at: {formatDateTime(resetResult.expiresAt)}
            </p>
          </div>
        )}
      </Model>

      {/* Login History Modal */}
      <Model
        isOpen={Boolean(historyData)}
        onClose={() => setHistoryData(null)}
        title={`Login History — ${historyData?.name || ''}`}
        size="lg"
        footer={
          <button
            type="button"
            className="admins-btn-secondary"
            onClick={() => setHistoryData(null)}
          >
            Close
          </button>
        }
      >
        {historyData && (
          <div>
            <p style={{ margin: '0 0 14px', fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
              <strong>{historyData.email}</strong> • Failed Attempts:{' '}
              <strong>{historyData.failedLoginAttempts || 0}</strong> • Last Login:{' '}
              <strong>{formatDateTime(historyData.lastLoginAt)}</strong>
            </p>
            {historyData.loginHistory?.length ? (
              <div className="admins-table-wrap">
                <table className="admins-table">
                  <thead>
                    <tr>
                      <th>Time</th>
                      <th>Status</th>
                      <th>IP</th>
                      <th>Reason / Agent</th>
                    </tr>
                  </thead>
                  <tbody>
                    {historyData.loginHistory.map((ev, idx) => (
                      <tr key={`${ev.loggedAt}-${idx}`}>
                        <td style={{ whiteSpace: 'nowrap' }}>{formatDateTime(ev.loggedAt)}</td>
                        <td>
                          <span className={`admins-badge ${ev.status}`}>{ev.status}</span>
                        </td>
                        <td>{ev.ip || '—'}</td>
                        <td>
                          <span className="admins-subtext">
                            {ev.reason || ev.userAgent || '—'}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="admins-empty">No login history recorded yet.</div>
            )}
          </div>
        )}
      </Model>
    </div>
  );
};

export default Admins;
