import React, { useCallback, useEffect, useState } from 'react';
import {
  UserCog,
  Settings as SettingsIcon,
  History,
  UserPlus,
  KeyRound,
  GraduationCap,
  BookOpen,
  Trash2,
  Pencil,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import Model from '../../components/common/Model';
import Loader from '../../components/common/Loader';
import './CSS/Profile.css';

const SUGGESTED_SUBJECTS = [
  'Mathematics',
  'Physics',
  'Chemistry',
  'Biology',
  'English',
  'Hindi',
  'Computer Science',
  'History',
  'Geography',
  'Economics',
  'Accountancy',
];

const Profile = ({ initialTab = 'teachers' }) => {
  const { api, user, changePassword } = useAuth();
  const [tab, setTab] = useState(initialTab === 'users' ? 'teachers' : initialTab);
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState(null);
  const [busy, setBusy] = useState(false);

  // Teachers
  const [teachers, setTeachers] = useState([]);
  const [teacherModalOpen, setTeacherModalOpen] = useState(false);
  const [teacherForm, setTeacherForm] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    department: 'Academics',
    designation: 'Teacher',
    qualification: '',
    salary: '',
    assignedSubjects: '',
  });
  const [editTeacher, setEditTeacher] = useState(null);
  const [editTeacherForm, setEditTeacherForm] = useState({
    name: '',
    email: '',
    phone: '',
    department: 'Academics',
    designation: 'Teacher',
    qualification: '',
    salary: '',
    assignedSubjects: '',
    status: 'active',
    password: '',
  });
  const [assignTarget, setAssignTarget] = useState(null);
  const [assignForm, setAssignForm] = useState({
    assignedSubjects: '',
    department: 'Academics',
    qualification: '',
    className: '',
    section: 'A',
    classSubject: '',
    room: '',
  });

  // Employee users
  const [users, setUsers] = useState([]);
  const [availableEmployees, setAvailableEmployees] = useState([]);
  const [createOpen, setCreateOpen] = useState(false);
  const [createForm, setCreateForm] = useState({ employeeId: '', password: '' });
  const [resetUrl, setResetUrl] = useState('');

  // Logs & Password
  const [logs, setLogs] = useState([]);
  const [pwdForm, setPwdForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });

  useEffect(() => {
    setTab(initialTab === 'users' ? 'teachers' : initialTab);
  }, [initialTab]);

  const showToast = (text, type = 'success') => setToast({ text, type });

  const loadTeachers = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/organizations/me/teachers');
      if (data.success) setTeachers(data.data || []);
    } catch {
      showToast('Failed to load teachers.', 'error');
    } finally {
      setLoading(false);
    }
  }, [api]);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/organizations/me/users');
      if (data.success) {
        setUsers(data.data || []);
        setAvailableEmployees(data.availableEmployees || []);
      }
    } catch {
      showToast('Failed to load employee user accounts.', 'error');
    } finally {
      setLoading(false);
    }
  }, [api]);

  const loadLogs = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/organizations/me/activity-logs');
      if (data.success) setLogs(data.data || []);
    } catch {
      showToast('Failed to load activity logs.', 'error');
    } finally {
      setLoading(false);
    }
  }, [api]);

  useEffect(() => {
    if (tab === 'teachers') loadTeachers();
    else if (tab === 'users') loadUsers();
    else if (tab === 'logs') loadLogs();
  }, [tab, loadTeachers, loadUsers, loadLogs]);

  const toggleSubjectTag = (currentStr, subject) => {
    const list = String(currentStr || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const exists = list.some((s) => s.toLowerCase() === subject.toLowerCase());
    const next = exists ? list.filter((s) => s.toLowerCase() !== subject.toLowerCase()) : [...list, subject];
    return next.join(', ');
  };

  const hasSubjectTag = (currentStr, subject) =>
    String(currentStr || '')
      .split(',')
      .map((s) => s.trim().toLowerCase())
      .includes(subject.toLowerCase());

  const handleCreateTeacher = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const { data } = await api.post('/organizations/me/teachers', teacherForm);
      showToast(data.message || 'Teacher created successfully.');
      setTeacherModalOpen(false);
      setTeacherForm({
        name: '',
        email: '',
        phone: '',
        password: '',
        department: 'Academics',
        designation: 'Teacher',
        qualification: '',
        salary: '',
        assignedSubjects: '',
      });
      loadTeachers();
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to create teacher.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const openAssignSubjects = (teacher) => {
    setAssignTarget(teacher);
    setAssignForm({
      assignedSubjects: (teacher.assignedSubjects || []).join(', '),
      department: teacher.department || 'Academics',
      qualification: teacher.qualification || '',
      className: '',
      section: 'A',
      classSubject: teacher.assignedSubjects?.[0] || '',
      room: '',
    });
  };

  const handleSaveSubjects = async (e) => {
    e.preventDefault();
    if (!assignTarget) return;
    setBusy(true);
    try {
      const { data } = await api.put(
        `/organizations/me/teachers/${assignTarget._id}/subjects`,
        assignForm
      );
      showToast(data.message || 'Subjects assigned.');
      setAssignTarget(null);
      loadTeachers();
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to assign subjects.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const toggleTeacherStatus = async (t) => {
    const next = t.status === 'active' ? 'inactive' : 'active';
    try {
      await api.patch(`/organizations/me/teachers/${t._id}/status`, { status: next });
      showToast(`${t.name} marked ${next}.`);
      loadTeachers();
    } catch {
      showToast('Status update failed.', 'error');
    }
  };

  const handleTeacherResetLink = async (t) => {
    try {
      const { data } = await api.post(`/organizations/me/teachers/${t._id}/reset-link`);
      if (data.success) setResetUrl(data.resetUrl);
    } catch {
      showToast('Failed to generate reset link.', 'error');
    }
  };

  const openEditTeacher = (t) => {
    setEditTeacher(t);
    setEditTeacherForm({
      name: t.name || '',
      email: t.email || '',
      phone: t.phone || '',
      department: t.department || 'Academics',
      designation: t.designation || 'Teacher',
      qualification: t.qualification || '',
      salary: String(t.salary ?? 0),
      assignedSubjects: (t.assignedSubjects || []).join(', '),
      status: t.status || 'active',
      password: '',
    });
  };

  const handleUpdateTeacher = async (e) => {
    e.preventDefault();
    if (!editTeacher) return;
    setBusy(true);
    try {
      const payload = {
        ...editTeacherForm,
        salary: editTeacherForm.salary === '' ? 0 : Number(editTeacherForm.salary),
      };
      if (!payload.password) delete payload.password;
      const { data } = await api.put(`/organizations/me/teachers/${editTeacher._id}`, payload);
      showToast(data.message || 'Teacher information updated.');
      setEditTeacher(null);
      loadTeachers();
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to update teacher.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteTeacher = async (t) => {
    if (!window.confirm(`Permanently delete teacher "${t.name}" (${t.email}) and ALL their data (profile, timetable slots, leaves, messages & class assignments)?`)) {
      return;
    }
    try {
      const { data } = await api.delete(`/organizations/me/teachers/${t._id}`);
      showToast(data.message || 'Teacher deleted.');
      loadTeachers();
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to delete teacher.', 'error');
    }
  };

  const handleCreateUser = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const { data } = await api.post('/organizations/me/users', createForm);
      showToast(data.message);
      setCreateOpen(false);
      setCreateForm({ employeeId: '', password: '' });
      loadUsers();
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to create login.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const toggleStatus = async (u) => {
    const next = u.status === 'active' ? 'inactive' : 'active';
    try {
      await api.patch(`/organizations/me/users/${u._id}/status`, { status: next });
      showToast(`${u.email} marked ${next}.`);
      loadUsers();
    } catch {
      showToast('Failed to update status.', 'error');
    }
  };

  const handleResetLink = async (u) => {
    try {
      const { data } = await api.post(`/organizations/me/users/${u._id}/reset-link`);
      if (data.success) setResetUrl(data.resetUrl);
    } catch {
      showToast('Failed to generate reset link.', 'error');
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (pwdForm.newPassword !== pwdForm.confirmPassword) {
      showToast('Passwords do not match.', 'error');
      return;
    }
    setBusy(true);
    try {
      const data = await changePassword({
        currentPassword: pwdForm.currentPassword,
        newPassword: pwdForm.newPassword,
      });
      showToast(data.message || 'Password updated.');
      setPwdForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err) {
      showToast(err.response?.data?.message || 'Password change failed.', 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="prof-page">
      <header>
        <h1>
          {tab === 'teachers'
            ? 'Teachers & Subject Assignment'
            : 'School Admin Settings & Security'}
        </h1>
        <p>Create teachers, assign which subject &amp; class each teacher teaches, and manage logins.</p>
      </header>

      <div className="prof-tabs">
        <button
          type="button"
          className={`prof-tab ${tab === 'teachers' ? 'active' : ''}`}
          onClick={() => setTab('teachers')}
        >
          <GraduationCap size={15} /> Teachers &amp; Subjects
        </button>
        <button
          type="button"
          className={`prof-tab ${tab === 'settings' ? 'active' : ''}`}
          onClick={() => setTab('settings')}
        >
          <SettingsIcon size={15} /> Profile &amp; Password
        </button>
      </div>

      {toast && (
        <div className={`prof-toast ${toast.type === 'error' ? 'error' : ''}`}>
          <span>{toast.text}</span>
          <button type="button" onClick={() => setToast(null)}>✕</button>
        </div>
      )}

      {/* TEACHERS & SUBJECT ASSIGNMENT */}
      {tab === 'teachers' && (
        <section className="prof-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
            <div>
              <h3 style={{ margin: '0 0 2px' }}>School Teachers ({teachers.length})</h3>
              <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                Total Monthly Teacher Salary:{' '}
                <strong>
                  ₹{teachers.reduce((sum, t) => sum + Number(t.salary || 0), 0).toLocaleString('en-IN')}
                </strong>
              </span>
            </div>
            <button type="button" className="prof-btn-pri" onClick={() => setTeacherModalOpen(true)}>
              <UserPlus size={15} /> Create Teacher
            </button>
          </div>

          {loading ? (
            <Loader label="Loading teachers..." />
          ) : teachers.length === 0 ? (
            <div style={{ padding: 28, textAlign: 'center', color: 'var(--text-muted)', border: '1px dashed var(--border-color)', borderRadius: 10 }}>
              No teachers created yet. Click <strong>Create Teacher</strong> to add one and assign subjects.
            </div>
          ) : (
            <div className="prof-table-wrap">
              <table className="prof-table">
                <thead>
                  <tr>
                    <th>Teacher</th>
                    <th>Teacher ID</th>
                    <th>Monthly Salary</th>
                    <th>Assigned Subjects</th>
                    <th>Classes</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {teachers.map((t) => (
                    <tr key={t._id}>
                      <td>
                        <strong>{t.name}</strong>
                        <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                          {t.email}{t.phone ? ` • ${t.phone}` : ''}
                        </div>
                        <div style={{ fontSize: '0.71rem', color: 'var(--text-muted)' }}>
                          {t.designation || 'Teacher'}{t.qualification ? ` • ${t.qualification}` : ''}
                        </div>
                      </td>
                      <td><strong>{t.teacherCode}</strong></td>
                      <td>
                        <strong style={{ color: Number(t.salary || 0) > 0 ? '#16a34a' : 'var(--text-muted)' }}>
                          ₹{Number(t.salary || 0).toLocaleString('en-IN')}
                        </strong>
                        <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>/ month</div>
                      </td>
                      <td>
                        {t.assignedSubjects?.length ? (
                          <div className="prof-chips">
                            {t.assignedSubjects.map((sub) => (
                              <span key={sub} className="prof-chip">{sub}</span>
                            ))}
                          </div>
                        ) : (
                          <span style={{ color: 'var(--text-muted)', fontSize: '0.78rem' }}>Not assigned</span>
                        )}
                      </td>
                      <td>
                        {t.assignedClasses?.length ? (
                          <div className="prof-chips">
                            {t.assignedClasses.map((c) => (
                              <span key={c._id} className="prof-chip class">
                                {c.name}-{c.section} ({c.subject})
                              </span>
                            ))}
                          </div>
                        ) : (
                          <span style={{ color: 'var(--text-muted)', fontSize: '0.78rem' }}>—</span>
                        )}
                      </td>
                      <td><span className={`prof-badge ${t.status}`}>{t.status}</span></td>
                      <td>
                        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                          <button
                            type="button"
                            className="prof-btn-sec"
                            style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}
                            onClick={() => openEditTeacher(t)}
                          >
                            <Pencil size={13} /> Edit
                          </button>
                          <button
                            type="button"
                            className="prof-btn-sec"
                            style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}
                            onClick={() => openAssignSubjects(t)}
                          >
                            <BookOpen size={13} /> Subjects
                          </button>
                          <button type="button" className="prof-btn-sec" onClick={() => handleTeacherResetLink(t)}>
                            Reset Link
                          </button>
                          <button type="button" className="prof-btn-sec" onClick={() => toggleTeacherStatus(t)}>
                            {t.status === 'active' ? 'Deactivate' : 'Activate'}
                          </button>
                          <button
                            type="button"
                            className="prof-btn-sec"
                            style={{ color: 'var(--color-danger)', display: 'inline-flex', alignItems: 'center', gap: 4 }}
                            onClick={() => handleDeleteTeacher(t)}
                          >
                            <Trash2 size={13} /> Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {/* SETTINGS */}
      {tab === 'settings' && (
        <>
          <section className="prof-card">
            <h3 style={{ margin: 0 }}>Admin Profile</h3>
            <div className="prof-grid">
              <div className="prof-field"><label>Name</label><input value={user?.name || ''} disabled /></div>
              <div className="prof-field"><label>Email</label><input value={user?.email || ''} disabled /></div>
              <div className="prof-field"><label>Role</label><input value={user?.role || ''} disabled /></div>
            </div>
          </section>

          <section className="prof-card">
            <h3 style={{ margin: 0 }}>Change Password</h3>
            <form className="prof-grid" onSubmit={handleChangePassword}>
              <div className="prof-field">
                <label>Current Password</label>
                <input type="password" value={pwdForm.currentPassword} onChange={(e) => setPwdForm((p) => ({ ...p, currentPassword: e.target.value }))} required />
              </div>
              <div className="prof-field">
                <label>New Password</label>
                <input type="password" value={pwdForm.newPassword} onChange={(e) => setPwdForm((p) => ({ ...p, newPassword: e.target.value }))} required />
              </div>
              <div className="prof-field">
                <label>Confirm New Password</label>
                <input type="password" value={pwdForm.confirmPassword} onChange={(e) => setPwdForm((p) => ({ ...p, confirmPassword: e.target.value }))} required />
              </div>
              <div style={{ display: 'flex', alignItems: 'flex-end' }}>
                <button type="submit" className="prof-btn-pri" disabled={busy}>
                  <KeyRound size={15} /> Update Password
                </button>
              </div>
            </form>
          </section>
        </>
      )}

      {/* LOGS */}
      {tab === 'logs' && (
        <section className="prof-card">
          <h3 style={{ margin: 0 }}>Organization Activity Logs</h3>
          {loading ? (
            <Loader label="Loading logs..." />
          ) : (
            <div className="prof-table-wrap">
              <table className="prof-table">
                <thead>
                  <tr><th>Time</th><th>Actor</th><th>Module</th><th>Action</th><th>Description</th><th>Status</th></tr>
                </thead>
                <tbody>
                  {logs.map((l) => (
                    <tr key={l._id}>
                      <td style={{ whiteSpace: 'nowrap' }}>{new Date(l.createdAt).toLocaleString('en-IN')}</td>
                      <td>{l.actorEmail || 'System'}</td>
                      <td style={{ textTransform: 'capitalize' }}>{l.module}</td>
                      <td><strong>{l.action}</strong></td>
                      <td>{l.description}</td>
                      <td><span className={`prof-badge ${l.status}`}>{l.status}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {/* CREATE TEACHER MODAL */}
      <Model
        isOpen={teacherModalOpen}
        onClose={() => setTeacherModalOpen(false)}
        title="Create Teacher Account"
        footer={
          <>
            <button type="button" className="prof-btn-sec" onClick={() => setTeacherModalOpen(false)}>Cancel</button>
            <button type="submit" form="create-teacher-form" className="prof-btn-pri" disabled={busy}>
              {busy ? 'Creating...' : 'Create Teacher'}
            </button>
          </>
        }
      >
        <form id="create-teacher-form" className="prof-grid" onSubmit={handleCreateTeacher}>
          <div className="prof-field">
            <label>Full Name *</label>
            <input value={teacherForm.name} onChange={(e) => setTeacherForm((p) => ({ ...p, name: e.target.value }))} placeholder="Dr. Rajesh Kumar" required />
          </div>
          <div className="prof-field">
            <label>Email *</label>
            <input type="email" value={teacherForm.email} onChange={(e) => setTeacherForm((p) => ({ ...p, email: e.target.value }))} placeholder="teacher@school.com" required />
          </div>
          <div className="prof-field">
            <label>Phone</label>
            <input value={teacherForm.phone} onChange={(e) => setTeacherForm((p) => ({ ...p, phone: e.target.value }))} placeholder="+91 98765 43210" />
          </div>
          <div className="prof-field">
            <label>Initial Password *</label>
            <input type="password" value={teacherForm.password} onChange={(e) => setTeacherForm((p) => ({ ...p, password: e.target.value }))} placeholder="Min 8 characters" required />
          </div>
          <div className="prof-field">
            <label>Department</label>
            <input value={teacherForm.department} onChange={(e) => setTeacherForm((p) => ({ ...p, department: e.target.value }))} />
          </div>
          <div className="prof-field">
            <label>Qualification</label>
            <input value={teacherForm.qualification} onChange={(e) => setTeacherForm((p) => ({ ...p, qualification: e.target.value }))} placeholder="M.Sc, B.Ed" />
          </div>
          <div className="prof-field">
            <label>Designation</label>
            <input value={teacherForm.designation} onChange={(e) => setTeacherForm((p) => ({ ...p, designation: e.target.value }))} placeholder="TGT / PGT / Senior Teacher" />
          </div>
          <div className="prof-field">
            <label>Monthly Salary (₹) *</label>
            <input
              type="number"
              min="0"
              step="0.01"
              value={teacherForm.salary}
              onChange={(e) => setTeacherForm((p) => ({ ...p, salary: e.target.value }))}
              placeholder="e.g. 25000"
              required
            />
          </div>
          <div className="prof-field" style={{ gridColumn: '1 / -1' }}>
            <label>Assigned Subjects (comma separated)</label>
            <input
              value={teacherForm.assignedSubjects}
              onChange={(e) => setTeacherForm((p) => ({ ...p, assignedSubjects: e.target.value }))}
              placeholder="Mathematics, Physics"
            />
            <div className="prof-quick-subjects">
              {SUGGESTED_SUBJECTS.map((sub) => (
                <button
                  key={sub}
                  type="button"
                  className={`prof-quick-sub ${hasSubjectTag(teacherForm.assignedSubjects, sub) ? 'selected' : ''}`}
                  onClick={() =>
                    setTeacherForm((p) => ({ ...p, assignedSubjects: toggleSubjectTag(p.assignedSubjects, sub) }))
                  }
                >
                  {sub}
                </button>
              ))}
            </div>
          </div>
        </form>
      </Model>

      {/* EDIT TEACHER INFORMATION & SALARY MODAL */}
      <Model
        isOpen={Boolean(editTeacher)}
        onClose={() => setEditTeacher(null)}
        title={`Edit Teacher — ${editTeacher?.name || ''}`}
        footer={
          <>
            <button type="button" className="prof-btn-sec" onClick={() => setEditTeacher(null)}>Cancel</button>
            <button type="submit" form="edit-teacher-form" className="prof-btn-pri" disabled={busy}>
              {busy ? 'Saving...' : 'Update Teacher'}
            </button>
          </>
        }
      >
        <form id="edit-teacher-form" className="prof-grid" onSubmit={handleUpdateTeacher}>
          <div className="prof-field">
            <label>Full Name *</label>
            <input value={editTeacherForm.name} onChange={(e) => setEditTeacherForm((p) => ({ ...p, name: e.target.value }))} required />
          </div>
          <div className="prof-field">
            <label>Email ID *</label>
            <input type="email" value={editTeacherForm.email} onChange={(e) => setEditTeacherForm((p) => ({ ...p, email: e.target.value }))} required />
          </div>
          <div className="prof-field">
            <label>Phone</label>
            <input value={editTeacherForm.phone} onChange={(e) => setEditTeacherForm((p) => ({ ...p, phone: e.target.value }))} />
          </div>
          <div className="prof-field">
            <label>Monthly Salary (₹) *</label>
            <input
              type="number"
              min="0"
              step="0.01"
              value={editTeacherForm.salary}
              onChange={(e) => setEditTeacherForm((p) => ({ ...p, salary: e.target.value }))}
              required
            />
          </div>
          <div className="prof-field">
            <label>Qualification</label>
            <input value={editTeacherForm.qualification} onChange={(e) => setEditTeacherForm((p) => ({ ...p, qualification: e.target.value }))} />
          </div>
          <div className="prof-field">
            <label>Designation</label>
            <input value={editTeacherForm.designation} onChange={(e) => setEditTeacherForm((p) => ({ ...p, designation: e.target.value }))} />
          </div>
          <div className="prof-field">
            <label>Department</label>
            <input value={editTeacherForm.department} onChange={(e) => setEditTeacherForm((p) => ({ ...p, department: e.target.value }))} />
          </div>
          <div className="prof-field">
            <label>Account Status</label>
            <select value={editTeacherForm.status} onChange={(e) => setEditTeacherForm((p) => ({ ...p, status: e.target.value }))}>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          </div>
          <div className="prof-field" style={{ gridColumn: '1 / -1' }}>
            <label>New Password (leave blank to keep current)</label>
            <input
              type="password"
              value={editTeacherForm.password}
              onChange={(e) => setEditTeacherForm((p) => ({ ...p, password: e.target.value }))}
              placeholder="Optional — min 8 characters"
            />
          </div>
          <div className="prof-field" style={{ gridColumn: '1 / -1' }}>
            <label>Assigned Subjects (comma separated)</label>
            <input
              value={editTeacherForm.assignedSubjects}
              onChange={(e) => setEditTeacherForm((p) => ({ ...p, assignedSubjects: e.target.value }))}
              placeholder="Mathematics, Physics"
            />
            <div className="prof-quick-subjects">
              {SUGGESTED_SUBJECTS.map((sub) => (
                <button
                  key={sub}
                  type="button"
                  className={`prof-quick-sub ${hasSubjectTag(editTeacherForm.assignedSubjects, sub) ? 'selected' : ''}`}
                  onClick={() =>
                    setEditTeacherForm((p) => ({ ...p, assignedSubjects: toggleSubjectTag(p.assignedSubjects, sub) }))
                  }
                >
                  {sub}
                </button>
              ))}
            </div>
          </div>
        </form>
      </Model>

      {/* ASSIGN SUBJECTS & CLASS MODAL */}
      <Model
        isOpen={Boolean(assignTarget)}
        onClose={() => setAssignTarget(null)}
        title={`Assign Subjects — ${assignTarget?.name || ''}`}
        footer={
          <>
            <button type="button" className="prof-btn-sec" onClick={() => setAssignTarget(null)}>Cancel</button>
            <button type="submit" form="assign-sub-form" className="prof-btn-pri" disabled={busy}>
              {busy ? 'Saving...' : 'Save Assignment'}
            </button>
          </>
        }
      >
        <form id="assign-sub-form" style={{ display: 'grid', gap: 14 }} onSubmit={handleSaveSubjects}>
          <div className="prof-field">
            <label>Subjects this teacher will teach (comma separated)</label>
            <input
              value={assignForm.assignedSubjects}
              onChange={(e) => setAssignForm((p) => ({ ...p, assignedSubjects: e.target.value }))}
              placeholder="Mathematics, Physics"
            />
            <div className="prof-quick-subjects">
              {SUGGESTED_SUBJECTS.map((sub) => (
                <button
                  key={sub}
                  type="button"
                  className={`prof-quick-sub ${hasSubjectTag(assignForm.assignedSubjects, sub) ? 'selected' : ''}`}
                  onClick={() =>
                    setAssignForm((p) => ({ ...p, assignedSubjects: toggleSubjectTag(p.assignedSubjects, sub) }))
                  }
                >
                  {sub}
                </button>
              ))}
            </div>
          </div>

          <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: 12 }}>
            <strong style={{ fontSize: '0.86rem', display: 'block', marginBottom: 10 }}>
              Optional: Also assign a Class for a subject
            </strong>
            <div className="prof-grid">
              <div className="prof-field">
                <label>Class Name</label>
                <input value={assignForm.className} onChange={(e) => setAssignForm((p) => ({ ...p, className: e.target.value }))} placeholder="e.g. Grade 10" />
              </div>
              <div className="prof-field">
                <label>Section</label>
                <input value={assignForm.section} onChange={(e) => setAssignForm((p) => ({ ...p, section: e.target.value }))} placeholder="A" />
              </div>
              <div className="prof-field">
                <label>Subject for Class</label>
                <input value={assignForm.classSubject} onChange={(e) => setAssignForm((p) => ({ ...p, classSubject: e.target.value }))} placeholder="Mathematics" />
              </div>
              <div className="prof-field">
                <label>Room No.</label>
                <input value={assignForm.room} onChange={(e) => setAssignForm((p) => ({ ...p, room: e.target.value }))} placeholder="101" />
              </div>
            </div>
          </div>
        </form>
      </Model>

      {/* RESET LINK MODAL */}
      <Model
        isOpen={Boolean(resetUrl)}
        onClose={() => setResetUrl('')}
        title="Password Reset Link"
        size="sm"
        footer={
          <button
            type="button"
            className="prof-btn-pri"
            onClick={() => {
              navigator.clipboard?.writeText(resetUrl);
              showToast('Copied!');
              setResetUrl('');
            }}
          >
            Copy &amp; Close
          </button>
        }
      >
        <div style={{ wordBreak: 'break-all', fontSize: '0.84rem' }}>{resetUrl}</div>
      </Model>
    </div>
  );
};

export default Profile;
