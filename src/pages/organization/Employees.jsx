import React, { useCallback, useEffect, useState } from 'react';
import {
  Search,
  GraduationCap,
  Trash2,
  Building2,
  Mail,
  Phone,
  MapPin,
  ArrowLeft,
  UserPlus,
  KeyRound,
  Copy,
  Check,
  Eye,
  EyeOff,
  Sparkles,
  Users,
  ShieldCheck,
  School,
  X,
  Power,
  ChevronRight,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import Profile from './Profile';
import Loader from '../../components/common/Loader';
import './CSS/Employees.css';

const generateStrongPassword = () => {
  const upper = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const lower = 'abcdefghijkmnpqrstuvwxyz';
  const nums = '23456789';
  const syms = '@#$!';
  const pick = (str) => str[Math.floor(Math.random() * str.length)];
  const core = [
    pick(upper),
    pick(lower),
    pick(nums),
    pick(syms),
    ...Array.from({ length: 6 }, () => pick(upper + lower + nums)),
  ];
  return core.sort(() => Math.random() - 0.5).join('');
};

const SuperAdminTeachersDirectory = () => {
  const { api } = useAuth();
  const [teachers, setTeachers] = useState([]);
  const [organizations, setOrganizations] = useState([]);
  const [selectedOrgId, setSelectedOrgId] = useState('');
  const [orgSearch, setOrgSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const [teacherSearch, setTeacherSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [toast, setToast] = useState(null);

  // Modals
  const [createModal, setCreateModal] = useState(null);
  const [resetModal, setResetModal] = useState(null);
  const [credentialsModal, setCredentialsModal] = useState(null);
  const [showCreatePw, setShowCreatePw] = useState(true);
  const [showResetPw, setShowResetPw] = useState(true);
  const [copiedKey, setCopiedKey] = useState('');

  const showToast = (text, type = 'success') => setToast({ text, type });

  const fetchTeachers = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (selectedOrgId) params.set('organizationId', selectedOrgId);
      if (teacherSearch.trim()) params.set('search', teacherSearch.trim());
      if (statusFilter) params.set('status', statusFilter);

      const { data } = await api.get(`/superadmin/teachers?${params.toString()}`);
      if (data.success) {
        setTeachers(data.data || []);
        setOrganizations(data.organizations || []);
      }
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to load organizations and teachers.', 'error');
    } finally {
      setLoading(false);
    }
  }, [api, selectedOrgId, teacherSearch, statusFilter]);

  useEffect(() => {
    fetchTeachers();
  }, [fetchTeachers]);

  const selectedOrg = organizations.find((o) => o._id === selectedOrgId) || null;

  const filteredOrgs = organizations.filter((o) => {
    const q = orgSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      String(o.companyName || '').toLowerCase().includes(q) ||
      String(o.organizationId || '').toLowerCase().includes(q) ||
      String(o.companyEmail || '').toLowerCase().includes(q) ||
      String(o.phoneNumber || '').toLowerCase().includes(q) ||
      String(o.address || '').toLowerCase().includes(q) ||
      String(o.industry || '').toLowerCase().includes(q)
    );
  });

  const platformTotals = organizations.reduce(
    (acc, o) => ({
      orgs: acc.orgs + 1,
      teachers: acc.teachers + (o.teacherCount || 0),
      activeTeachers: acc.activeTeachers + (o.activeTeacherCount || 0),
      admins: acc.admins + (o.adminCount || 0),
    }),
    { orgs: 0, teachers: 0, activeTeachers: 0, admins: 0 }
  );

  const openCreateModal = (orgId) => {
    const targetOrg = orgId || selectedOrgId || organizations[0]?._id || '';
    setShowCreatePw(true);
    setCreateModal({
      organizationId: targetOrg,
      name: '',
      email: '',
      password: generateStrongPassword(),
      phone: '',
      qualification: '',
      designation: 'Teacher',
      assignedSubjects: '',
    });
  };

  const handleCreateTeacher = async (e) => {
    e.preventDefault();
    if (!createModal) return;
    setBusy(true);
    try {
      const { data } = await api.post('/superadmin/teachers', {
        ...createModal,
        email: createModal.email.trim(),
      });
      setCreateModal(null);
      setCredentialsModal(data.credentials);
      showToast(data.message);
      await fetchTeachers();
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to create teacher account.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    if (!resetModal) return;
    setBusy(true);
    try {
      const { data } = await api.patch(`/superadmin/teachers/${resetModal.teacherId}/password`, {
        password: resetModal.password,
      });
      setResetModal(null);
      setCredentialsModal(data.credentials);
      showToast(data.message);
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to reset teacher password.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleToggleStatus = async (teacher) => {
    const nextStatus = teacher.status === 'active' ? 'inactive' : 'active';
    setBusy(true);
    try {
      const { data } = await api.patch(`/superadmin/teachers/${teacher._id}/status`, {
        status: nextStatus,
      });
      showToast(data.message);
      await fetchTeachers();
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to update status.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteOrganization = async (org, e) => {
    if (e) e.stopPropagation();
    const ok = window.confirm(
      `Permanently delete organization "${org.companyName}" (${org.organizationId || ''})?\n\nThis will also remove its admins, teachers, classes, students, attendance, and fee records.`
    );
    if (!ok) return;
    setBusy(true);
    try {
      const { data } = await api.delete(`/organizations/${org._id}?permanent=true`);
      showToast(data.message || `Organization "${org.companyName}" deleted.`);
      if (selectedOrgId === org._id) setSelectedOrgId('');
      await fetchTeachers();
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to delete organization.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteTeacher = async (teacher) => {
    if (!window.confirm(`Permanently delete teacher "${teacher.name}" (${teacher.email})?`)) return;
    setBusy(true);
    try {
      const { data } = await api.delete(`/superadmin/teachers/${teacher._id}`);
      showToast(data.message || 'Teacher deleted.');
      await fetchTeachers();
    } catch (err) {
      showToast(err.response?.data?.message || 'Delete failed.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const copyText = async (text, key) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(''), 1800);
    } catch {
      showToast('Copy failed. Please copy manually.', 'error');
    }
  };

  return (
    <div className="emp-page">
      <header className="emp-head">
        <div>
          <h1>{selectedOrg ? selectedOrg.companyName : 'Teacher Management'}</h1>
          <p>
            {selectedOrg
              ? 'Full organization details, teacher accounts, and Teacher ID & Password provisioning.'
              : 'Click any organization to view full details, total teachers, and create Teacher ID & Password.'}
          </p>
        </div>
        <div className="sa-tm-head-actions">
          {selectedOrg && (
            <>
              <button
                type="button"
                className="sa-tm-btn-sec"
                onClick={() => {
                  setSelectedOrgId('');
                  setTeacherSearch('');
                  setStatusFilter('');
                }}
              >
                <ArrowLeft size={15} /> All Organizations
              </button>
              <button
                type="button"
                className="sa-action-btn danger"
                disabled={busy}
                style={{ padding: '8px 13px', fontSize: '0.83rem' }}
                onClick={(e) => handleDeleteOrganization(selectedOrg, e)}
              >
                <Trash2 size={15} /> Delete Organization
              </button>
            </>
          )}
          <button
            type="button"
            className="sa-tm-btn-pri"
            disabled={!organizations.length}
            onClick={() => openCreateModal(selectedOrgId)}
          >
            <UserPlus size={16} /> Create Teacher ID &amp; Password
          </button>
        </div>
      </header>

      {toast && (
        <div className={`emp-toast ${toast.type === 'error' ? 'error' : 'success'}`} role="status">
          <span>{toast.text}</span>
          <button type="button" onClick={() => setToast(null)}>✕</button>
        </div>
      )}

      {/* VIEW 1: ALL ORGANIZATIONS CARDS */}
      {!selectedOrg && (
        <>
          <div className="sa-tm-kpis">
            <div className="sa-tm-kpi">
              <div className="sa-tm-kpi-ico indigo"><Building2 size={19} /></div>
              <div>
                <span>Organizations</span>
                <strong>{platformTotals.orgs}</strong>
              </div>
            </div>
            <div className="sa-tm-kpi">
              <div className="sa-tm-kpi-ico pink"><GraduationCap size={19} /></div>
              <div>
                <span>Total Teachers</span>
                <strong>{platformTotals.teachers}</strong>
              </div>
            </div>
            <div className="sa-tm-kpi">
              <div className="sa-tm-kpi-ico green"><Users size={19} /></div>
              <div>
                <span>Active Teachers</span>
                <strong>{platformTotals.activeTeachers}</strong>
              </div>
            </div>
            <div className="sa-tm-kpi">
              <div className="sa-tm-kpi-ico blue"><ShieldCheck size={19} /></div>
              <div>
                <span>Org Admins</span>
                <strong>{platformTotals.admins}</strong>
              </div>
            </div>
          </div>

          <div className="emp-toolbar">
            <div className="emp-search">
              <Search size={16} />
              <input
                type="text"
                placeholder="Search organization name, ID, email, phone, or address..."
                value={orgSearch}
                onChange={(e) => setOrgSearch(e.target.value)}
              />
            </div>
          </div>

          {loading ? (
            <Loader label="Loading organizations..." />
          ) : filteredOrgs.length === 0 ? (
            <div className="emp-empty">
              <h3>No organizations found</h3>
              <p>Create an organization first to view details and assign Teacher accounts.</p>
            </div>
          ) : (
            <div className="sa-org-grid">
              {filteredOrgs.map((org) => (
                <button
                  key={org._id}
                  type="button"
                  className="sa-org-card"
                  onClick={() => {
                    setSelectedOrgId(org._id);
                    setTeacherSearch('');
                    setStatusFilter('');
                  }}
                >
                  <div className="sa-org-card-top">
                    <div className="sa-org-avatar">
                      {org.companyName?.slice(0, 2).toUpperCase() || 'OR'}
                    </div>
                    <div className="sa-org-title">
                      <strong>{org.companyName}</strong>
                      <span>ID: {org.organizationId || '—'}</span>
                    </div>
                    <span className={`emp-status ${org.status}`}>{org.status}</span>
                  </div>

                  <div className="sa-org-info-list">
                    <span><Mail size={13} /> {org.companyEmail || '—'}</span>
                    <span><Phone size={13} /> {org.phoneNumber || '—'}</span>
                    <span><MapPin size={13} /> {org.address || 'Address not added'}</span>
                    <span>
                      <School size={13} /> {org.industry || 'Education'} • Plan:{' '}
                      {org.subscriptionPlan?.name || org.subscriptionStatus || 'Trial'}
                    </span>
                  </div>

                  <div className="sa-org-stats">
                    <div className="sa-org-stat highlight">
                      <strong>{org.teacherCount || 0}</strong>
                      <span>Teachers</span>
                    </div>
                    <div className="sa-org-stat">
                      <strong>{org.adminCount || 0}</strong>
                      <span>Admins</span>
                    </div>
                    <div className="sa-org-stat">
                      <strong>{org.classCount || 0}</strong>
                      <span>Classes</span>
                    </div>
                    <div className="sa-org-stat">
                      <strong>{org.studentCount || 0}</strong>
                      <span>Students</span>
                    </div>
                  </div>

                  <div className="sa-org-card-foot">
                    <span>
                      Active Teachers: <strong>{org.activeTeacherCount || 0}</strong> • Limit:{' '}
                      <strong>{org.employeeLimit || '—'}</strong>
                    </span>
                    <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                      <span
                        role="button"
                        tabIndex={0}
                        className="sa-org-del-link"
                        title={`Delete ${org.companyName}`}
                        onClick={(e) => handleDeleteOrganization(org, e)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') handleDeleteOrganization(org, e);
                        }}
                      >
                        <Trash2 size={13} /> Delete
                      </span>
                      <span className="sa-org-open-cta">
                        Open <ChevronRight size={15} />
                      </span>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </>
      )}

      {/* VIEW 2: SELECTED ORGANIZATION FULL DETAILS + TEACHERS */}
      {selectedOrg && (
        <>
          <section className="sa-org-detail-card">
            <div className="sa-org-detail-head">
              <div className="sa-org-detail-title">
                <div className="sa-org-avatar lg">
                  {selectedOrg.companyName?.slice(0, 2).toUpperCase() || 'OR'}
                </div>
                <div>
                  <div className="sa-org-badge-row">
                    <h2>{selectedOrg.companyName}</h2>
                    <span className={`emp-status ${selectedOrg.status}`}>{selectedOrg.status}</span>
                    <span className="emp-chip">ID: {selectedOrg.organizationId || '—'}</span>
                  </div>
                  <p>
                    {selectedOrg.industry || 'Education'} • Plan:{' '}
                    <strong>{selectedOrg.subscriptionPlan?.name || selectedOrg.subscriptionStatus || 'Trial'}</strong>{' '}
                    • Created:{' '}
                    {selectedOrg.createdAt
                      ? new Date(selectedOrg.createdAt).toLocaleDateString('en-IN')
                      : '—'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                className="sa-tm-btn-pri"
                onClick={() => openCreateModal(selectedOrg._id)}
              >
                <UserPlus size={15} /> Add Teacher (ID &amp; Password)
              </button>
            </div>

            <div className="sa-org-detail-grid">
              <div className="sa-detail-box">
                <span>School Email</span>
                <strong><Mail size={13} /> {selectedOrg.companyEmail || '—'}</strong>
              </div>
              <div className="sa-detail-box">
                <span>Principal &amp; Board</span>
                <strong>
                  {selectedOrg.principalName || '—'} ({selectedOrg.board || 'CBSE'})
                </strong>
              </div>
              <div className="sa-detail-box">
                <span>Affiliation / Classes</span>
                <strong>
                  {selectedOrg.affiliationNumber || '—'} • {selectedOrg.classesOffered || 'LKG–Class 12'}
                </strong>
              </div>
              <div className="sa-detail-box">
                <span>Phone &amp; Medium</span>
                <strong><Phone size={13} /> {selectedOrg.phoneNumber || '—'} • {selectedOrg.medium || 'English'}</strong>
              </div>
              <div className="sa-detail-box">
                <span>School Address</span>
                <strong><MapPin size={13} /> {selectedOrg.address || 'Not provided'}</strong>
              </div>
              <div className="sa-detail-box">
                <span>Teacher / Staff Limit</span>
                <strong>{selectedOrg.employeeLimit || 'Unlimited'}</strong>
              </div>
            </div>

            {selectedOrg.admins?.length > 0 && (
              <div className="sa-org-admins-row">
                <span className="sa-admins-label">
                  <ShieldCheck size={14} /> Organization Admin(s):
                </span>
                {selectedOrg.admins.map((a) => (
                  <span key={a._id} className="emp-chip">
                    {a.name} ({a.email})
                  </span>
                ))}
              </div>
            )}

            <div className="sa-tm-kpis">
              <div className="sa-tm-kpi">
                <div className="sa-tm-kpi-ico pink"><GraduationCap size={18} /></div>
                <div><span>Total Teachers</span><strong>{selectedOrg.teacherCount || 0}</strong></div>
              </div>
              <div className="sa-tm-kpi">
                <div className="sa-tm-kpi-ico green"><Users size={18} /></div>
                <div><span>Active Teachers</span><strong>{selectedOrg.activeTeacherCount || 0}</strong></div>
              </div>
              <div className="sa-tm-kpi">
                <div className="sa-tm-kpi-ico indigo"><Power size={18} /></div>
                <div><span>Inactive Teachers</span><strong>{selectedOrg.inactiveTeacherCount || 0}</strong></div>
              </div>
              <div className="sa-tm-kpi">
                <div className="sa-tm-kpi-ico blue"><School size={18} /></div>
                <div><span>Classes / Students</span><strong>{selectedOrg.classCount || 0} / {selectedOrg.studentCount || 0}</strong></div>
              </div>
            </div>
          </section>

          <div className="emp-toolbar">
            <div className="emp-search">
              <Search size={16} />
              <input
                type="text"
                placeholder="Search teacher name, email ID, or phone..."
                value={teacherSearch}
                onChange={(e) => setTeacherSearch(e.target.value)}
              />
            </div>
            <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
              <option value="">All Status</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          </div>

          {loading ? (
            <Loader label="Loading organization teachers..." />
          ) : teachers.length === 0 ? (
            <div className="emp-empty">
              <h3>No teachers in {selectedOrg.companyName} yet</h3>
              <p>Click <strong>"Create Teacher ID &amp; Password"</strong> above to add the first teacher.</p>
            </div>
          ) : (
            <div className="emp-table-wrap">
              <table className="emp-table">
                <thead>
                  <tr>
                    <th>Teacher &amp; Login ID</th>
                    <th>Teacher Code</th>
                    <th>Qualification</th>
                    <th>Assigned Subjects</th>
                    <th>Status</th>
                    <th>Last Login</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {teachers.map((t) => (
                    <tr key={t._id}>
                      <td>
                        <strong>{t.name}</strong>
                        <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                          ID: {t.email}{t.phone ? ` • ${t.phone}` : ''}
                        </div>
                      </td>
                      <td><strong>{t.teacherCode}</strong></td>
                      <td>{t.qualification || t.designation || 'Teacher'}</td>
                      <td>
                        {t.assignedSubjects?.length ? (
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                            {t.assignedSubjects.map((sub) => (
                              <span key={sub} className="emp-chip">{sub}</span>
                            ))}
                          </div>
                        ) : (
                          <span style={{ color: 'var(--text-muted)', fontSize: '0.78rem' }}>
                            Not assigned
                          </span>
                        )}
                      </td>
                      <td><span className={`emp-status ${t.status}`}>{t.status}</span></td>
                      <td style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                        {t.lastLoginAt ? new Date(t.lastLoginAt).toLocaleString('en-IN') : 'Never'}
                      </td>
                      <td>
                        <div className="sa-row-actions">
                          <button
                            type="button"
                            className="sa-action-btn"
                            title="Reset Teacher Password"
                            onClick={() => {
                              setShowResetPw(true);
                              setResetModal({
                                teacherId: t._id,
                                name: t.name,
                                email: t.email,
                                password: generateStrongPassword(),
                              });
                            }}
                          >
                            <KeyRound size={13} /> Password
                          </button>
                          <button
                            type="button"
                            className="sa-action-btn"
                            disabled={busy}
                            title={t.status === 'active' ? 'Deactivate Teacher' : 'Activate Teacher'}
                            onClick={() => handleToggleStatus(t)}
                          >
                            <Power size={13} /> {t.status === 'active' ? 'Disable' : 'Enable'}
                          </button>
                          <button
                            type="button"
                            className="sa-action-btn danger"
                            disabled={busy}
                            title="Delete Teacher"
                            onClick={() => handleDeleteTeacher(t)}
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}

      {/* Modal 1: Create Teacher ID & Password */}
      {createModal && (
        <div className="sa-modal-bg" onClick={() => setCreateModal(null)}>
          <form className="sa-modal" onClick={(e) => e.stopPropagation()} onSubmit={handleCreateTeacher}>
            <div className="sa-modal-head">
              <div>
                <h2>Create Teacher ID &amp; Password</h2>
                <p>Teacher will use this Email ID and Password on the Teacher Login tab.</p>
              </div>
              <button type="button" className="sa-close-btn" onClick={() => setCreateModal(null)}>
                <X size={18} />
              </button>
            </div>

            <div className="sa-form-grid">
              <div className="sa-field span-2">
                <label>Organization / School</label>
                <select
                  value={createModal.organizationId}
                  onChange={(e) => setCreateModal((p) => ({ ...p, organizationId: e.target.value }))}
                  required
                >
                  <option value="">Select Organization</option>
                  {organizations.map((o) => (
                    <option key={o._id} value={o._id}>
                      {o.companyName} (ID: {o.organizationId}) — {o.teacherCount || 0} teachers
                    </option>
                  ))}
                </select>
              </div>
              <div className="sa-field">
                <label>Teacher Full Name</label>
                <input
                  value={createModal.name}
                  onChange={(e) => setCreateModal((p) => ({ ...p, name: e.target.value }))}
                  placeholder="e.g. Sunita Sharma"
                  required
                />
              </div>
              <div className="sa-field">
                <label>Phone Number (optional)</label>
                <input
                  value={createModal.phone}
                  onChange={(e) => setCreateModal((p) => ({ ...p, phone: e.target.value }))}
                  placeholder="+91 9876543210"
                />
              </div>
              <div className="sa-field span-2">
                <label>Teacher Login Email ID</label>
                <input
                  type="email"
                  value={createModal.email}
                  onChange={(e) => setCreateModal((p) => ({ ...p, email: e.target.value }))}
                  placeholder="teacher@school.edu"
                  required
                />
              </div>
              <div className="sa-field span-2">
                <div className="sa-label-row">
                  <label>Password</label>
                  <button
                    type="button"
                    className="sa-gen-btn"
                    onClick={() => setCreateModal((p) => ({ ...p, password: generateStrongPassword() }))}
                  >
                    <Sparkles size={12} /> Auto-Generate
                  </button>
                </div>
                <div className="sa-pw-wrap">
                  <input
                    type={showCreatePw ? 'text' : 'password'}
                    value={createModal.password}
                    onChange={(e) => setCreateModal((p) => ({ ...p, password: e.target.value }))}
                    placeholder="Min 8 chars, A-Z, a-z, 0-9"
                    required
                  />
                  <button
                    type="button"
                    className="sa-eye-btn"
                    onClick={() => setShowCreatePw((v) => !v)}
                    aria-label="Toggle password visibility"
                  >
                    {showCreatePw ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </div>
              </div>
              <div className="sa-field">
                <label>Qualification (optional)</label>
                <input
                  value={createModal.qualification}
                  onChange={(e) => setCreateModal((p) => ({ ...p, qualification: e.target.value }))}
                  placeholder="M.Sc, B.Ed"
                />
              </div>
              <div className="sa-field">
                <label>Designation</label>
                <input
                  value={createModal.designation}
                  onChange={(e) => setCreateModal((p) => ({ ...p, designation: e.target.value }))}
                  placeholder="Senior Teacher"
                />
              </div>
              <div className="sa-field span-2">
                <label>Subjects (comma separated, optional)</label>
                <input
                  value={createModal.assignedSubjects}
                  onChange={(e) => setCreateModal((p) => ({ ...p, assignedSubjects: e.target.value }))}
                  placeholder="Mathematics, Science"
                />
              </div>
            </div>

            <div className="sa-modal-foot">
              <button type="button" className="sa-tm-btn-sec" onClick={() => setCreateModal(null)}>
                Cancel
              </button>
              <button type="submit" className="sa-tm-btn-pri" disabled={busy}>
                {busy ? 'Creating...' : 'Create Teacher Account'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal 2: Reset Teacher Password */}
      {resetModal && (
        <div className="sa-modal-bg" onClick={() => setResetModal(null)}>
          <form className="sa-modal" style={{ width: 'min(480px, 100%)' }} onClick={(e) => e.stopPropagation()} onSubmit={handleResetPassword}>
            <div className="sa-modal-head">
              <div>
                <h2>Reset Teacher Password</h2>
                <p>{resetModal.name} ({resetModal.email})</p>
              </div>
              <button type="button" className="sa-close-btn" onClick={() => setResetModal(null)}>
                <X size={18} />
              </button>
            </div>

            <div className="sa-field">
              <div className="sa-label-row">
                <label>New Password</label>
                <button
                  type="button"
                  className="sa-gen-btn"
                  onClick={() => setResetModal((p) => ({ ...p, password: generateStrongPassword() }))}
                >
                  <Sparkles size={12} /> Auto-Generate
                </button>
              </div>
              <div className="sa-pw-wrap">
                <input
                  type={showResetPw ? 'text' : 'password'}
                  value={resetModal.password}
                  onChange={(e) => setResetModal((p) => ({ ...p, password: e.target.value }))}
                  required
                />
                <button
                  type="button"
                  className="sa-eye-btn"
                  onClick={() => setShowResetPw((v) => !v)}
                >
                  {showResetPw ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
            </div>

            <div className="sa-modal-foot">
              <button type="button" className="sa-tm-btn-sec" onClick={() => setResetModal(null)}>
                Cancel
              </button>
              <button type="submit" className="sa-tm-btn-pri" disabled={busy}>
                {busy ? 'Updating...' : 'Save New Password'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal 3: Copyable Credentials Ready Card */}
      {credentialsModal && (
        <div className="sa-modal-bg" onClick={() => setCredentialsModal(null)}>
          <div className="sa-modal" style={{ width: 'min(480px, 100%)' }} onClick={(e) => e.stopPropagation()}>
            <div className="sa-modal-head">
              <div>
                <h2>Teacher Login Credentials Ready</h2>
                <p>Share these details safely with the teacher for {credentialsModal.organizationName}.</p>
              </div>
              <button type="button" className="sa-close-btn" onClick={() => setCredentialsModal(null)}>
                <X size={18} />
              </button>
            </div>

            <div className="sa-cred-card">
              <div className="sa-cred-row">
                <span>Organization</span>
                <strong>{credentialsModal.organizationName}</strong>
              </div>
              <div className="sa-cred-row">
                <span>Teacher Name</span>
                <strong>{credentialsModal.teacherName}</strong>
              </div>
              {credentialsModal.teacherCode && (
                <div className="sa-cred-row">
                  <span>Teacher Code</span>
                  <strong>{credentialsModal.teacherCode}</strong>
                </div>
              )}
              <div className="sa-cred-row">
                <span>Login Portal</span>
                <strong className="emp-chip">Teacher Tab</strong>
              </div>
              <div className="sa-cred-row">
                <span>Email ID</span>
                <div className="sa-cred-copy">
                  <code>{credentialsModal.email}</code>
                  <button type="button" onClick={() => copyText(credentialsModal.email, 'email')}>
                    {copiedKey === 'email' ? <Check size={14} /> : <Copy size={14} />}
                  </button>
                </div>
              </div>
              <div className="sa-cred-row">
                <span>Password</span>
                <div className="sa-cred-copy">
                  <code>{credentialsModal.password}</code>
                  <button type="button" onClick={() => copyText(credentialsModal.password, 'pw')}>
                    {copiedKey === 'pw' ? <Check size={14} /> : <Copy size={14} />}
                  </button>
                </div>
              </div>
            </div>

            <div className="sa-modal-foot">
              <button
                type="button"
                className="sa-tm-btn-pri"
                onClick={() =>
                  copyText(
                    `School: ${credentialsModal.organizationName}\nTeacher: ${credentialsModal.teacherName}\nPortal: Teacher Login\nEmail ID: ${credentialsModal.email}\nPassword: ${credentialsModal.password}`,
                    'all'
                  )
                }
              >
                {copiedKey === 'all' ? <Check size={15} /> : <Copy size={15} />}
                {copiedKey === 'all' ? 'Copied All!' : 'Copy All Credentials'}
              </button>
              <button type="button" className="sa-tm-btn-sec" onClick={() => setCredentialsModal(null)}>
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const Employees = () => {
  const { user } = useAuth();
  if (user?.role === 'SUPER_ADMIN') {
    return <SuperAdminTeachersDirectory />;
  }
  return <Profile initialTab="teachers" />;
};

export default Employees;
