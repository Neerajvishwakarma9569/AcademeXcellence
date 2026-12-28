import React, { useCallback, useEffect, useState } from 'react';
import {
  IndianRupee,
  Users,
  CheckCircle2,
  AlertCircle,
  FileDown,
  FileSpreadsheet,
  Search,
  Settings2,
  Pencil,
  History,
  Trash2,
  X,
  Plus,
  Phone,
  Mail,
  MapPin,
  School,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import Loader from '../../components/common/Loader';
import './CSS/Fees.css';

const formatInr = (val) =>
  `₹${Number(val || 0).toLocaleString('en-IN', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })}`;

const PAYMENT_MODES = [
  { value: 'cash', label: 'Cash' },
  { value: 'upi', label: 'UPI / QR' },
  { value: 'bank_transfer', label: 'Bank Transfer' },
  { value: 'cheque', label: 'Cheque' },
  { value: 'card', label: 'Card' },
  { value: 'online', label: 'Online' },
];

const MODE_LABELS = Object.fromEntries(PAYMENT_MODES.map((m) => [m.value, m.label]));

const Fees = () => {
  const { api } = useAuth();
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState(null);

  const [classList, setClassList] = useState([]);
  const [selectedClassId, setSelectedClassId] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  const [ledger, setLedger] = useState({
    selectedClass: null,
    classConfig: null,
    summary: {
      totalStudents: 0,
      paidStudents: 0,
      partialStudents: 0,
      dueStudents: 0,
      unpaidStudents: 0,
      totalClassFees: 0,
      totalCollected: 0,
      totalDue: 0,
      collectionRate: 0,
    },
    rows: [],
  });

  // Modals
  const [feeConfigModal, setFeeConfigModal] = useState(null);
  const [payModal, setPayModal] = useState(null);
  const [editModal, setEditModal] = useState(null);
  const [historyModal, setHistoryModal] = useState(null);

  const showToast = (text, type = 'success') => setToast({ text, type });

  const loadClasses = useCallback(async () => {
    const res = await api.get('/organizations/me/fees/classes');
    const list = res.data?.data || [];
    setClassList(list);
    return list;
  }, [api]);

  const loadLedger = useCallback(
    async (clsId, stFilter, sq) => {
      const params = new URLSearchParams();
      if (clsId) params.set('classId', clsId);
      if (stFilter) params.set('status', stFilter);
      if (sq && sq.trim()) params.set('search', sq.trim());
      const res = await api.get(`/organizations/me/fees?${params.toString()}`);
      setLedger(res.data?.data || ledger);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [api]
  );

  const refreshAll = useCallback(async () => {
    setLoading(true);
    try {
      await Promise.all([
        loadClasses(),
        loadLedger(selectedClassId, statusFilter, searchQuery),
      ]);
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to load fees data.', 'error');
    } finally {
      setLoading(false);
    }
  }, [loadClasses, loadLedger, selectedClassId, statusFilter, searchQuery]);

  useEffect(() => {
    refreshAll();
  }, [refreshAll]);

  const openFeeConfigModal = (clsId) => {
    const targetId = clsId || selectedClassId || classList[0]?._id || '';
    const matched = classList.find((c) => c._id === targetId);
    setFeeConfigModal({
      classId: targetId,
      feeTitle: matched?.feeTitle || 'Annual Tuition Fee',
      defaultFee: matched?.defaultFee ?? 0,
      academicYear: matched?.academicYear || `${new Date().getFullYear()}-${new Date().getFullYear() + 1}`,
      applyToAll: false,
    });
  };

  const handleSaveClassFee = async (e) => {
    e.preventDefault();
    if (!feeConfigModal?.classId) {
      showToast('Please select a class first.', 'error');
      return;
    }
    setBusy(true);
    try {
      const { data } = await api.put('/organizations/me/fees/class-structure', feeConfigModal);
      showToast(data.message);
      setFeeConfigModal(null);
      await refreshAll();
    } catch (err) {
      showToast(err.response?.data?.message || 'Could not update class fee.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const openPayModal = (row) => {
    setPayModal({
      studentId: row.studentId,
      studentName: row.studentName,
      rollNumber: row.rollNumber,
      className: row.className,
      netFee: row.netFee,
      paidAmount: row.paidAmount,
      dueAmount: row.dueAmount,
      amount: row.dueAmount > 0 ? String(row.dueAmount) : '',
      mode: 'cash',
      receiptNo: '',
      paidAt: new Date().toISOString().slice(0, 10),
      remarks: '',
    });
  };

  const handleRecordPayment = async (e, markFullPaid = false) => {
    if (e) e.preventDefault();
    if (!payModal) return;
    setBusy(true);
    try {
      const { data } = await api.post(
        `/organizations/me/fees/student/${payModal.studentId}/pay`,
        {
          amount: markFullPaid ? undefined : Number(payModal.amount),
          markFullPaid,
          mode: payModal.mode,
          receiptNo: payModal.receiptNo,
          paidAt: payModal.paidAt,
          remarks: payModal.remarks,
        }
      );
      showToast(data.message);
      setPayModal(null);
      await refreshAll();
    } catch (err) {
      showToast(err.response?.data?.message || 'Payment failed.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const openEditModal = (row) => {
    setEditModal({
      studentId: row.studentId,
      studentName: row.studentName,
      rollNumber: row.rollNumber,
      className: row.className,
      totalFee: String(row.totalFee ?? 0),
      discount: String(row.discount ?? 0),
      remarks: row.remarks || '',
      guardianName: row.guardianName || '',
      guardianPhone: row.guardianPhone || '',
      guardianEmail: row.guardianEmail || '',
      address: row.address || '',
    });
  };

  const handleSaveStudentDetails = async (e) => {
    e.preventDefault();
    if (!editModal) return;
    setBusy(true);
    try {
      const { data } = await api.put(
        `/organizations/me/fees/student/${editModal.studentId}`,
        {
          totalFee: Number(editModal.totalFee || 0),
          discount: Number(editModal.discount || 0),
          remarks: editModal.remarks,
          guardianName: editModal.guardianName,
          guardianPhone: editModal.guardianPhone,
          guardianEmail: editModal.guardianEmail,
          address: editModal.address,
        }
      );
      showToast(data.message);
      setEditModal(null);
      await refreshAll();
    } catch (err) {
      showToast(err.response?.data?.message || 'Update failed.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleDeletePayment = async (studentId, paymentId) => {
    if (!window.confirm('Delete this payment entry and recalculate student due balance?')) return;
    setBusy(true);
    try {
      await api.delete(`/organizations/me/fees/student/${studentId}/payments/${paymentId}`);
      showToast('Payment entry deleted.');
      await refreshAll();
      setHistoryModal((prev) =>
        prev
          ? { ...prev, payments: prev.payments.filter((p) => p._id !== paymentId) }
          : null
      );
    } catch (err) {
      showToast(err.response?.data?.message || 'Delete failed.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleExport = async (format) => {
    try {
      const params = new URLSearchParams({ format });
      if (selectedClassId) params.set('classId', selectedClassId);
      if (statusFilter) params.set('status', statusFilter);
      const res = await api.get(`/organizations/me/fees/export?${params.toString()}`, {
        responseType: 'blob',
      });
      const ext = format === 'excel' ? 'xlsx' : format;
      const clsObj = classList.find((c) => c._id === selectedClassId);
      const slug = clsObj
        ? `${clsObj.name}-${clsObj.section}`.toLowerCase().replace(/[^a-z0-9]+/g, '-')
        : 'all-classes';
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const a = document.createElement('a');
      a.href = url;
      a.download = `fees-${slug}-${new Date().toISOString().slice(0, 10)}.${ext}`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
      showToast(`Downloaded ${ext.toUpperCase()} class fees list.`);
    } catch (err) {
      showToast(err.response?.data?.message || 'Export failed.', 'error');
    }
  };

  const sum = ledger.summary;
  const activeClassLabel = ledger.selectedClass
    ? `${ledger.selectedClass.name}-${ledger.selectedClass.section}`
    : 'All Classes';

  return (
    <div className="fees-page">
      <div className="fees-header">
        <div>
          <h1>School Fees Management</h1>
          <p>
            Admin-only console to select a class, check paid/due students, view total collected
            fees, and download the complete student &amp; parent list.
          </p>
        </div>
        <div className="fees-header-actions">
          <button
            type="button"
            className="fees-btn-pri"
            disabled={!classList.length}
            onClick={() => openFeeConfigModal(selectedClassId)}
          >
            <Settings2 size={16} /> Set Class Fee
          </button>
          <button type="button" className="fees-btn-sec" onClick={() => handleExport('pdf')}>
            <FileDown size={15} /> PDF
          </button>
          <button type="button" className="fees-btn-sec" onClick={() => handleExport('excel')}>
            <FileSpreadsheet size={15} /> Excel
          </button>
          <button type="button" className="fees-btn-sec" onClick={() => handleExport('csv')}>
            <FileDown size={15} /> CSV
          </button>
        </div>
      </div>

      {toast && (
        <div className={`fees-toast ${toast.type === 'error' ? 'error' : ''}`} role="status">
          <span>{toast.text}</span>
          <button type="button" onClick={() => setToast(null)} aria-label="Dismiss message">
            ×
          </button>
        </div>
      )}

      {/* Class Selector Strip */}
      <div className="fees-card">
        <div className="fees-card-head">
          <h2>
            <School size={17} /> Select Class (LKG–12)
          </h2>
          <span className="fees-muted">
            Active view: <strong>{activeClassLabel}</strong>
          </span>
        </div>
        {classList.length === 0 ? (
          <div className="fees-empty">
            No classes created yet. Please create classes in <strong>Classes (LKG–12)</strong> first.
          </div>
        ) : (
          <div className="fees-class-grid">
            <button
              type="button"
              className={`fees-class-tile ${selectedClassId === '' ? 'active' : ''}`}
              onClick={() => setSelectedClassId('')}
            >
              <div className="fees-tile-top">
                <strong>All Classes</strong>
                <span>{classList.reduce((a, c) => a + c.studentCount, 0)} Students</span>
              </div>
              <div className="fees-tile-meta">
                <span>{classList.length} class(es)</span>
                <span className="fees-amt-ok">
                  {formatInr(classList.reduce((a, c) => a + c.totalCollected, 0))}
                </span>
              </div>
            </button>

            {classList.map((cls) => (
              <button
                key={cls._id}
                type="button"
                className={`fees-class-tile ${selectedClassId === cls._id ? 'active' : ''}`}
                onClick={() => setSelectedClassId(cls._id)}
              >
                <div className="fees-tile-top">
                  <strong>{cls.label}</strong>
                  <span>{cls.studentCount} Stu</span>
                </div>
                <div className="fees-tile-counts">
                  <span className="ok">Paid: {cls.paidCount}</span>
                  <span className="bad">Due: {cls.dueCount}</span>
                </div>
                <div className="fees-tile-bar">
                  <div
                    className="fees-tile-fill"
                    style={{ width: `${Math.min(100, Math.max(0, cls.collectionRate))}%` }}
                  />
                </div>
                <div className="fees-tile-meta">
                  <span>Fee: {formatInr(cls.defaultFee)}</span>
                  <strong>{cls.collectionRate}%</strong>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* KPI Summary Cards */}
      <div className="fees-kpi-grid">
        <div className="fees-kpi">
          <div className="fees-kpi-icon indigo">
            <Users size={20} />
          </div>
          <div>
            <span>Total Students</span>
            <strong>{sum.totalStudents}</strong>
            <small>{activeClassLabel}</small>
          </div>
        </div>
        <div className="fees-kpi paid">
          <div className="fees-kpi-icon green">
            <CheckCircle2 size={20} />
          </div>
          <div>
            <span>Fees Paid Students</span>
            <strong>{sum.paidStudents}</strong>
            <small>Fully submitted</small>
          </div>
        </div>
        <div className="fees-kpi due">
          <div className="fees-kpi-icon red">
            <AlertCircle size={20} />
          </div>
          <div>
            <span>Fees Due Students</span>
            <strong>{sum.dueStudents}</strong>
            <small>Partial: {sum.partialStudents} • Unpaid: {sum.unpaidStudents}</small>
          </div>
        </div>
        <div className="fees-kpi">
          <div className="fees-kpi-icon blue">
            <IndianRupee size={20} />
          </div>
          <div>
            <span>Total Class Fees</span>
            <strong>{formatInr(sum.totalClassFees)}</strong>
            <small>{ledger.classConfig?.feeTitle || 'Net payable fee'}</small>
          </div>
        </div>
        <div className="fees-kpi paid">
          <div className="fees-kpi-icon green">
            <IndianRupee size={20} />
          </div>
          <div>
            <span>Total Collected (Jama)</span>
            <strong>{formatInr(sum.totalCollected)}</strong>
            <small>{sum.collectionRate}% collected</small>
          </div>
        </div>
        <div className="fees-kpi due">
          <div className="fees-kpi-icon red">
            <IndianRupee size={20} />
          </div>
          <div>
            <span>Total Pending (Due)</span>
            <strong>{formatInr(sum.totalDue)}</strong>
            <div className="fees-mini-bar">
              <div
                className="fees-mini-fill"
                style={{ width: `${Math.min(100, Math.max(0, sum.collectionRate))}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Student & Parent Fees Table */}
      <div className="fees-card">
        <div className="fees-toolbar">
          <div className="fees-search-wrap">
            <Search size={16} className="fees-search-icon" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search student name, roll #, parent name or phone..."
            />
            {searchQuery && (
              <button
                type="button"
                className="fees-search-clear"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
              >
                <X size={14} />
              </button>
            )}
          </div>
          <div className="fees-status-pills">
            {['', 'PAID', 'PARTIAL', 'DUE'].map((st) => (
              <button
                key={st || 'ALL'}
                type="button"
                className={`fees-pill-btn ${statusFilter === st ? 'active' : ''}`}
                onClick={() => setStatusFilter(st)}
              >
                {st || 'All Students'}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <Loader label="Loading class fees..." />
        ) : ledger.rows.length === 0 ? (
          <div className="fees-empty">
            No students found for the selected class / filter.
          </div>
        ) : (
          <div className="fees-table-wrap">
            <table className="fees-table">
              <thead>
                <tr>
                  <th>Roll</th>
                  <th>Student</th>
                  <th>Class</th>
                  <th>Parent / Guardian Details</th>
                  <th>Total Fee</th>
                  <th>Paid (Jama)</th>
                  <th>Due (Baki)</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {ledger.rows.map((row) => (
                  <tr key={row.studentId}>
                    <td><strong>{row.rollNumber}</strong></td>
                    <td>
                      <div className="fees-stu-cell">
                        <strong>{row.studentName}</strong>
                        {row.lastPaymentDate && (
                          <small>
                            Last paid: {new Date(row.lastPaymentDate).toLocaleDateString('en-IN')}
                            {row.lastPaymentMode ? ` (${MODE_LABELS[row.lastPaymentMode] || row.lastPaymentMode})` : ''}
                          </small>
                        )}
                      </div>
                    </td>
                    <td>{row.className}</td>
                    <td>
                      <div className="fees-parent-cell">
                        <strong>{row.guardianName || '—'}</strong>
                        {row.guardianPhone && (
                          <span>
                            <Phone size={11} /> {row.guardianPhone}
                          </span>
                        )}
                        {row.guardianEmail && (
                          <span>
                            <Mail size={11} /> {row.guardianEmail}
                          </span>
                        )}
                        {row.address && (
                          <span>
                            <MapPin size={11} /> {row.address}
                          </span>
                        )}
                      </div>
                    </td>
                    <td>
                      <strong>{formatInr(row.netFee)}</strong>
                      {row.discount > 0 && (
                        <small className="fees-disc">Disc: {formatInr(row.discount)}</small>
                      )}
                    </td>
                    <td className="fees-amt-ok">{formatInr(row.paidAmount)}</td>
                    <td className={row.dueAmount > 0 ? 'fees-amt-bad' : 'fees-muted'}>
                      {formatInr(row.dueAmount)}
                    </td>
                    <td>
                      <span className={`fees-status ${row.status}`}>{row.status}</span>
                    </td>
                    <td>
                      <div className="fees-row-actions">
                        <button
                          type="button"
                          className="fees-btn-sm pri"
                          onClick={() => openPayModal(row)}
                          disabled={row.netFee > 0 && row.dueAmount <= 0}
                          title="Record Fee Payment"
                        >
                          <Plus size={13} /> Pay
                        </button>
                        <button
                          type="button"
                          className="fees-btn-sm"
                          onClick={() => openEditModal(row)}
                          title="Edit Fee & Parent Details"
                        >
                          <Pencil size={13} />
                        </button>
                        <button
                          type="button"
                          className="fees-btn-sm"
                          onClick={() =>
                            setHistoryModal({
                              studentId: row.studentId,
                              studentName: row.studentName,
                              rollNumber: row.rollNumber,
                              className: row.className,
                              payments: row.payments || [],
                            })
                          }
                          title="Payment History"
                        >
                          <History size={13} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal 1: Set Class Fee Structure */}
      {feeConfigModal && (
        <div className="fees-modal-bg" onClick={() => setFeeConfigModal(null)}>
          <form
            className="fees-modal"
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleSaveClassFee}
          >
            <div className="fees-modal-head">
              <div>
                <h2>Set Class Fee Structure</h2>
                <p>Define the fee per student for a class. Students auto-sync immediately.</p>
              </div>
              <button type="button" className="fees-close" onClick={() => setFeeConfigModal(null)}>
                <X size={18} />
              </button>
            </div>
            <div className="fees-form-grid">
              <div className="fees-field">
                <label>Select Class</label>
                <select
                  value={feeConfigModal.classId}
                  onChange={(e) => {
                    const m = classList.find((c) => c._id === e.target.value);
                    setFeeConfigModal((p) => ({
                      ...p,
                      classId: e.target.value,
                      defaultFee: m?.defaultFee ?? 0,
                      feeTitle: m?.feeTitle || p.feeTitle,
                      academicYear: m?.academicYear || p.academicYear,
                    }));
                  }}
                  required
                >
                  {classList.map((c) => (
                    <option key={c._id} value={c._id}>
                      {c.label} ({c.studentCount} students)
                    </option>
                  ))}
                </select>
              </div>
              <div className="fees-field">
                <label>Academic Year</label>
                <input
                  value={feeConfigModal.academicYear}
                  onChange={(e) => setFeeConfigModal((p) => ({ ...p, academicYear: e.target.value }))}
                  placeholder="2026-2027"
                />
              </div>
              <div className="fees-field">
                <label>Fee Title</label>
                <input
                  value={feeConfigModal.feeTitle}
                  onChange={(e) => setFeeConfigModal((p) => ({ ...p, feeTitle: e.target.value }))}
                  placeholder="Annual Tuition Fee"
                />
              </div>
              <div className="fees-field">
                <label>Fee Amount Per Student (₹)</label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={feeConfigModal.defaultFee}
                  onChange={(e) => setFeeConfigModal((p) => ({ ...p, defaultFee: e.target.value }))}
                  required
                />
              </div>
            </div>
            <label className="fees-check">
              <input
                type="checkbox"
                checked={feeConfigModal.applyToAll}
                onChange={(e) => setFeeConfigModal((p) => ({ ...p, applyToAll: e.target.checked }))}
              />
              <span>Override custom fee amounts for all students in this class</span>
            </label>
            <div className="fees-modal-foot">
              <button type="button" className="fees-btn-sec" onClick={() => setFeeConfigModal(null)}>
                Cancel
              </button>
              <button type="submit" className="fees-btn-pri" disabled={busy}>
                {busy ? 'Saving...' : 'Save Class Fee'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal 2: Record Fee Payment */}
      {payModal && (
        <div className="fees-modal-bg" onClick={() => setPayModal(null)}>
          <form
            className="fees-modal"
            onClick={(e) => e.stopPropagation()}
            onSubmit={(e) => handleRecordPayment(e, false)}
          >
            <div className="fees-modal-head">
              <div>
                <h2>Collect Fee — {payModal.studentName}</h2>
                <p>
                  Roll #{payModal.rollNumber} • {payModal.className}
                </p>
              </div>
              <button type="button" className="fees-close" onClick={() => setPayModal(null)}>
                <X size={18} />
              </button>
            </div>
            <div className="fees-pay-summary">
              <div><span>Total Fee</span><strong>{formatInr(payModal.netFee)}</strong></div>
              <div><span>Already Paid</span><strong className="fees-amt-ok">{formatInr(payModal.paidAmount)}</strong></div>
              <div><span>Pending Due</span><strong className="fees-amt-bad">{formatInr(payModal.dueAmount)}</strong></div>
            </div>
            <div className="fees-form-grid">
              <div className="fees-field">
                <label>Payment Amount (₹)</label>
                <input
                  type="number"
                  min="1"
                  step="0.01"
                  value={payModal.amount}
                  onChange={(e) => setPayModal((p) => ({ ...p, amount: e.target.value }))}
                  placeholder="Enter amount"
                  required
                />
              </div>
              <div className="fees-field">
                <label>Payment Mode</label>
                <select
                  value={payModal.mode}
                  onChange={(e) => setPayModal((p) => ({ ...p, mode: e.target.value }))}
                >
                  {PAYMENT_MODES.map((m) => (
                    <option key={m.value} value={m.value}>{m.label}</option>
                  ))}
                </select>
              </div>
              <div className="fees-field">
                <label>Payment Date</label>
                <input
                  type="date"
                  value={payModal.paidAt}
                  onChange={(e) => setPayModal((p) => ({ ...p, paidAt: e.target.value }))}
                />
              </div>
              <div className="fees-field">
                <label>Receipt / Ref No. (optional)</label>
                <input
                  value={payModal.receiptNo}
                  onChange={(e) => setPayModal((p) => ({ ...p, receiptNo: e.target.value }))}
                  placeholder="RCPT-1024"
                />
              </div>
              <div className="fees-field span-2">
                <label>Remarks (optional)</label>
                <input
                  value={payModal.remarks}
                  onChange={(e) => setPayModal((p) => ({ ...p, remarks: e.target.value }))}
                  placeholder="Term 1 / Monthly installment note..."
                />
              </div>
            </div>
            <div className="fees-modal-foot">
              {payModal.dueAmount > 0 && (
                <button
                  type="button"
                  className="fees-btn-sec"
                  disabled={busy}
                  onClick={() => handleRecordPayment(null, true)}
                >
                  Mark Full Paid ({formatInr(payModal.dueAmount)})
                </button>
              )}
              <button type="submit" className="fees-btn-pri" disabled={busy}>
                {busy ? 'Recording...' : 'Record Payment'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal 3: Edit Fee & Full Parent Details */}
      {editModal && (
        <div className="fees-modal-bg" onClick={() => setEditModal(null)}>
          <form
            className="fees-modal"
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleSaveStudentDetails}
          >
            <div className="fees-modal-head">
              <div>
                <h2>Edit Fee &amp; Parent Details — {editModal.studentName}</h2>
                <p>Roll #{editModal.rollNumber} • {editModal.className}</p>
              </div>
              <button type="button" className="fees-close" onClick={() => setEditModal(null)}>
                <X size={18} />
              </button>
            </div>
            <div className="fees-form-grid">
              <div className="fees-field">
                <label>Total Fee (₹)</label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={editModal.totalFee}
                  onChange={(e) => setEditModal((p) => ({ ...p, totalFee: e.target.value }))}
                />
              </div>
              <div className="fees-field">
                <label>Discount / Scholarship (₹)</label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={editModal.discount}
                  onChange={(e) => setEditModal((p) => ({ ...p, discount: e.target.value }))}
                />
              </div>
              <div className="fees-field">
                <label>Parent / Guardian Name</label>
                <input
                  value={editModal.guardianName}
                  onChange={(e) => setEditModal((p) => ({ ...p, guardianName: e.target.value }))}
                  placeholder="Father / Mother full name"
                />
              </div>
              <div className="fees-field">
                <label>Parent Phone Number</label>
                <input
                  value={editModal.guardianPhone}
                  onChange={(e) => setEditModal((p) => ({ ...p, guardianPhone: e.target.value }))}
                  placeholder="+91 9876543210"
                />
              </div>
              <div className="fees-field span-2">
                <label>Parent Email</label>
                <input
                  type="email"
                  value={editModal.guardianEmail}
                  onChange={(e) => setEditModal((p) => ({ ...p, guardianEmail: e.target.value }))}
                  placeholder="parent@example.com"
                />
              </div>
              <div className="fees-field span-2">
                <label>Full Residential Address</label>
                <textarea
                  rows={2}
                  value={editModal.address}
                  onChange={(e) => setEditModal((p) => ({ ...p, address: e.target.value }))}
                  placeholder="House no., street, city, PIN code"
                />
              </div>
              <div className="fees-field span-2">
                <label>Fee Remarks</label>
                <input
                  value={editModal.remarks}
                  onChange={(e) => setEditModal((p) => ({ ...p, remarks: e.target.value }))}
                  placeholder="Optional admin note"
                />
              </div>
            </div>
            <div className="fees-modal-foot">
              <button type="button" className="fees-btn-sec" onClick={() => setEditModal(null)}>
                Cancel
              </button>
              <button type="submit" className="fees-btn-pri" disabled={busy}>
                {busy ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal 4: Payment History */}
      {historyModal && (
        <div className="fees-modal-bg" onClick={() => setHistoryModal(null)}>
          <div className="fees-modal" onClick={(e) => e.stopPropagation()}>
            <div className="fees-modal-head">
              <div>
                <h2>Payment History — {historyModal.studentName}</h2>
                <p>Roll #{historyModal.rollNumber} • {historyModal.className}</p>
              </div>
              <button type="button" className="fees-close" onClick={() => setHistoryModal(null)}>
                <X size={18} />
              </button>
            </div>
            {!historyModal.payments?.length ? (
              <div className="fees-empty">No fee payments recorded yet for this student.</div>
            ) : (
              <div className="fees-table-wrap">
                <table className="fees-table">
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Amount</th>
                      <th>Mode</th>
                      <th>Receipt #</th>
                      <th>Remarks</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {historyModal.payments.map((p) => (
                      <tr key={p._id}>
                        <td>{new Date(p.paidAt || p.createdAt).toLocaleDateString('en-IN')}</td>
                        <td className="fees-amt-ok"><strong>{formatInr(p.amount)}</strong></td>
                        <td>{MODE_LABELS[p.mode] || p.mode}</td>
                        <td>{p.receiptNo || '—'}</td>
                        <td>{p.remarks || '—'}</td>
                        <td>
                          <button
                            type="button"
                            className="fees-btn-sm danger"
                            onClick={() => handleDeletePayment(historyModal.studentId, p._id)}
                            title="Delete payment entry"
                          >
                            <Trash2 size={13} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default Fees;
