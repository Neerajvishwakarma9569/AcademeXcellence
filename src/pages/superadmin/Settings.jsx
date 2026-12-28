import React, { useCallback, useEffect, useState } from 'react';
import {
  ShieldCheck,
  History,
  Settings as SettingsIcon,
  UserCircle,
  Download,
  Save,
  KeyRound,
  Trash2,
  Monitor,
  Smartphone,
  Tablet,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import Pagination from '../../components/common/Pagination';
import Loader from '../../components/common/Loader';
import './CSS/Setting.css';

const TABS = [
  { key: 'settings', label: 'System Settings & Backup', icon: SettingsIcon },
  { key: 'roles', label: 'Roles & Permissions', icon: ShieldCheck },
  { key: 'profile', label: 'My Profile & Security', icon: UserCircle },
];

const formatDateTime = (iso) =>
  iso ? new Date(iso).toLocaleString('en-IN') : '—';

const getClientDeviceInfo = (ev) => {
  if (ev?.device?.label) return ev.device;
  const s = String(ev?.userAgent || '');
  if (!s) return { deviceType: 'desktop', os: 'Unknown OS', browser: 'Unknown Browser', label: 'Unknown Device' };
  let deviceType = 'desktop';
  let os = 'Unknown OS';
  if (/ipad|tablet|playbook|silk/i.test(s) || (/android/i.test(s) && !/mobile/i.test(s))) deviceType = 'tablet';
  else if (/iphone|ipod|android.*mobile|windows phone|blackberry|mobile/i.test(s)) deviceType = 'mobile';

  if (/iphone/i.test(s)) os = 'iPhone (iOS)';
  else if (/ipad/i.test(s)) os = 'iPad (iPadOS)';
  else if (/android/i.test(s)) os = 'Android';
  else if (/windows nt 10\.0/i.test(s)) os = 'Windows 10/11';
  else if (/windows/i.test(s)) os = 'Windows';
  else if (/cros/i.test(s)) os = 'ChromeOS';
  else if (/mac os x|macintosh/i.test(s)) os = 'macOS';
  else if (/linux/i.test(s)) os = 'Linux';

  let browser = 'Browser';
  if (/edg\//i.test(s)) browser = 'Edge';
  else if (/opr\/|opera/i.test(s)) browser = 'Opera';
  else if (/chrome|crios/i.test(s) && !/edg\//i.test(s)) browser = 'Chrome';
  else if (/firefox|fxios/i.test(s)) browser = 'Firefox';
  else if (/safari/i.test(s) && !/chrome|crios/i.test(s)) browser = 'Safari';

  const typeLabel = deviceType === 'mobile' ? 'Mobile' : deviceType === 'tablet' ? 'Tablet' : 'Desktop / Laptop';
  return { deviceType, os, browser, label: `${typeLabel} • ${os} • ${browser}` };
};

const Settings = ({ initialTab = 'settings' }) => {
  const { api, changePassword, refreshMe } = useAuth();
  const [activeTab, setActiveTab] = useState(initialTab === 'logs' ? 'settings' : initialTab);
  const [toast, setToast] = useState(null);
  const [busy, setBusy] = useState(false);

  // Sync tab when navigating across sidebar links
  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  // Settings state
  const [config, setConfig] = useState(null);

  // Roles state
  const [roles, setRoles] = useState([]);

  // Logs state
  const [logs, setLogs] = useState([]);
  const [logModules, setLogModules] = useState([]);
  const [failedCount, setFailedCount] = useState(0);
  const [logPagination, setLogPagination] = useState({ total: 0, page: 1, limit: 15, totalPages: 1 });
  const [logFilters, setLogFilters] = useState({ search: '', module: '', status: '', page: 1 });

  // Profile state
  const [profile, setProfile] = useState(null);
  const [profileForm, setProfileForm] = useState({ name: '', phone: '' });
  const [pwdForm, setPwdForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [twoFactorKey, setTwoFactorKey] = useState('');

  const showToast = (text, type = 'success') => setToast({ text, type });

  const loadSettings = useCallback(async () => {
    try {
      const { data } = await api.get('/superadmin/settings');
      if (data.success) setConfig(data.data);
    } catch {
      showToast('Failed to load system settings.', 'error');
    }
  }, [api]);

  const loadRoles = useCallback(async () => {
    try {
      const { data } = await api.get('/superadmin/roles');
      if (data.success) setRoles(data.data || []);
    } catch {
      showToast('Failed to load roles matrix.', 'error');
    }
  }, [api]);

  const loadLogs = useCallback(async () => {
    try {
      const params = new URLSearchParams({
        page: String(logFilters.page),
        limit: '15',
      });
      if (logFilters.search.trim()) params.set('search', logFilters.search.trim());
      if (logFilters.module) params.set('module', logFilters.module);
      if (logFilters.status) params.set('status', logFilters.status);

      const { data } = await api.get(`/superadmin/activity-logs?${params.toString()}`);
      if (data.success) {
        setLogs(data.data || []);
        setLogModules(data.modules || []);
        setFailedCount(data.failedCount || 0);
        setLogPagination(data.pagination);
      }
    } catch {
      showToast('Failed to load activity logs.', 'error');
    }
  }, [api, logFilters]);

  const loadProfile = useCallback(async () => {
    try {
      const { data } = await api.get('/superadmin/profile');
      if (data.success) {
        setProfile(data.data);
        setProfileForm({ name: data.data.name || '', phone: data.data.phone || '' });
      }
    } catch {
      showToast('Failed to load profile.', 'error');
    }
  }, [api]);

  useEffect(() => {
    if (activeTab === 'settings') loadSettings();
    else if (activeTab === 'roles') loadRoles();
    else if (activeTab === 'logs') loadLogs();
    else if (activeTab === 'profile') loadProfile();
  }, [activeTab, loadSettings, loadRoles, loadLogs, loadProfile]);

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const { data } = await api.put('/superadmin/settings', config);
      showToast(data.message || 'Settings saved.');
      setConfig(data.data);
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to save settings.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleBackupDownload = async () => {
    setBusy(true);
    try {
      const response = await api.get('/superadmin/backup/export', { responseType: 'blob' });
      const blob = new Blob([response.data], { type: 'application/json' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `attendflow-backup-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
      showToast('Platform backup snapshot downloaded.');
    } catch {
      showToast('Failed to export backup snapshot.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const { data } = await api.put('/superadmin/profile', profileForm);
      showToast(data.message || 'Profile updated.');
      setProfile((prev) => ({ ...prev, ...data.data }));
      refreshMe();
    } catch (err) {
      showToast(err.response?.data?.message || 'Profile update failed.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (pwdForm.newPassword !== pwdForm.confirmPassword) {
      showToast('New passwords do not match.', 'error');
      return;
    }
    setBusy(true);
    try {
      const data = await changePassword({
        currentPassword: pwdForm.currentPassword,
        newPassword: pwdForm.newPassword,
      });
      showToast(data.message || 'Password changed.');
      setPwdForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err) {
      const errs = err.response?.data?.errors;
      showToast(
        Array.isArray(errs) && errs.length
          ? errs.map((x) => x.message).join(' • ')
          : err.response?.data?.message || 'Failed to change password.',
        'error'
      );
    } finally {
      setBusy(false);
    }
  };

  const handleToggle2FA = async () => {
    setBusy(true);
    try {
      const next = !profile?.twoFactorEnabled;
      const { data } = await api.patch('/superadmin/profile/2fa', { enabled: next });
      setProfile((prev) => ({ ...prev, twoFactorEnabled: data.twoFactorEnabled }));
      setTwoFactorKey(data.setupKey || '');
      showToast(data.message);
    } catch (err) {
      showToast(err.response?.data?.message || '2FA update failed.', 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="sys-page">
      <header className="sys-header">
        <h1>Security &amp; System Console</h1>
        <p>Manage platform configuration, backups, RBAC roles, audit logs, and Super Admin security.</p>
      </header>

      <nav className="sys-tabs" role="tablist">
        {TABS.map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.key}
              type="button"
              role="tab"
              aria-selected={activeTab === t.key}
              className={`sys-tab ${activeTab === t.key ? 'active' : ''}`}
              onClick={() => setActiveTab(t.key)}
            >
              <Icon size={15} />
              <span>{t.label}</span>
            </button>
          );
        })}
      </nav>

      {toast && (
        <div className={`sys-toast ${toast.type === 'error' ? 'error' : ''}`}>
          <span>{toast.text}</span>
          <button type="button" onClick={() => setToast(null)}>
            ✕
          </button>
        </div>
      )}

      {/* SETTINGS & BACKUP TAB */}
      {activeTab === 'settings' && (
        <>
          <section className="sys-card">
            <h3>Platform Configuration</h3>
            {!config ? (
              <Loader label="Loading settings..." />
            ) : (
              <form className="sys-form-grid" onSubmit={handleSaveSettings}>
                <div className="sys-field">
                  <label>Platform Name</label>
                  <input
                    value={config.platformName || ''}
                    onChange={(e) => setConfig((p) => ({ ...p, platformName: e.target.value }))}
                  />
                </div>
                <div className="sys-field">
                  <label>Support Email</label>
                  <input
                    type="email"
                    value={config.supportEmail || ''}
                    onChange={(e) => setConfig((p) => ({ ...p, supportEmail: e.target.value }))}
                  />
                </div>
                <div className="sys-field">
                  <label>Default Employee Limit</label>
                  <input
                    type="number"
                    min={1}
                    value={config.defaultEmployeeLimit ?? 25}
                    onChange={(e) =>
                      setConfig((p) => ({ ...p, defaultEmployeeLimit: Number(e.target.value) }))
                    }
                  />
                </div>
                <div className="sys-field">
                  <label>Max Failed Login Attempts</label>
                  <input
                    type="number"
                    min={3}
                    max={20}
                    value={config.maxFailedLoginAttempts ?? 5}
                    onChange={(e) =>
                      setConfig((p) => ({ ...p, maxFailedLoginAttempts: Number(e.target.value) }))
                    }
                  />
                </div>
                <div className="sys-field">
                  <label>Session Timeout (minutes)</label>
                  <input
                    type="number"
                    min={15}
                    value={config.sessionTimeoutMinutes ?? 1440}
                    onChange={(e) =>
                      setConfig((p) => ({ ...p, sessionTimeoutMinutes: Number(e.target.value) }))
                    }
                  />
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10, justifyContent: 'center' }}>
                  <label className="sys-check">
                    <input
                      type="checkbox"
                      checked={Boolean(config.maintenanceMode)}
                      onChange={(e) => setConfig((p) => ({ ...p, maintenanceMode: e.target.checked }))}
                    />
                    <span>Enable Maintenance Mode</span>
                  </label>
                  <label className="sys-check">
                    <input
                      type="checkbox"
                      checked={Boolean(config.allowPublicRegistration)}
                      onChange={(e) =>
                        setConfig((p) => ({ ...p, allowPublicRegistration: e.target.checked }))
                      }
                    />
                    <span>Allow Public Organization Registration</span>
                  </label>
                </div>
                <div style={{ gridColumn: '1 / -1' }}>
                  <button type="submit" className="sys-btn-primary" disabled={busy}>
                    <Save size={15} />
                    <span>{busy ? 'Saving...' : 'Save Configuration'}</span>
                  </button>
                </div>
              </form>
            )}
          </section>

          <section className="sys-card">
            <h3>Backup Management</h3>
            <div className="sys-backup-row">
              <div>
                <strong>Full JSON Database Snapshot (Password-Safe)</strong>
                <div style={{ fontSize: '0.83rem', color: 'var(--text-secondary)', marginTop: 4 }}>
                  Exports organizations, plans, subscriptions, payments, employees, notifications,
                  and sanitized user accounts.
                </div>
              </div>
              <button
                type="button"
                className="sys-btn-primary"
                disabled={busy}
                onClick={handleBackupDownload}
              >
                <Download size={15} />
                <span>Download Backup</span>
              </button>
            </div>
          </section>
        </>
      )}

      {/* ROLES & PERMISSIONS TAB */}
      {activeTab === 'roles' && (
        <section className="sys-card">
          <h3>Role-Based Access Control (RBAC)</h3>
          <div className="sys-roles-grid">
            {roles.map((r) => (
              <article key={r.role} className="sys-role-card">
                <h4>{r.role}</h4>
                <span style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                  {r.userCount} active user(s)
                </span>
                <div className="sys-perm-chips">
                  {(r.permissions || []).map((perm) => (
                    <span key={perm} className="sys-perm-chip">
                      {perm}
                    </span>
                  ))}
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* ACTIVITY LOGS TAB */}
      {activeTab === 'logs' && (
        <section className="sys-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
            <h3>Audit &amp; Activity Logs</h3>
            <span className="sys-badge failed">Failed events: {failedCount}</span>
          </div>

          <div className="sys-toolbar">
            <input
              className="sys-search"
              placeholder="Search actor email, action, IP, or description..."
              value={logFilters.search}
              onChange={(e) => setLogFilters((p) => ({ ...p, search: e.target.value, page: 1 }))}
            />
            <select
              className="sys-select"
              value={logFilters.module}
              onChange={(e) => setLogFilters((p) => ({ ...p, module: e.target.value, page: 1 }))}
            >
              <option value="">All Modules</option>
              {logModules.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
            <select
              className="sys-select"
              value={logFilters.status}
              onChange={(e) => setLogFilters((p) => ({ ...p, status: e.target.value, page: 1 }))}
            >
              <option value="">All Statuses</option>
              <option value="success">Success</option>
              <option value="failed">Failed Attempts</option>
            </select>
          </div>

          <div className="sys-table-wrap">
            <table className="sys-table">
              <thead>
                <tr>
                  <th>Time</th>
                  <th>Actor</th>
                  <th>Module</th>
                  <th>Action</th>
                  <th>Description</th>
                  <th>IP</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {logs.map((l) => (
                  <tr key={l._id}>
                    <td style={{ whiteSpace: 'nowrap' }}>{formatDateTime(l.createdAt)}</td>
                    <td>{l.actorEmail || 'System'}</td>
                    <td style={{ textTransform: 'capitalize' }}>{l.module}</td>
                    <td>
                      <strong>{l.action}</strong>
                    </td>
                    <td>{l.description || '—'}</td>
                    <td>{l.ip || '—'}</td>
                    <td>
                      <span className={`sys-badge ${l.status}`}>{l.status}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <Pagination
            page={logPagination.page}
            totalPages={logPagination.totalPages}
            total={logPagination.total}
            limit={logPagination.limit}
            onPageChange={(nextPage) => setLogFilters((p) => ({ ...p, page: nextPage }))}
          />
        </section>
      )}

      {/* PROFILE & SECURITY TAB */}
      {activeTab === 'profile' && (
        <>
          <section className="sys-card">
            <h3>Super Admin Profile</h3>
            {!profile ? (
              <Loader label="Loading profile..." />
            ) : (
              <form className="sys-form-grid" onSubmit={handleSaveProfile}>
                <div className="sys-field">
                  <label>Full Name</label>
                  <input
                    value={profileForm.name}
                    onChange={(e) => setProfileForm((p) => ({ ...p, name: e.target.value }))}
                    required
                  />
                </div>
                <div className="sys-field">
                  <label>Email (read-only)</label>
                  <input value={profile.email} disabled />
                </div>
                <div className="sys-field">
                  <label>Phone</label>
                  <input
                    value={profileForm.phone}
                    onChange={(e) => setProfileForm((p) => ({ ...p, phone: e.target.value }))}
                  />
                </div>
                <div className="sys-field">
                  <label>Role</label>
                  <input value={profile.role} disabled />
                </div>
                <div style={{ gridColumn: '1 / -1' }}>
                  <button type="submit" className="sys-btn-primary" disabled={busy}>
                    Save Profile
                  </button>
                </div>
              </form>
            )}
          </section>

          <section className="sys-card">
            <h3>Change Password</h3>
            <form className="sys-form-grid" onSubmit={handleChangePassword}>
              <div className="sys-field">
                <label>Current Password *</label>
                <input
                  type="password"
                  value={pwdForm.currentPassword}
                  onChange={(e) => setPwdForm((p) => ({ ...p, currentPassword: e.target.value }))}
                  required
                />
              </div>
              <div className="sys-field">
                <label>New Password *</label>
                <input
                  type="password"
                  value={pwdForm.newPassword}
                  onChange={(e) => setPwdForm((p) => ({ ...p, newPassword: e.target.value }))}
                  required
                />
              </div>
              <div className="sys-field">
                <label>Confirm New Password *</label>
                <input
                  type="password"
                  value={pwdForm.confirmPassword}
                  onChange={(e) => setPwdForm((p) => ({ ...p, confirmPassword: e.target.value }))}
                  required
                />
              </div>
              <div style={{ display: 'flex', alignItems: 'flex-end' }}>
                <button type="submit" className="sys-btn-primary" disabled={busy}>
                  <KeyRound size={15} />
                  <span>Update Password</span>
                </button>
              </div>
            </form>
          </section>

          <section className="sys-card">
            <h3>Two-Factor Authentication (2FA)</h3>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
              <span>
                Status:{' '}
                <strong style={{ color: profile?.twoFactorEnabled ? 'var(--color-success)' : 'var(--text-muted)' }}>
                  {profile?.twoFactorEnabled ? 'Enabled' : 'Disabled'}
                </strong>
              </span>
              <button
                type="button"
                className={profile?.twoFactorEnabled ? 'sys-btn-secondary' : 'sys-btn-primary'}
                disabled={busy}
                onClick={handleToggle2FA}
              >
                {profile?.twoFactorEnabled ? 'Disable 2FA' : 'Enable 2FA'}
              </button>
            </div>
            {twoFactorKey && (
              <div className="sys-2fa-box">
                <strong>2FA Setup Secret Key (save securely):</strong> <code>{twoFactorKey}</code>
              </div>
            )}
          </section>

          <section className="sys-card">
            <div className="sys-hist-head">
              <div>
                <h3 style={{ margin: '0 0 2px' }}>My Login History</h3>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                  See exact device, OS, browser, IP address, and delete any or all entries.
                </span>
              </div>
              {(profile?.loginHistory || []).length > 0 && (
                <button
                  type="button"
                  className="sys-btn-danger"
                  disabled={busy}
                  onClick={async () => {
                    if (!window.confirm('Clear all your login history entries?')) return;
                    setBusy(true);
                    try {
                      const { data } = await api.delete('/superadmin/profile/login-history');
                      setProfile((prev) => (prev ? { ...prev, loginHistory: data.loginHistory || [] } : prev));
                      showToast(data.message || 'All login history cleared.');
                    } catch (err) {
                      showToast(err.response?.data?.message || 'Failed to clear login history.', 'error');
                    } finally {
                      setBusy(false);
                    }
                  }}
                >
                  <Trash2 size={14} /> Clear All History
                </button>
              )}
            </div>

            {!(profile?.loginHistory || []).length ? (
              <div className="sys-empty-box">No login history recorded.</div>
            ) : (
              <div className="sys-table-wrap">
                <table className="sys-table">
                  <thead>
                    <tr>
                      <th>Time</th>
                      <th>Device &amp; Browser</th>
                      <th>Status</th>
                      <th>IP Address</th>
                      <th>Details / Reason</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(profile?.loginHistory || []).map((ev, i) => {
                      const dev = getClientDeviceInfo(ev);
                      const DeviceIcon =
                        dev.deviceType === 'mobile'
                          ? Smartphone
                          : dev.deviceType === 'tablet'
                          ? Tablet
                          : Monitor;
                      return (
                        <tr key={`${ev.loggedAt}-${i}`}>
                          <td style={{ whiteSpace: 'nowrap' }}>{formatDateTime(ev.loggedAt)}</td>
                          <td>
                            <div className="sys-device-cell" title={ev.userAgent || ''}>
                              <span className={`sys-device-ico ${dev.deviceType}`}>
                                <DeviceIcon size={15} />
                              </span>
                              <div>
                                <strong>{dev.os} • {dev.browser}</strong>
                                <small>
                                  {dev.deviceType === 'mobile'
                                    ? 'Mobile Phone'
                                    : dev.deviceType === 'tablet'
                                    ? 'Tablet'
                                    : 'Desktop / Laptop'}
                                </small>
                              </div>
                            </div>
                          </td>
                          <td>
                            <span className={`sys-badge ${ev.status}`}>{ev.status}</span>
                          </td>
                          <td><code>{ev.ip || '—'}</code></td>
                          <td style={{ maxWidth: 260, fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                            {ev.reason || (ev.status === 'success' ? 'Signed in successfully' : '—')}
                          </td>
                          <td>
                            <button
                              type="button"
                              className="sys-row-del-btn"
                              disabled={busy}
                              title="Delete this login entry"
                              onClick={async () => {
                                setBusy(true);
                                try {
                                  const qs = ev.loggedAt
                                    ? `?loggedAt=${encodeURIComponent(new Date(ev.loggedAt).toISOString())}`
                                    : '';
                                  const { data } = await api.delete(`/superadmin/profile/login-history/${i}${qs}`);
                                  setProfile((prev) =>
                                    prev ? { ...prev, loginHistory: data.loginHistory || [] } : prev
                                  );
                                  showToast(data.message || 'Entry deleted.');
                                } catch (err) {
                                  showToast(err.response?.data?.message || 'Delete failed.', 'error');
                                } finally {
                                  setBusy(false);
                                }
                              }}
                            >
                              <Trash2 size={14} /> Delete
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
};

export default Settings;
