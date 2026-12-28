import React, { useCallback, useEffect, useState } from 'react';
import {
  UserPlus,
  Users,
  School,
  IndianRupee,
  Search,
  Eye,
  Pencil,
  Trash2,
  X,
  Phone,
  Mail,
  MapPin,
  AlertCircle,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import Loader from '../../components/common/Loader';
import './CSS/Admissions.css';

const formatInr = (v) =>
  `₹${Number(v || 0).toLocaleString('en-IN', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })}`;

const EMPTY_FORM = {
  classId: '',
  rollNumber: '',
  admissionNumber: '',
  admissionDate: new Date().toISOString().slice(0, 10),
  name: '',
  gender: '',
  dateOfBirth: '',
  bloodGroup: '',
  phone: '',
  email: '',
  previousSchool: '',
  fatherName: '',
  motherName: '',
  guardianName: '',
  guardianPhone: '',
  guardianEmail: '',
  address: '',
  totalFee: '',
  discount: '0',
  paidNow: '0',
  paymentMode: 'cash',
  receiptNo: '',
  remarks: '',
};

const Admissions = () => {
  const { api } = useAuth();
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState(null);

  const [classes, setClasses] = useState([]);
  const [students, setStudents] = useState([]);
  const [summary, setSummary] = useState({
    totalStudents: 0,
    totalClasses: 0,
    totalFeesAssigned: 0,
    totalCollected: 0,
    totalDue: 0,
  });

  const [classFilter, setClassFilter] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState('');
  const [form, setForm] = useState(EMPTY_FORM);
  const [viewStudent, setViewStudent] = useState(null);

  const showToast = (text, type = 'success') => setToast({ text, type });

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (classFilter) params.set('classId', classFilter);
      if (searchQuery.trim()) params.set('search', searchQuery.trim());

      const [metaRes, listRes] = await Promise.all([
        api.get('/organizations/me/admissions/meta'),
        api.get(`/organizations/me/admissions?${params.toString()}`),
      ]);
      setClasses(metaRes.data?.data || []);
      setStudents(listRes.data?.data || []);
      if (listRes.data?.summary) setSummary(listRes.data.summary);
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to load admissions data.', 'error');
    } finally {
      setLoading(false);
    }
  }, [api, classFilter, searchQuery]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const openNewAdmission = () => {
    const firstCls = classFilter
      ? classes.find((c) => c._id === classFilter)
      : classes[0];
    setEditingId('');
    setForm({
      ...EMPTY_FORM,
      classId: firstCls?._id || '',
      totalFee: firstCls ? String(firstCls.defaultFee || 0) : '',
      admissionDate: new Date().toISOString().slice(0, 10),
    });
    setFormOpen(true);
  };

  const openEditAdmission = (stu) => {
    setEditingId(stu._id);
    setForm({
      classId: stu.classId || '',
      rollNumber: stu.rollNumber || '',
      admissionNumber: stu.admissionNumber || '',
      admissionDate: stu.admissionDate
        ? new Date(stu.admissionDate).toISOString().slice(0, 10)
        : new Date().toISOString().slice(0, 10),
      name: stu.name || '',
      gender: stu.gender || '',
      dateOfBirth: stu.dateOfBirth ? new Date(stu.dateOfBirth).toISOString().slice(0, 10) : '',
      bloodGroup: stu.bloodGroup || '',
      phone: stu.phone || '',
      email: stu.email || '',
      previousSchool: stu.previousSchool || '',
      fatherName: stu.fatherName || '',
      motherName: stu.motherName || '',
      guardianName: stu.guardianName || '',
      guardianPhone: stu.guardianPhone || '',
      guardianEmail: stu.guardianEmail || '',
      address: stu.address || '',
      totalFee: String(stu.totalFee ?? 0),
      discount: String(stu.discount ?? 0),
      paidNow: '0',
      paymentMode: 'cash',
      receiptNo: '',
      remarks: stu.remarks || '',
    });
    setFormOpen(true);
  };

  const handleClassChange = (nextClassId) => {
    const matched = classes.find((c) => c._id === nextClassId);
    setForm((prev) => ({
      ...prev,
      classId: nextClassId,
      totalFee: !editingId && matched ? String(matched.defaultFee || 0) : prev.totalFee,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      if (editingId) {
        const { data } = await api.put(`/organizations/me/admissions/${editingId}`, form);
        showToast(data.message);
      } else {
        const { data } = await api.post('/organizations/me/admissions', form);
        showToast(data.message);
      }
      setFormOpen(false);
      await loadAll();
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to save student admission.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteStudent = async (stu) => {
    const ok = window.confirm(
      `Student "${stu.name}" (Adm #${stu.admissionNumber || '—'}, Roll #${stu.rollNumber}) left the school?\n\nConfirm permanent delete? This will remove ALL details including Student profile, Parent details, Fees & Payment History, Attendance History, and Exam Results.`
    );
    if (!ok) return;
    setBusy(true);
    try {
      const { data } = await api.delete(`/organizations/me/admissions/${stu._id}`);
      showToast(data.message);
      if (viewStudent?._id === stu._id) setViewStudent(null);
      await loadAll();
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to delete student.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const netPreview = Math.max(0, (Number(form.totalFee) || 0) - (Number(form.discount) || 0));
  const duePreview = Math.max(0, netPreview - (editingId ? 0 : Number(form.paidNow) || 0));

  return (
    <div className="adm-page">
      <header className="adm-header">
        <div>
          <h1>Student Admissions</h1>
          <p>
            Admit students directly into any class (LKG–12), set class fees, capture complete
            parent &amp; address details, or permanently remove students who leave school.
          </p>
        </div>
        <button
          type="button"
          className="adm-btn-pri"
          disabled={!classes.length}
          onClick={openNewAdmission}
        >
          <UserPlus size={16} /> New Student Admission
        </button>
      </header>

      {toast && (
        <div className={`adm-toast ${toast.type === 'error' ? 'error' : ''}`} role="status">
          <span>{toast.text}</span>
          <button type="button" onClick={() => setToast(null)}>×</button>
        </div>
      )}

      {classes.length === 0 && !loading && (
        <div className="adm-alert">
          <AlertCircle size={17} />
          <span>
            No classes created yet. Please create classes in <strong>Classes (LKG–12)</strong> before
            admitting students.
          </span>
        </div>
      )}

      {/* KPI Strip */}
      <section className="adm-kpis">
        <div className="adm-kpi">
          <div className="adm-kpi-ico indigo"><Users size={19} /></div>
          <div>
            <span>Total Admitted</span>
            <strong>{summary.totalStudents}</strong>
          </div>
        </div>
        <div className="adm-kpi">
          <div className="adm-kpi-ico blue"><School size={19} /></div>
          <div>
            <span>Classes (LKG–12)</span>
            <strong>{summary.totalClasses}</strong>
          </div>
        </div>
        <div className="adm-kpi">
          <div className="adm-kpi-ico green"><IndianRupee size={19} /></div>
          <div>
            <span>Fees Collected</span>
            <strong>{formatInr(summary.totalCollected)}</strong>
          </div>
        </div>
        <div className="adm-kpi">
          <div className="adm-kpi-ico red"><IndianRupee size={19} /></div>
          <div>
            <span>Pending Fees Due</span>
            <strong>{formatInr(summary.totalDue)}</strong>
          </div>
        </div>
      </section>

      {/* Class Filter Pills & Search */}
      <section className="adm-card">
        {classes.length > 0 && (
          <div className="adm-class-pills">
            <button
              type="button"
              className={`adm-pill ${classFilter === '' ? 'active' : ''}`}
              onClick={() => setClassFilter('')}
            >
              All Classes
            </button>
            {classes.map((c) => (
              <button
                key={c._id}
                type="button"
                className={`adm-pill ${classFilter === c._id ? 'active' : ''}`}
                onClick={() => setClassFilter(c._id)}
              >
                {c.label} ({c.studentCount})
              </button>
            ))}
          </div>
        )}

        <div className="adm-search-wrap">
          <Search size={16} />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search student name, admission #, roll #, father/mother name, phone, or address..."
          />
          {searchQuery && (
            <button type="button" className="adm-search-clear" onClick={() => setSearchQuery('')}>
              <X size={14} />
            </button>
          )}
        </div>

        {loading ? (
          <Loader label="Loading admitted students..." />
        ) : students.length === 0 ? (
          <div className="adm-empty">
            No students admitted yet for this selection. Click{' '}
            <strong>New Student Admission</strong> to add one.
          </div>
        ) : (
          <div className="adm-table-wrap">
            <table className="adm-table">
              <thead>
                <tr>
                  <th>Adm # / Roll</th>
                  <th>Student</th>
                  <th>Class</th>
                  <th>Parents &amp; Full Address</th>
                  <th>Fees Summary</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {students.map((stu) => (
                  <tr key={stu._id}>
                    <td>
                      <strong>{stu.admissionNumber || '—'}</strong>
                      <div className="adm-sub">Roll #{stu.rollNumber}</div>
                      {stu.admissionDate && (
                        <div className="adm-sub">
                          {new Date(stu.admissionDate).toLocaleDateString('en-IN')}
                        </div>
                      )}
                    </td>
                    <td>
                      <strong>{stu.name}</strong>
                      <div className="adm-sub">
                        {stu.gender ? `${stu.gender} • ` : ''}
                        {stu.bloodGroup ? `Blood: ${stu.bloodGroup}` : ''}
                      </div>
                      {stu.phone && <div className="adm-sub">{stu.phone}</div>}
                    </td>
                    <td><strong>{stu.className}</strong></td>
                    <td>
                      <div className="adm-parent-info">
                        <strong>
                          {stu.fatherName || stu.guardianName || '—'}
                          {stu.motherName ? ` / ${stu.motherName}` : ''}
                        </strong>
                        {stu.guardianPhone && (
                          <span><Phone size={11} /> {stu.guardianPhone}</span>
                        )}
                        {stu.guardianEmail && (
                          <span><Mail size={11} /> {stu.guardianEmail}</span>
                        )}
                        {stu.address && (
                          <span><MapPin size={11} /> {stu.address}</span>
                        )}
                      </div>
                    </td>
                    <td>
                      <div className="adm-fee-cell">
                        <strong>Fee: {formatInr(stu.netFee)}</strong>
                        <span className="ok">Paid: {formatInr(stu.paidAmount)}</span>
                        <span className={stu.dueAmount > 0 ? 'bad' : ''}>
                          Due: {formatInr(stu.dueAmount)}
                        </span>
                      </div>
                    </td>
                    <td>
                      <span className={`adm-status ${stu.feeStatus}`}>{stu.feeStatus}</span>
                    </td>
                    <td>
                      <div className="adm-actions">
                        <button
                          type="button"
                          className="adm-icon-btn"
                          title="View Full Bio-Data"
                          onClick={() => setViewStudent(stu)}
                        >
                          <Eye size={14} />
                        </button>
                        <button
                          type="button"
                          className="adm-icon-btn"
                          title="Edit Admission Details"
                          onClick={() => openEditAdmission(stu)}
                        >
                          <Pencil size={14} />
                        </button>
                        <button
                          type="button"
                          className="adm-icon-btn danger"
                          disabled={busy}
                          title="Student Left School — Delete All Data"
                          onClick={() => handleDeleteStudent(stu)}
                        >
                          <Trash2 size={14} />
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

      {/* Modal: New / Edit Admission Form */}
      {formOpen && (
        <div className="adm-modal-bg" onClick={() => setFormOpen(false)}>
          <form className="adm-modal" onClick={(e) => e.stopPropagation()} onSubmit={handleSubmit}>
            <div className="adm-modal-head">
              <div>
                <h2>{editingId ? 'Edit Student Admission' : 'New Student Admission'}</h2>
                <p>Student will automatically appear in Class roster, Attendance, and Fees.</p>
              </div>
              <button type="button" className="adm-close" onClick={() => setFormOpen(false)}>
                <X size={18} />
              </button>
            </div>

            <div className="adm-section">
              <h3>1. Class &amp; Admission Fee Details</h3>
              <div className="adm-grid">
                <div className="adm-field">
                  <label>Select Class *</label>
                  <select
                    value={form.classId}
                    onChange={(e) => handleClassChange(e.target.value)}
                    required
                  >
                    <option value="">Choose class</option>
                    {classes.map((c) => (
                      <option key={c._id} value={c._id}>
                        {c.label} — Default Fee: {formatInr(c.defaultFee)}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="adm-field">
                  <label>Roll Number *</label>
                  <input
                    value={form.rollNumber}
                    onChange={(e) => setForm((p) => ({ ...p, rollNumber: e.target.value }))}
                    placeholder="e.g. 01"
                    required
                  />
                </div>
                <div className="adm-field">
                  <label>Admission Number (auto if blank)</label>
                  <input
                    value={form.admissionNumber}
                    onChange={(e) => setForm((p) => ({ ...p, admissionNumber: e.target.value }))}
                    placeholder="ADM-2026-101"
                  />
                </div>
                <div className="adm-field">
                  <label>Admission Date</label>
                  <input
                    type="date"
                    value={form.admissionDate}
                    onChange={(e) => setForm((p) => ({ ...p, admissionDate: e.target.value }))}
                  />
                </div>
                <div className="adm-field">
                  <label>Class / Student Fee (₹) *</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.totalFee}
                    onChange={(e) => setForm((p) => ({ ...p, totalFee: e.target.value }))}
                    placeholder="e.g. 12000"
                    required
                  />
                </div>
                <div className="adm-field">
                  <label>Discount / Scholarship (₹)</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.discount}
                    onChange={(e) => setForm((p) => ({ ...p, discount: e.target.value }))}
                  />
                </div>
                {!editingId && (
                  <>
                    <div className="adm-field">
                      <label>Fee Paid Now at Admission (₹)</label>
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={form.paidNow}
                        onChange={(e) => setForm((p) => ({ ...p, paidNow: e.target.value }))}
                      />
                    </div>
                    <div className="adm-field">
                      <label>Payment Mode</label>
                      <select
                        value={form.paymentMode}
                        onChange={(e) => setForm((p) => ({ ...p, paymentMode: e.target.value }))}
                      >
                        <option value="cash">Cash</option>
                        <option value="upi">UPI / QR</option>
                        <option value="bank_transfer">Bank Transfer</option>
                        <option value="cheque">Cheque</option>
                        <option value="card">Card</option>
                      </select>
                    </div>
                    <div className="adm-field span-2">
                      <label>Receipt No. (optional)</label>
                      <input
                        value={form.receiptNo}
                        onChange={(e) => setForm((p) => ({ ...p, receiptNo: e.target.value }))}
                        placeholder="RCPT-1001"
                      />
                    </div>
                  </>
                )}
              </div>
              <div className="adm-fee-preview">
                <span>Net Payable Fee: <strong>{formatInr(netPreview)}</strong></span>
                {!editingId && (
                  <span>Balance Due After Admission: <strong>{formatInr(duePreview)}</strong></span>
                )}
              </div>
            </div>

            <div className="adm-section">
              <h3>2. Student Full Bio-Data</h3>
              <div className="adm-grid">
                <div className="adm-field">
                  <label>Student Full Name *</label>
                  <input
                    value={form.name}
                    onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                    placeholder="Aarav Sharma"
                    required
                  />
                </div>
                <div className="adm-field">
                  <label>Gender</label>
                  <select
                    value={form.gender}
                    onChange={(e) => setForm((p) => ({ ...p, gender: e.target.value }))}
                  >
                    <option value="">Select gender</option>
                    <option value="male">Male</option>
                    <option value="female">Female</option>
                    <option value="other">Other</option>
                  </select>
                </div>
                <div className="adm-field">
                  <label>Date of Birth</label>
                  <input
                    type="date"
                    value={form.dateOfBirth}
                    onChange={(e) => setForm((p) => ({ ...p, dateOfBirth: e.target.value }))}
                  />
                </div>
                <div className="adm-field">
                  <label>Blood Group</label>
                  <input
                    value={form.bloodGroup}
                    onChange={(e) => setForm((p) => ({ ...p, bloodGroup: e.target.value }))}
                    placeholder="B+, O+, A+"
                  />
                </div>
                <div className="adm-field">
                  <label>Student Phone (optional)</label>
                  <input
                    value={form.phone}
                    onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
                  />
                </div>
                <div className="adm-field">
                  <label>Student Email (optional)</label>
                  <input
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
                  />
                </div>
                <div className="adm-field span-2">
                  <label>Previous School (if transfer)</label>
                  <input
                    value={form.previousSchool}
                    onChange={(e) => setForm((p) => ({ ...p, previousSchool: e.target.value }))}
                    placeholder="Previous school name"
                  />
                </div>
              </div>
            </div>

            <div className="adm-section">
              <h3>3. Parents Full Details &amp; Residential Address</h3>
              <div className="adm-grid">
                <div className="adm-field">
                  <label>Father&apos;s Name *</label>
                  <input
                    value={form.fatherName}
                    onChange={(e) => setForm((p) => ({ ...p, fatherName: e.target.value }))}
                    placeholder="Rajesh Sharma"
                    required
                  />
                </div>
                <div className="adm-field">
                  <label>Mother&apos;s Name</label>
                  <input
                    value={form.motherName}
                    onChange={(e) => setForm((p) => ({ ...p, motherName: e.target.value }))}
                    placeholder="Sunita Sharma"
                  />
                </div>
                <div className="adm-field">
                  <label>Guardian Name (if different)</label>
                  <input
                    value={form.guardianName}
                    onChange={(e) => setForm((p) => ({ ...p, guardianName: e.target.value }))}
                    placeholder="Optional"
                  />
                </div>
                <div className="adm-field">
                  <label>Parent Phone Number *</label>
                  <input
                    value={form.guardianPhone}
                    onChange={(e) => setForm((p) => ({ ...p, guardianPhone: e.target.value }))}
                    placeholder="+91 9876543210"
                    required
                  />
                </div>
                <div className="adm-field span-2">
                  <label>Parent Email Address</label>
                  <input
                    type="email"
                    value={form.guardianEmail}
                    onChange={(e) => setForm((p) => ({ ...p, guardianEmail: e.target.value }))}
                    placeholder="parent@example.com"
                  />
                </div>
                <div className="adm-field span-2">
                  <label>Full Residential Address *</label>
                  <textarea
                    rows={2}
                    value={form.address}
                    onChange={(e) => setForm((p) => ({ ...p, address: e.target.value }))}
                    placeholder="House no., street/mohalla, city, district, state, PIN code"
                    required
                  />
                </div>
                <div className="adm-field span-2">
                  <label>Remarks (optional)</label>
                  <input
                    value={form.remarks}
                    onChange={(e) => setForm((p) => ({ ...p, remarks: e.target.value }))}
                    placeholder="Admission notes..."
                  />
                </div>
              </div>
            </div>

            <div className="adm-modal-foot">
              <button type="button" className="adm-btn-sec" onClick={() => setFormOpen(false)}>
                Cancel
              </button>
              <button type="submit" className="adm-btn-pri" disabled={busy}>
                {busy ? 'Saving...' : editingId ? 'Save Changes' : 'Confirm Admission'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal: View Complete Student Bio-Data */}
      {viewStudent && (
        <div className="adm-modal-bg" onClick={() => setViewStudent(null)}>
          <div className="adm-modal" onClick={(e) => e.stopPropagation()}>
            <div className="adm-modal-head">
              <div>
                <h2>{viewStudent.name}</h2>
                <p>
                  Adm #{viewStudent.admissionNumber || '—'} • Roll #{viewStudent.rollNumber} •{' '}
                  {viewStudent.className}
                </p>
              </div>
              <button type="button" className="adm-close" onClick={() => setViewStudent(null)}>
                <X size={18} />
              </button>
            </div>

            <div className="adm-detail-grid">
              <div><span>Admission Date</span><strong>{viewStudent.admissionDate ? new Date(viewStudent.admissionDate).toLocaleDateString('en-IN') : '—'}</strong></div>
              <div><span>Gender / Blood</span><strong>{viewStudent.gender || '—'} / {viewStudent.bloodGroup || '—'}</strong></div>
              <div><span>Date of Birth</span><strong>{viewStudent.dateOfBirth ? new Date(viewStudent.dateOfBirth).toLocaleDateString('en-IN') : '—'}</strong></div>
              <div><span>Previous School</span><strong>{viewStudent.previousSchool || '—'}</strong></div>
              <div><span>Father&apos;s Name</span><strong>{viewStudent.fatherName || viewStudent.guardianName || '—'}</strong></div>
              <div><span>Mother&apos;s Name</span><strong>{viewStudent.motherName || '—'}</strong></div>
              <div><span>Parent Phone</span><strong>{viewStudent.guardianPhone || '—'}</strong></div>
              <div><span>Parent Email</span><strong>{viewStudent.guardianEmail || '—'}</strong></div>
              <div className="span-2"><span>Full Address</span><strong>{viewStudent.address || '—'}</strong></div>
              <div><span>Total Net Fee</span><strong>{formatInr(viewStudent.netFee)}</strong></div>
              <div><span>Paid / Due</span><strong>{formatInr(viewStudent.paidAmount)} / {formatInr(viewStudent.dueAmount)}</strong></div>
            </div>

            <div className="adm-modal-foot">
              <button
                type="button"
                className="adm-btn-danger"
                disabled={busy}
                onClick={() => handleDeleteStudent(viewStudent)}
              >
                <Trash2 size={14} /> Left School — Delete All Data
              </button>
              <button
                type="button"
                className="adm-btn-sec"
                onClick={() => {
                  const target = viewStudent;
                  setViewStudent(null);
                  openEditAdmission(target);
                }}
              >
                <Pencil size={14} /> Edit Details
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Admissions;
