import React, { useCallback, useEffect, useState } from 'react';
import { Send, Clock3, Trash2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import Model from '../../components/common/Model';
import Loader from '../../components/common/Loader';
import './CSS/Notifications.css';

const Notifications = () => {
  const { api, user } = useAuth();
  const isSuperAdmin = user?.role === 'SUPER_ADMIN';
  const basePath = isSuperAdmin ? '/notifications' : '/notifications/org';
  const [notifications, setNotifications] = useState([]);
  const [organizations, setOrganizations] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [typeFilter, setTypeFilter] = useState('');
  const [scopeTab, setScopeTab] = useState('all'); // 'all' | 'from_superadmin' | 'to_teachers'
  const [toast, setToast] = useState(null);

  const [composeOpen, setComposeOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({
    title: '',
    message: '',
    type: 'announcement',
    audience: 'all',
    targetRole: 'ORG_ADMIN',
    organizationIds: [],
    recipientMode: 'all_teachers',
    recipientUserIds: [],
    sendEmail: false,
  });

  const showToast = (text, type = 'success') => setToast({ text, type });

  const fetchNotifications = useCallback(async () => {
    setLoading(true);
    try {
      const qs = typeFilter ? `?type=${typeFilter}` : '';
      const { data } = await api.get(`${basePath}${qs}`);
      if (data.success) {
        setNotifications(data.data || []);
        setOrganizations(data.meta?.organizations || []);
        setTeachers(data.meta?.teachers || []);
      }
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to load notifications.', 'error');
    } finally {
      setLoading(false);
    }
  }, [api, basePath, typeFilter]);

  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications]);

  const toggleOrg = (id) => {
    setForm((prev) => ({
      ...prev,
      organizationIds: prev.organizationIds.includes(id)
        ? prev.organizationIds.filter((x) => x !== id)
        : [...prev.organizationIds, id],
    }));
  };

  const toggleTeacher = (id) => {
    setForm((prev) => ({
      ...prev,
      recipientUserIds: prev.recipientUserIds.includes(id)
        ? prev.recipientUserIds.filter((x) => x !== id)
        : [...prev.recipientUserIds, id],
    }));
  };

  const handleSend = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const { data } = await api.post(basePath, form);
      showToast(data.message || 'Notification sent.');
      setComposeOpen(false);
      setForm({
        title: '',
        message: '',
        type: 'announcement',
        audience: 'all',
        targetRole: 'ORG_ADMIN',
        organizationIds: [],
        recipientMode: 'all_teachers',
        recipientUserIds: [],
        sendEmail: false,
      });
      fetchNotifications();
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to send notification.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleExpiryReminders = async () => {
    setBusy(true);
    try {
      const { data } = await api.post('/notifications/expiry-reminders');
      showToast(data.message || 'Expiry reminders processed.');
      fetchNotifications();
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to send expiry reminders.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.delete(`${basePath}/${id}`);
      showToast('Notification deleted.');
      fetchNotifications();
    } catch (err) {
      showToast(err.response?.data?.message || 'Delete failed.', 'error');
    }
  };

  return (
    <div className="notif-page">
      <header className="notif-header">
        <div>
          <h1>{isSuperAdmin ? 'Notifications (Super Admin → Admins)' : 'Notifications (Admin → Teachers)'}</h1>
          <p>
            {isSuperAdmin
              ? 'Send announcements and alerts to All School Admins or selected organizations.'
              : 'View alerts from Super Admin and send notifications to all or selected teachers.'}
          </p>
        </div>

        <div className="notif-header-actions">
          {isSuperAdmin && (
            <button
              type="button"
              className="notif-btn-secondary"
              disabled={busy}
              onClick={handleExpiryReminders}
            >
              <Clock3 size={15} />
              <span>Send Expiry Reminders</span>
            </button>
          )}
          <button
            type="button"
            className="notif-btn-primary"
            onClick={() => setComposeOpen(true)}
          >
            <Send size={15} />
            <span>{isSuperAdmin ? 'Notify Admins' : 'Notify Teachers'}</span>
          </button>
        </div>
      </header>

      {toast && (
        <div className={`notif-toast ${toast.type === 'error' ? 'error' : ''}`}>
          <span>{toast.text}</span>
          <button type="button" onClick={() => setToast(null)}>
            ✕
          </button>
        </div>
      )}

      <section className="notif-card">
        <div className="notif-toolbar" style={{ flexWrap: 'wrap', gap: 10 }}>
          {!isSuperAdmin && (
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {[
                { id: 'all', label: 'All' },
                { id: 'from_superadmin', label: 'From Super Admin' },
                { id: 'to_teachers', label: 'Sent to Teachers' },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  className={scopeTab === t.id ? 'notif-btn-primary' : 'notif-btn-secondary'}
                  style={{ padding: '6px 12px', fontSize: '0.78rem' }}
                  onClick={() => setScopeTab(t.id)}
                >
                  {t.label}
                </button>
              ))}
            </div>
          )}
          <select
            className="notif-select"
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
          >
            <option value="">All Types</option>
            <option value="announcement">Announcements</option>
            <option value="maintenance">Maintenance</option>
            <option value="expiry_reminder">Expiry Reminders</option>
            <option value="system_alert">System Alerts</option>
            <option value="email">Email Notices</option>
          </select>
        </div>

        {loading ? (
          <Loader label="Loading notifications..." />
        ) : (() => {
          const shown = !isSuperAdmin && scopeTab === 'from_superadmin'
            ? notifications.filter((n) => n.senderRole === 'SUPER_ADMIN' || n.audience === 'all')
            : !isSuperAdmin && scopeTab === 'to_teachers'
            ? notifications.filter((n) => n.targetRole === 'TEACHER')
            : notifications;
          if (shown.length === 0) {
            return <div className="notif-empty">No notifications found.</div>;
          }
          return (
            <div className="notif-list">
              {shown.map((n) => (
                <article key={n._id} className="notif-item">
                  <div>
                    <h4>{n.title}</h4>
                    <p>{n.message}</p>
                    <div className="notif-meta">
                      <span className={`notif-tag ${n.type}`}>{n.type.replaceAll('_', ' ')}</span>
                      <span>
                        <strong>
                          {n.senderRole === 'ORG_ADMIN'
                            ? `Admin → ${n.recipientUserIds?.length ? `${n.recipientUserIds.length} Teacher(s)` : 'All Teachers'}`
                            : n.targetRole === 'ALL'
                            ? 'Super Admin → All (Admins & Teachers)'
                            : `Super Admin → ${n.audience === 'selected' ? `${n.organizationIds?.length || 0} School Admin(s)` : 'All Admins'}`}
                        </strong>
                      </span>
                      {n.sendEmail && <span>• Email queued</span>}
                      <span>• {new Date(n.createdAt).toLocaleString('en-IN')}</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    className="notif-del-btn"
                    title="Delete notification"
                    onClick={() => handleDelete(n._id)}
                  >
                    <Trash2 size={15} />
                  </button>
                </article>
              ))}
            </div>
          );
        })()}
      </section>

      <Model
        isOpen={composeOpen}
        onClose={() => setComposeOpen(false)}
        title={isSuperAdmin ? 'Send Notification to School Admins' : 'Send Notification to Teachers'}
        footer={
          <>
            <button
              type="button"
              className="notif-btn-secondary"
              onClick={() => setComposeOpen(false)}
            >
              Cancel
            </button>
            <button type="submit" form="notif-form" className="notif-btn-primary" disabled={busy}>
              {busy ? 'Sending...' : 'Send Notification'}
            </button>
          </>
        }
      >
        <form id="notif-form" className="notif-form" onSubmit={handleSend}>
          <div className="notif-field">
            <label>Title *</label>
            <input
              value={form.title}
              onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
              placeholder="e.g. Important Notice"
              required
            />
          </div>
          <div className="notif-field">
            <label>Type</label>
            <select
              value={form.type}
              onChange={(e) => setForm((p) => ({ ...p, type: e.target.value }))}
            >
              <option value="announcement">Announcement</option>
              <option value="maintenance">Maintenance Notice</option>
              <option value="expiry_reminder">Expiry Reminder</option>
              <option value="system_alert">System-wide Alert</option>
              <option value="email">Email Notification</option>
            </select>
          </div>
          {isSuperAdmin && (
            <>
              <div className="notif-field">
                <label>Send To</label>
                <select
                  value={form.targetRole}
                  onChange={(e) => setForm((p) => ({ ...p, targetRole: e.target.value }))}
                >
                  <option value="ORG_ADMIN">School Admins Only</option>
                  <option value="ALL">All (Admins &amp; Teachers)</option>
                </select>
              </div>
              <div className="notif-field">
                <label>Audience</label>
                <select
                  value={form.audience}
                  onChange={(e) => setForm((p) => ({ ...p, audience: e.target.value }))}
                >
                  <option value="all">All Schools</option>
                  <option value="selected">Selected Schools</option>
                </select>
              </div>
            </>
          )}
          {isSuperAdmin && form.audience === 'selected' && (
            <div className="notif-field">
              <label>Select Schools</label>
              <div className="notif-org-checks">
                {organizations.map((org) => (
                  <label key={org._id} className="notif-check">
                    <input
                      type="checkbox"
                      checked={form.organizationIds.includes(org._id)}
                      onChange={() => toggleOrg(org._id)}
                    />
                    <span>{org.companyName}</span>
                  </label>
                ))}
              </div>
            </div>
          )}
          {!isSuperAdmin && (
            <>
              <div className="notif-field">
                <label>Send To Teachers</label>
                <select
                  value={form.recipientMode}
                  onChange={(e) => setForm((p) => ({ ...p, recipientMode: e.target.value }))}
                >
                  <option value="all_teachers">All Teachers in My School</option>
                  <option value="selected_teachers">Selected Teachers Only</option>
                </select>
              </div>
              {form.recipientMode === 'selected_teachers' && (
                <div className="notif-field">
                  <label>Select Teachers ({form.recipientUserIds.length} selected)</label>
                  <div className="notif-org-checks">
                    {teachers.length === 0 ? (
                      <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                        No teachers created yet.
                      </span>
                    ) : (
                      teachers.map((t) => (
                        <label key={t._id} className="notif-check">
                          <input
                            type="checkbox"
                            checked={form.recipientUserIds.includes(t._id)}
                            onChange={() => toggleTeacher(t._id)}
                          />
                          <span>{t.name} ({t.email})</span>
                        </label>
                      ))
                    )}
                  </div>
                </div>
              )}
            </>
          )}
          <div className="notif-field">
            <label>Message *</label>
            <textarea
              value={form.message}
              onChange={(e) => setForm((p) => ({ ...p, message: e.target.value }))}
              placeholder="Write notification message..."
              required
            />
          </div>
          <label className="notif-check">
            <input
              type="checkbox"
              checked={form.sendEmail}
              onChange={(e) => setForm((p) => ({ ...p, sendEmail: e.target.checked }))}
            />
            <span>Also queue email notification</span>
          </label>
        </form>
      </Model>
    </div>
  );
};

export default Notifications;
