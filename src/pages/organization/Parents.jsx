import React, { useCallback, useEffect, useState } from 'react';
import {
  Users,
  School,
  KeyRound,
  Plus,
  Trash2,
  Search,
  Copy,
  CheckCircle2,
  AlertCircle,
  X,
  RefreshCw,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import Loader from '../../components/common/Loader';
import './CSS/Parents.css';

const Parents = () => {
  const { api } = useAuth();

  const [classes, setClasses] = useState([]);
  const [selectedClassId, setSelectedClassId] = useState('');
  const [students, setStudents] = useState([]);
  const [classRoom, setClassRoom] = useState(null);
  const [search, setSearch] = useState('');

  const [loadingClasses, setLoadingClasses] = useState(true);
  const [loadingStudents, setLoadingStudents] = useState(false);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState(null);

  const [modalStudent, setModalStudent] = useState(null);
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    relationship: 'father',
    password: '',
    resetIfExists: true,
  });
  const [credentials, setCredentials] = useState(null);
  const [copied, setCopied] = useState(false);

  const loadClasses = useCallback(async () => {
    setLoadingClasses(true);
    try {
      const { data } = await api.get('/organizations/me/parents/classes');
      if (data?.success) {
        const list = data.data || [];
        setClasses(list);
        setSelectedClassId((prev) =>
          prev && list.some((c) => c._id === prev) ? prev : list[0]?._id || ''
        );
      }
    } catch (err) {
      setToast({ type: 'error', text: err.response?.data?.message || 'Failed to load classes.' });
    } finally {
      setLoadingClasses(false);
    }
  }, [api]);

  const loadStudents = useCallback(async (classId) => {
    if (!classId) {
      setStudents([]);
      setClassRoom(null);
      return;
    }
    setLoadingStudents(true);
    try {
      const { data } = await api.get(`/organizations/me/parents/classes/${classId}/students`);
      if (data?.success) {
        setStudents(data.data || []);
        setClassRoom(data.classRoom || null);
      }
    } catch (err) {
      setToast({ type: 'error', text: err.response?.data?.message || 'Failed to load class students.' });
    } finally {
      setLoadingStudents(false);
    }
  }, [api]);

  useEffect(() => {
    loadClasses();
  }, [loadClasses]);

  useEffect(() => {
    loadStudents(selectedClassId);
  }, [selectedClassId, loadStudents]);

  const openCreateModal = (stu) => {
    setCredentials(null);
    setCopied(false);
    setModalStudent(stu);
    const existing = stu.parentAccount;
    setForm({
      name: existing?.name || stu.guardianName || stu.fatherName || `${stu.name} Parent`,
      email: existing?.email || stu.guardianEmail || '',
      phone: existing?.phone || stu.guardianPhone || '',
      relationship: existing?.relationship || 'father',
      password: '',
      resetIfExists: Boolean(existing),
    });
  };

  const handleProvision = async (e) => {
    e.preventDefault();
    if (!modalStudent) return;
    setBusy(true);
    setToast(null);
    try {
      const { data } = await api.post('/organizations/me/parents', {
        ...form,
        studentIds: [modalStudent._id],
      });
      setToast({ type: 'success', text: data?.message || 'Parent login saved!' });
      if (data?.data?.credentials) {
        setCredentials({
          studentName: modalStudent.name,
          ...data.data.credentials,
        });
      } else {
        setModalStudent(null);
      }
      loadStudents(selectedClassId);
      loadClasses();
    } catch (err) {
      setToast({
        type: 'error',
        text:
          err.response?.data?.errors?.[0]?.message ||
          err.response?.data?.message ||
          'Could not create parent login.',
      });
    } finally {
      setBusy(false);
    }
  };

  const handleQuickReset = async (stu) => {
    if (!stu.parentAccount?._id) return;
    if (!window.confirm(`Generate a new password for ${stu.parentAccount.name} (${stu.parentAccount.email})?`)) return;
    setBusy(true);
    try {
      const { data } = await api.post(`/organizations/me/parents/${stu.parentAccount._id}/reset-password`, {});
      if (data?.data?.credentials) {
        setModalStudent(stu);
        setCredentials({
          studentName: stu.name,
          ...data.data.credentials,
        });
        setCopied(false);
      }
      setToast({ type: 'success', text: data?.message || 'Password reset successfully.' });
    } catch (err) {
      setToast({ type: 'error', text: err.response?.data?.message || 'Failed to reset password.' });
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteParent = async (stu) => {
    if (!stu.parentAccount?._id) return;
    if (!window.confirm(`Delete parent account "${stu.parentAccount.email}" and unlink from student(s)?`)) return;
    try {
      await api.delete(`/organizations/me/parents/${stu.parentAccount._id}`);
      setToast({ type: 'success', text: 'Parent account deleted.' });
      loadStudents(selectedClassId);
      loadClasses();
    } catch (err) {
      setToast({ type: 'error', text: err.response?.data?.message || 'Failed to delete parent account.' });
    }
  };

  const handleCopyCredentials = async () => {
    if (!credentials) return;
    const text = `Parent Portal Login Details\nStudent: ${credentials.studentName}\nEmail: ${credentials.email}\nMobile: ${credentials.phone || '-'}\nPassword: ${credentials.password}\nLogin Page: ${window.location.origin}/login (Select "Parent" tab)`;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  const filteredStudents = students.filter((s) => {
    if (!search.trim()) return true;
    const q = search.trim().toLowerCase();
    return (
      String(s.name || '').toLowerCase().includes(q) ||
      String(s.rollNumber || '').toLowerCase().includes(q) ||
      String(s.guardianName || '').toLowerCase().includes(q) ||
      String(s.parentAccount?.email || '').toLowerCase().includes(q) ||
      String(s.parentAccount?.phone || '').toLowerCase().includes(q)
    );
  });

  const totalLinked = classes.reduce((sum, c) => sum + (c.linkedParentsCount || 0), 0);
  const totalStudents = classes.reduce((sum, c) => sum + (c.studentCount || 0), 0);

  return (
    <div className="op-page">
      <header className="op-head">
        <div>
          <h1>Parent Accounts (Class-wise Login Manager)</h1>
          <p>Select any class (LKG–12) and create or reset Parent Email/Mobile ID &amp; Password for any student.</p>
        </div>
        <button type="button" className="op-btn-sec" onClick={() => { loadClasses(); loadStudents(selectedClassId); }}>
          <RefreshCw size={14} /> Refresh
        </button>
      </header>

      {toast && (
        <div className={`op-toast ${toast.type}`}>
          {toast.type === 'success' ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
          <span>{toast.text}</span>
          <button type="button" onClick={() => setToast(null)}>✕</button>
        </div>
      )}

      <div className="op-kpis">
        <div className="op-kpi"><span>Total Classes</span><strong>{classes.length}</strong></div>
        <div className="op-kpi"><span>Total Students</span><strong>{totalStudents}</strong></div>
        <div className="op-kpi success"><span>Parents Linked</span><strong>{totalLinked}</strong></div>
        <div className="op-kpi pending"><span>Pending Logins</span><strong>{Math.max(0, totalStudents - totalLinked)}</strong></div>
      </div>

      {loadingClasses ? (
        <Loader label="Loading school classes..." />
      ) : classes.length === 0 ? (
        <div className="op-empty">
          <School size={36} />
          <h3>No Classes Found</h3>
          <p>Please create classes (LKG–12) and add students first.</p>
        </div>
      ) : (
        <>
          <section className="op-class-strip" aria-label="Select class">
            {classes.map((cls) => (
              <button
                key={cls._id}
                type="button"
                className={`op-class-chip ${selectedClassId === cls._id ? 'active' : ''}`}
                onClick={() => setSelectedClassId(cls._id)}
              >
                <strong>{cls.name} — {cls.section}</strong>
                <span>{cls.linkedParentsCount}/{cls.studentCount} linked</span>
              </button>
            ))}
          </section>

          <section className="op-card">
            <div className="op-card-head">
              <div>
                <h2>
                  <Users size={17} />{' '}
                  {classRoom ? `${classRoom.name} — Section ${classRoom.section}` : 'Students'} ({filteredStudents.length})
                </h2>
                {classRoom?.classTeacherId?.name && (
                  <p>Class Teacher: {classRoom.classTeacherId.name}</p>
                )}
              </div>
              <div className="op-search">
                <Search size={14} />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search student, roll, parent email/phone..."
                />
              </div>
            </div>

            {loadingStudents ? (
              <Loader label="Loading students..." />
            ) : filteredStudents.length === 0 ? (
              <p className="op-muted">No students found in this class.</p>
            ) : (
              <div className="op-table-wrap">
                <table className="op-table">
                  <thead>
                    <tr>
                      <th>Roll</th>
                      <th>Student</th>
                      <th>Guardian Info</th>
                      <th>Parent Account</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredStudents.map((stu) => {
                      const pa = stu.parentAccount;
                      return (
                        <tr key={stu._id}>
                          <td><strong>#{stu.rollNumber}</strong></td>
                          <td>
                            <strong>{stu.name}</strong>
                            {stu.admissionNumber && <div className="op-sub">Adm: {stu.admissionNumber}</div>}
                          </td>
                          <td>
                            <div>{stu.guardianName || stu.fatherName || '—'}</div>
                            <div className="op-sub">{stu.guardianPhone || '—'}</div>
                          </td>
                          <td>
                            {pa ? (
                              <div>
                                <span className="op-badge active">Linked</span>
                                <div className="op-sub"><strong>{pa.email}</strong></div>
                                <div className="op-sub">{pa.phone || '—'}</div>
                              </div>
                            ) : (
                              <span className="op-badge none">No Login Yet</span>
                            )}
                          </td>
                          <td>
                            <div className="op-actions">
                              <button
                                type="button"
                                className="op-btn-pri sm"
                                onClick={() => openCreateModal(stu)}
                              >
                                <Plus size={13} /> {pa ? 'Update / Link' : 'Create Parent ID'}
                              </button>
                              {pa && (
                                <>
                                  <button
                                    type="button"
                                    className="op-btn-sec sm"
                                    disabled={busy}
                                    onClick={() => handleQuickReset(stu)}
                                  >
                                    <KeyRound size={13} /> Reset Password
                                  </button>
                                  <button
                                    type="button"
                                    className="op-btn-del sm"
                                    onClick={() => handleDeleteParent(stu)}
                                    title="Delete parent account"
                                  >
                                    <Trash2 size={13} />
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
            )}
          </section>
        </>
      )}

      {/* Create / Reset Credentials Modal */}
      {modalStudent && (
        <div className="op-modal-backdrop" onClick={() => setModalStudent(null)}>
          <div className="op-modal" onClick={(e) => e.stopPropagation()}>
            <div className="op-modal-head">
              <div>
                <h3>{credentials ? 'Parent Login Ready!' : `Parent Account — ${modalStudent.name}`}</h3>
                <p>
                  {classRoom ? `${classRoom.name}-${classRoom.section} • ` : ''}
                  Roll #{modalStudent.rollNumber}
                </p>
              </div>
              <button type="button" className="op-close" onClick={() => setModalStudent(null)} aria-label="Close">
                <X size={16} />
              </button>
            </div>

            {credentials ? (
              <div className="op-creds-card">
                <div className="op-creds-row"><span>Student</span><strong>{credentials.studentName}</strong></div>
                <div className="op-creds-row"><span>Email ID</span><strong>{credentials.email}</strong></div>
                <div className="op-creds-row"><span>Mobile Number</span><strong>{credentials.phone || '—'}</strong></div>
                <div className="op-creds-row"><span>Password</span><strong className="op-pwd">{credentials.password}</strong></div>
                <p className="op-creds-note">
                  Share these details with the parent. They can sign in at <strong>/login</strong> using the <strong>&ldquo;Parent&rdquo;</strong> tab with either Email or Mobile Number + Password.
                </p>
                <div className="op-modal-btns">
                  <button type="button" className="op-btn-pri" onClick={handleCopyCredentials}>
                    <Copy size={14} /> {copied ? 'Copied!' : 'Copy Login Details'}
                  </button>
                  <button type="button" className="op-btn-sec" onClick={() => setModalStudent(null)}>
                    Done
                  </button>
                </div>
              </div>
            ) : (
              <form className="op-form" onSubmit={handleProvision}>
                <div className="op-field">
                  <label>Parent Full Name *</label>
                  <input value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} required />
                </div>
                <div className="op-row2">
                  <div className="op-field">
                    <label>Parent Email ID *</label>
                    <input type="email" value={form.email} onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))} required />
                  </div>
                  <div className="op-field">
                    <label>Registered Mobile *</label>
                    <input value={form.phone} onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))} placeholder="10-digit mobile" required />
                  </div>
                </div>
                <div className="op-row2">
                  <div className="op-field">
                    <label>Relationship</label>
                    <select value={form.relationship} onChange={(e) => setForm((p) => ({ ...p, relationship: e.target.value }))}>
                      <option value="father">Father</option>
                      <option value="mother">Mother</option>
                      <option value="guardian">Guardian</option>
                      <option value="other">Other</option>
                    </select>
                  </div>
                  <div className="op-field">
                    <label>Password (leave blank to auto-generate)</label>
                    <input
                      type="text"
                      value={form.password}
                      onChange={(e) => setForm((p) => ({ ...p, password: e.target.value }))}
                      placeholder="e.g. Parent@123"
                    />
                  </div>
                </div>
                <label className="op-check">
                  <input
                    type="checkbox"
                    checked={form.resetIfExists}
                    onChange={(e) => setForm((p) => ({ ...p, resetIfExists: e.target.checked }))}
                  />
                  <span>If this parent email already exists, reset their password too.</span>
                </label>
                <div className="op-modal-btns">
                  <button type="submit" className="op-btn-pri" disabled={busy}>
                    <KeyRound size={14} /> {busy ? 'Saving...' : 'Save & Generate Credentials'}
                  </button>
                  <button type="button" className="op-btn-sec" onClick={() => setModalStudent(null)}>
                    Cancel
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default Parents;
