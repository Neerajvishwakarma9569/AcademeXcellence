import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  UserCircle,
  Lock,
  Bell,
  Save,
  LogOut,
  Users,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import Loader from '../../components/common/Loader';
import './CSS/ParentProfileSettings.css';

const PREF_LABELS = [
  { key: 'absentAlerts', label: 'Absence Alerts', desc: 'Instant alert if child is marked absent' },
  { key: 'lateAlerts', label: 'Late Arrival Alerts', desc: 'Notify when child arrives late' },
  { key: 'homeworkAlerts', label: 'Homework Updates', desc: 'New assignments & submission deadlines' },
  { key: 'examAlerts', label: 'Exam & Result Alerts', desc: 'Exam schedule & published report cards' },
  { key: 'feeReminders', label: 'Fee Due Reminders', desc: 'Upcoming fee due dates & payment receipts' },
  { key: 'leaveUpdates', label: 'Leave Status Updates', desc: 'Approval or rejection of leave requests' },
  { key: 'announcements', label: 'School Announcements', desc: 'Holidays, circulars & school events' },
  { key: 'emailAlerts', label: 'Email Notifications', desc: 'Also send critical alerts to email' },
];

const ParentProfileSettings = ({ initialTab = 'profile' }) => {
  const { api, logout, refreshMe } = useAuth();
  const navigate = useNavigate();

  const [tab, setTab] = useState(initialTab);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState(null);
  const [linkedChildren, setLinkedChildren] = useState([]);

  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    relation: 'guardian',
    alternatePhone: '',
    occupation: '',
    address: '',
    city: '',
    state: '',
    pincode: '',
    emergencyContactName: '',
    emergencyContactPhone: '',
    notificationPreferences: {
      absentAlerts: true,
      lateAlerts: true,
      homeworkAlerts: true,
      examAlerts: true,
      feeReminders: true,
      leaveUpdates: true,
      announcements: true,
      emailAlerts: false,
    },
  });

  const [pwdForm, setPwdForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  const loadProfile = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/parent/profile');
      if (data?.success) {
        const u = data.user || {};
        const p = data.profile || {};
        setLinkedChildren(data.children || []);
        setForm({
          name: u.name || '',
          email: u.email || '',
          phone: u.phone || '',
          relation: p.relation || 'guardian',
          alternatePhone: p.alternatePhone || '',
          occupation: p.occupation || '',
          address: p.address || '',
          city: p.city || '',
          state: p.state || '',
          pincode: p.pincode || '',
          emergencyContactName: p.emergencyContactName || '',
          emergencyContactPhone: p.emergencyContactPhone || '',
          notificationPreferences: {
            absentAlerts: p.notificationPreferences?.absentAlerts ?? true,
            lateAlerts: p.notificationPreferences?.lateAlerts ?? true,
            homeworkAlerts: p.notificationPreferences?.homeworkAlerts ?? true,
            examAlerts: p.notificationPreferences?.examAlerts ?? true,
            feeReminders: p.notificationPreferences?.feeReminders ?? true,
            leaveUpdates: p.notificationPreferences?.leaveUpdates ?? true,
            announcements: p.notificationPreferences?.announcements ?? true,
            emailAlerts: p.notificationPreferences?.emailAlerts ?? false,
          },
        });
      }
    } catch (err) {
      setToast({ type: 'error', text: err.response?.data?.message || 'Could not load profile.' });
    } finally {
      setLoading(false);
    }
  }, [api]);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSaving(true);
    setToast(null);
    try {
      const { data } = await api.put('/parent/profile', form);
      setToast({ type: 'success', text: data?.message || 'Profile saved successfully.' });
      await refreshMe();
    } catch (err) {
      setToast({ type: 'error', text: err.response?.data?.message || 'Could not update profile.' });
    } finally {
      setSaving(false);
    }
  };

  const handleSavePreferences = async () => {
    setSaving(true);
    setToast(null);
    try {
      await api.put('/parent/profile', {
        notificationPreferences: form.notificationPreferences,
      });
      setToast({ type: 'success', text: 'Notification preferences saved.' });
    } catch (err) {
      setToast({ type: 'error', text: err.response?.data?.message || 'Failed to save preferences.' });
    } finally {
      setSaving(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (pwdForm.newPassword !== pwdForm.confirmPassword) {
      setToast({ type: 'error', text: 'New password and confirm password do not match.' });
      return;
    }
    setSaving(true);
    setToast(null);
    try {
      const { data } = await api.put('/parent/change-password', {
        currentPassword: pwdForm.currentPassword,
        newPassword: pwdForm.newPassword,
      });
      if (data?.token) {
        sessionStorage.setItem('attendflow_token', data.token);
      }
      setPwdForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      setToast({ type: 'success', text: data?.message || 'Password updated successfully.' });
    } catch (err) {
      setToast({
        type: 'error',
        text: err.response?.data?.errors?.[0]?.message || err.response?.data?.message || 'Failed to change password.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  if (loading) return <Loader label="Loading account details..." />;

  return (
    <div className="pps-page">
      <header className="pps-head">
        <div>
          <h1>{tab === 'profile' ? 'My Profile' : 'Account Settings'}</h1>
          <p>Manage your contact details, linked students, password, and alert preferences.</p>
        </div>
        <div className="pps-tabs">
          <button
            type="button"
            className={`pps-tab ${tab === 'profile' ? 'active' : ''}`}
            onClick={() => setTab('profile')}
          >
            <UserCircle size={15} /> Profile
          </button>
          <button
            type="button"
            className={`pps-tab ${tab === 'settings' ? 'active' : ''}`}
            onClick={() => setTab('settings')}
          >
            <Lock size={15} /> Security &amp; Alerts
          </button>
        </div>
      </header>

      {toast && (
        <div className={`pps-toast ${toast.type}`}>
          {toast.type === 'success' ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
          <span>{toast.text}</span>
          <button type="button" onClick={() => setToast(null)}>✕</button>
        </div>
      )}

      {tab === 'profile' ? (
        <div className="pps-grid">
          <form className="pps-card" onSubmit={handleSaveProfile}>
            <h2>Personal &amp; Contact Information</h2>
            <div className="pps-form-grid">
              <div className="pps-field">
                <label>Full Name *</label>
                <input value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} required />
              </div>
              <div className="pps-field">
                <label>Registered Email</label>
                <input value={form.email} disabled />
              </div>
              <div className="pps-field">
                <label>Mobile Number</label>
                <input value={form.phone} onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))} />
              </div>
              <div className="pps-field">
                <label>Alternate Phone</label>
                <input value={form.alternatePhone} onChange={(e) => setForm((p) => ({ ...p, alternatePhone: e.target.value }))} />
              </div>
              <div className="pps-field">
                <label>Relationship</label>
                <select value={form.relation} onChange={(e) => setForm((p) => ({ ...p, relation: e.target.value }))}>
                  <option value="father">Father</option>
                  <option value="mother">Mother</option>
                  <option value="guardian">Guardian</option>
                  <option value="other">Other</option>
                </select>
              </div>
              <div className="pps-field">
                <label>Occupation</label>
                <input value={form.occupation} onChange={(e) => setForm((p) => ({ ...p, occupation: e.target.value }))} />
              </div>
              <div className="pps-field full">
                <label>Address</label>
                <input value={form.address} onChange={(e) => setForm((p) => ({ ...p, address: e.target.value }))} />
              </div>
              <div className="pps-field">
                <label>City</label>
                <input value={form.city} onChange={(e) => setForm((p) => ({ ...p, city: e.target.value }))} />
              </div>
              <div className="pps-field">
                <label>State</label>
                <input value={form.state} onChange={(e) => setForm((p) => ({ ...p, state: e.target.value }))} />
              </div>
              <div className="pps-field">
                <label>PIN Code</label>
                <input value={form.pincode} onChange={(e) => setForm((p) => ({ ...p, pincode: e.target.value }))} />
              </div>
              <div className="pps-field">
                <label>Emergency Contact Name</label>
                <input
                  value={form.emergencyContactName}
                  onChange={(e) => setForm((p) => ({ ...p, emergencyContactName: e.target.value }))}
                />
              </div>
              <div className="pps-field">
                <label>Emergency Contact Phone</label>
                <input
                  value={form.emergencyContactPhone}
                  onChange={(e) => setForm((p) => ({ ...p, emergencyContactPhone: e.target.value }))}
                />
              </div>
            </div>
            <button type="submit" className="pps-btn-pri" disabled={saving}>
              <Save size={15} /> {saving ? 'Saving...' : 'Save Profile'}
            </button>
          </form>

          <aside className="pps-card">
            <h2><Users size={16} /> Linked Students ({linkedChildren.length})</h2>
            {linkedChildren.length === 0 ? (
              <p className="pps-muted">No students linked yet. Contact your school office.</p>
            ) : (
              <div className="pps-child-list">
                {linkedChildren.map((c) => (
                  <div key={c._id} className="pps-child-row">
                    <strong>{c.name}</strong>
                    <span>
                      {c.classId ? `${c.classId.name}-${c.classId.section}` : 'Class'} &bull; Roll #{c.rollNumber}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </aside>
        </div>
      ) : (
        <div className="pps-grid">
          <form className="pps-card" onSubmit={handleChangePassword}>
            <h2><Lock size={16} /> Change Password</h2>
            <div className="pps-stack">
              <div className="pps-field">
                <label>Current Password *</label>
                <input
                  type="password"
                  value={pwdForm.currentPassword}
                  onChange={(e) => setPwdForm((p) => ({ ...p, currentPassword: e.target.value }))}
                  required
                />
              </div>
              <div className="pps-field">
                <label>New Password *</label>
                <input
                  type="password"
                  value={pwdForm.newPassword}
                  onChange={(e) => setPwdForm((p) => ({ ...p, newPassword: e.target.value }))}
                  placeholder="Min 8 chars, upper, lower & number"
                  required
                />
              </div>
              <div className="pps-field">
                <label>Confirm New Password *</label>
                <input
                  type="password"
                  value={pwdForm.confirmPassword}
                  onChange={(e) => setPwdForm((p) => ({ ...p, confirmPassword: e.target.value }))}
                  required
                />
              </div>
            </div>
            <button type="submit" className="pps-btn-pri" disabled={saving}>
              <Lock size={15} /> {saving ? 'Updating...' : 'Update Password'}
            </button>
            <button type="button" className="pps-btn-danger" onClick={handleLogout}>
              <LogOut size={15} /> Logout from Parent Portal
            </button>
          </form>

          <section className="pps-card">
            <h2><Bell size={16} /> Notification Preferences</h2>
            <div className="pps-pref-list">
              {PREF_LABELS.map((item) => (
                <label key={item.key} className="pps-pref-row">
                  <div>
                    <strong>{item.label}</strong>
                    <span>{item.desc}</span>
                  </div>
                  <input
                    type="checkbox"
                    checked={Boolean(form.notificationPreferences[item.key])}
                    onChange={(e) =>
                      setForm((p) => ({
                        ...p,
                        notificationPreferences: {
                          ...p.notificationPreferences,
                          [item.key]: e.target.checked,
                        },
                      }))
                    }
                  />
                </label>
              ))}
            </div>
            <button type="button" className="pps-btn-pri" disabled={saving} onClick={handleSavePreferences}>
              <Save size={15} /> {saving ? 'Saving...' : 'Save Preferences'}
            </button>
          </section>
        </div>
      )}
    </div>
  );
};

export default ParentProfileSettings;
