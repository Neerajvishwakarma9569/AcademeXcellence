import React, { useCallback, useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import CheckIn from '../../components/attendance/CheckIn';
import CheckOut from '../../components/attendance/CheckOut';
import AttendanceTable from '../../components/attendance/AttendanceTable';
import Model from '../../components/common/Model';
import Loader from '../../components/common/Loader';
import './CSS/Attendence.css';

const Attendance = () => {
  const { api, user } = useAuth();
  const isAdmin = user?.role === 'ORG_ADMIN';

  const [mode, setMode] = useState('daily');
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [month, setMonth] = useState(() => new Date().toISOString().slice(0, 7));
  const [statusFilter, setStatusFilter] = useState('');
  const [empFilter, setEmpFilter] = useState('');
  const [quickEmpId, setQuickEmpId] = useState('');

  const [records, setRecords] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [summary, setSummary] = useState({});
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);

  const [manualOpen, setManualOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({
    employeeId: '',
    date: new Date().toISOString().slice(0, 10),
    checkIn: '09:00',
    checkOut: '18:00',
    status: 'present',
    notes: '',
  });

  const showToast = (text, type = 'success') => setToast({ text, type });

  const fetchAttendance = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ mode });
      if (mode === 'daily') params.set('date', date);
      else params.set('month', month);
      if (statusFilter) params.set('status', statusFilter);
      if (empFilter) params.set('employeeId', empFilter);

      const { data } = await api.get(`/attendance?${params.toString()}`);
      if (data.success) {
        setRecords(data.data || []);
        setEmployees(data.employees || []);
        setSummary(data.summary || {});
        if (!quickEmpId && data.employees?.length) setQuickEmpId(data.employees[0]._id);
      }
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to load attendance.', 'error');
    } finally {
      setLoading(false);
    }
  }, [api, mode, date, month, statusFilter, empFilter, quickEmpId]);

  useEffect(() => {
    fetchAttendance();
  }, [fetchAttendance]);

  const openCorrection = (rec) => {
    const toHHMM = (iso) => (iso ? new Date(iso).toTimeString().slice(0, 5) : '');
    setForm({
      employeeId: rec.employeeId?._id || '',
      date: rec.date ? new Date(rec.date).toISOString().slice(0, 10) : date,
      checkIn: toHHMM(rec.checkIn),
      checkOut: toHHMM(rec.checkOut),
      status: rec.status || 'present',
      notes: rec.notes || '',
    });
    setManualOpen(true);
  };

  const handleManualSave = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const { data } = await api.put('/attendance/manual', form);
      showToast(data.message || 'Attendance saved.');
      setManualOpen(false);
      fetchAttendance();
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to save attendance.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleApprove = async (rec) => {
    try {
      await api.patch(`/attendance/${rec._id}/approve`, { isApproved: true });
      showToast('Attendance approved.');
      fetchAttendance();
    } catch (err) {
      showToast(err.response?.data?.message || 'Approval failed.', 'error');
    }
  };

  return (
    <div className="att-page">
      <header className="att-head">
        <div>
          <h1>Attendance Management</h1>
          <p>Daily &amp; monthly tracking, check-in/out, late &amp; early leave detection, and corrections.</p>
        </div>

        {isAdmin && (
          <button
            type="button"
            className="att-btn-pri"
            onClick={() => {
              setForm({
                employeeId: quickEmpId || '',
                date,
                checkIn: '09:00',
                checkOut: '18:00',
                status: 'present',
                notes: '',
              });
              setManualOpen(true);
            }}
          >
            <Plus size={16} />
            <span>Manual Entry / Correction</span>
          </button>
        )}
      </header>

      <section className="att-summary-grid">
        <div className="att-sum-card">
          <span>Present</span>
          <strong style={{ color: 'var(--color-success)' }}>{summary.present || 0}</strong>
        </div>
        <div className="att-sum-card">
          <span>Late Arrivals</span>
          <strong style={{ color: 'var(--color-warning)' }}>{summary.late || 0}</strong>
        </div>
        <div className="att-sum-card">
          <span>Half Day</span>
          <strong>{summary.half_day || 0}</strong>
        </div>
        <div className="att-sum-card">
          <span>Early Leaves</span>
          <strong style={{ color: 'var(--color-warning)' }}>{summary.earlyLeaves || 0}</strong>
        </div>
        <div className="att-sum-card">
          <span>Absent / Leave</span>
          <strong style={{ color: 'var(--color-danger)' }}>
            {(summary.absent || 0) + (summary.on_leave || 0)}
          </strong>
        </div>
      </section>

      {toast && (
        <div className={`att-toast ${toast.type === 'error' ? 'error' : ''}`}>
          <span>{toast.text}</span>
          <button type="button" onClick={() => setToast(null)}>✕</button>
        </div>
      )}

      {/* Quick Check-in / Check-out Bar */}
      {isAdmin && employees.length > 0 && (
        <section className="att-card">
          <div className="att-toolbar">
            <div className="att-filters">
              <strong style={{ fontSize: '0.88rem' }}>Quick Action:</strong>
              <select
                className="att-select"
                value={quickEmpId}
                onChange={(e) => setQuickEmpId(e.target.value)}
              >
                {employees.map((e) => (
                  <option key={e._id} value={e._id}>
                    {e.name} ({e.employeeCode})
                  </option>
                ))}
              </select>
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <CheckIn
                employeeId={quickEmpId}
                onSuccess={(msg) => {
                  showToast(msg);
                  fetchAttendance();
                }}
                onError={(msg) => showToast(msg, 'error')}
              />
              <CheckOut
                employeeId={quickEmpId}
                onSuccess={(msg) => {
                  showToast(msg);
                  fetchAttendance();
                }}
                onError={(msg) => showToast(msg, 'error')}
              />
            </div>
          </div>
        </section>
      )}

      {/* Filters & Table */}
      <section className="att-card">
        <div className="att-toolbar">
          <div className="att-filters">
            <select className="att-select" value={mode} onChange={(e) => setMode(e.target.value)}>
              <option value="daily">Daily View</option>
              <option value="monthly">Monthly View</option>
            </select>

            {mode === 'daily' ? (
              <input type="date" className="att-input" value={date} onChange={(e) => setDate(e.target.value)} />
            ) : (
              <input type="month" className="att-input" value={month} onChange={(e) => setMonth(e.target.value)} />
            )}

            <select className="att-select" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
              <option value="">All Statuses</option>
              <option value="present">Present</option>
              <option value="late">Late</option>
              <option value="half_day">Half Day</option>
              <option value="absent">Absent</option>
              <option value="on_leave">On Leave</option>
              <option value="holiday">Holiday</option>
              <option value="weekly_off">Weekly Off</option>
            </select>

            {isAdmin && (
              <select className="att-select" value={empFilter} onChange={(e) => setEmpFilter(e.target.value)}>
                <option value="">All Employees</option>
                {employees.map((e) => (
                  <option key={e._id} value={e._id}>{e.name}</option>
                ))}
              </select>
            )}
          </div>
        </div>

        {loading ? (
          <Loader label="Loading attendance records..." />
        ) : records.length === 0 ? (
          <div className="att-empty">No attendance records found for this selection.</div>
        ) : (
          <AttendanceTable
            records={records}
            isAdmin={isAdmin}
            onEdit={openCorrection}
            onApprove={handleApprove}
          />
        )}
      </section>

      {/* Manual Entry / Correction Modal */}
      <Model
        isOpen={manualOpen}
        onClose={() => setManualOpen(false)}
        title="Manual Attendance Entry / Correction"
        footer={
          <>
            <button type="button" className="att-btn-sec" onClick={() => setManualOpen(false)}>Cancel</button>
            <button type="submit" form="manual-att-form" className="att-btn-pri" disabled={busy}>
              {busy ? 'Saving...' : 'Save Record'}
            </button>
          </>
        }
      >
        <form id="manual-att-form" className="att-form-grid" onSubmit={handleManualSave}>
          <div className="att-field">
            <label>Teacher *</label>
            <select value={form.employeeId} onChange={(e) => setForm((p) => ({ ...p, employeeId: e.target.value }))} required>
              <option value="">Select teacher</option>
              {employees.map((e) => (
                <option key={e._id} value={e._id}>{e.name} ({e.employeeCode})</option>
              ))}
            </select>
          </div>
          <div className="att-field">
            <label>Date *</label>
            <input type="date" value={form.date} onChange={(e) => setForm((p) => ({ ...p, date: e.target.value }))} required />
          </div>
          <div className="att-field">
            <label>Check-in Time</label>
            <input type="time" value={form.checkIn} onChange={(e) => setForm((p) => ({ ...p, checkIn: e.target.value }))} />
          </div>
          <div className="att-field">
            <label>Check-out Time</label>
            <input type="time" value={form.checkOut} onChange={(e) => setForm((p) => ({ ...p, checkOut: e.target.value }))} />
          </div>
          <div className="att-field span-2">
            <label>Attendance Status</label>
            <select value={form.status} onChange={(e) => setForm((p) => ({ ...p, status: e.target.value }))}>
              <option value="present">Present</option>
              <option value="absent">Absent</option>
              <option value="late">Late</option>
              <option value="half_day">Half Day</option>
              <option value="on_leave">On Leave</option>
              <option value="holiday">Holiday</option>
              <option value="weekly_off">Weekly Off</option>
            </select>
          </div>
          <div className="att-field span-2">
            <label>Remarks</label>
            <textarea rows={2} value={form.notes} onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))} />
          </div>
        </form>
      </Model>
    </div>
  );
};

export default Attendance;
