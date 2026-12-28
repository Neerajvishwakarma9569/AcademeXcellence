import React, { useCallback, useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, UserPlus } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import Model from '../../components/common/Model';
import Loader from '../../components/common/Loader';
import './CSS/Shifts.css';

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

const Shifts = ({ initialTab = 'shifts' }) => {
  const { api } = useAuth();
  const [tab, setTab] = useState(initialTab);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);
  const [busy, setBusy] = useState(false);

  // Shifts
  const [shifts, setShifts] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [shiftModal, setShiftModal] = useState(false);
  const [editingShift, setEditingShift] = useState(null);
  const [shiftForm, setShiftForm] = useState({
    name: '',
    startTime: '09:00',
    endTime: '18:00',
    breakMinutes: 60,
    gracePeriodMinutes: 15,
    halfDayHours: 4,
    isDefault: false,
  });
  const [assignShift, setAssignShift] = useState(null);
  const [selectedEmpIds, setSelectedEmpIds] = useState([]);

  // Holidays & Weekly Off
  const [holidays, setHolidays] = useState([]);
  const [weeklyOffDays, setWeeklyOffDays] = useState(['Sunday']);
  const [holModal, setHolModal] = useState(false);
  const [holForm, setHolForm] = useState({ name: '', date: '', type: 'company', description: '' });

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  const showToast = (text, type = 'success') => setToast({ text, type });

  const loadShifts = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/shifts');
      if (data.success) {
        setShifts(data.data || []);
        setEmployees(data.employees || []);
      }
    } catch {
      showToast('Failed to load shifts.', 'error');
    } finally {
      setLoading(false);
    }
  }, [api]);

  const loadHolidays = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/shifts/holidays');
      if (data.success) {
        setHolidays(data.holidays || []);
        setWeeklyOffDays(data.weeklyOffDays || ['Sunday']);
      }
    } catch {
      showToast('Failed to load holidays.', 'error');
    } finally {
      setLoading(false);
    }
  }, [api]);

  useEffect(() => {
    if (tab === 'shifts') loadShifts();
    else loadHolidays();
  }, [tab, loadShifts, loadHolidays]);

  const saveShift = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      if (editingShift) {
        await api.put(`/shifts/${editingShift._id}`, shiftForm);
        showToast('Shift updated.');
      } else {
        await api.post('/shifts', shiftForm);
        showToast('Shift created.');
      }
      setShiftModal(false);
      loadShifts();
    } catch (err) {
      showToast(err.response?.data?.message || 'Save failed.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const deleteShift = async (s) => {
    if (!window.confirm(`Delete shift "${s.name}"?`)) return;
    try {
      await api.delete(`/shifts/${s._id}`);
      showToast('Shift deleted.');
      loadShifts();
    } catch {
      showToast('Delete failed.', 'error');
    }
  };

  const handleAssignSubmit = async () => {
    if (!assignShift) return;
    setBusy(true);
    try {
      const { data } = await api.post(`/shifts/${assignShift._id}/assign-employees`, {
        employeeIds: selectedEmpIds,
      });
      showToast(data.message);
      setAssignShift(null);
      loadShifts();
    } catch {
      showToast('Assignment failed.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const saveHoliday = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await api.post('/shifts/holidays', holForm);
      showToast('Holiday added.');
      setHolModal(false);
      setHolForm({ name: '', date: '', type: 'company', description: '' });
      loadHolidays();
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to add holiday.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const removeHoliday = async (id) => {
    try {
      await api.delete(`/shifts/holidays/${id}`);
      showToast('Holiday removed.');
      loadHolidays();
    } catch {
      showToast('Delete failed.', 'error');
    }
  };

  const toggleWeeklyOff = async (day) => {
    const next = weeklyOffDays.includes(day)
      ? weeklyOffDays.filter((d) => d !== day)
      : [...weeklyOffDays, day];
    setWeeklyOffDays(next);
    try {
      await api.put('/shifts/weekly-off', { days: next });
      showToast('Weekly off days updated.');
    } catch {
      showToast('Failed to update weekly offs.', 'error');
    }
  };

  return (
    <div className="sh-page">
      <header className="sh-head">
        <div>
          <h1>{tab === 'shifts' ? 'Shift Management' : 'Holiday Management'}</h1>
          <p>Configure working shifts, grace periods, national/company holidays, and weekly offs.</p>
        </div>
        {tab === 'shifts' ? (
          <button
            type="button"
            className="sh-btn-pri"
            onClick={() => {
              setEditingShift(null);
              setShiftForm({
                name: '',
                startTime: '09:00',
                endTime: '18:00',
                breakMinutes: 60,
                gracePeriodMinutes: 15,
                halfDayHours: 4,
                isDefault: false,
              });
              setShiftModal(true);
            }}
          >
            <Plus size={16} />
            <span>New Shift</span>
          </button>
        ) : (
          <button type="button" className="sh-btn-pri" onClick={() => setHolModal(true)}>
            <Plus size={16} />
            <span>Add Holiday</span>
          </button>
        )}
      </header>

      <div className="sh-tabs">
        <button type="button" className={`sh-tab ${tab === 'shifts' ? 'active' : ''}`} onClick={() => setTab('shifts')}>
          Shifts
        </button>
        <button type="button" className={`sh-tab ${tab === 'holidays' ? 'active' : ''}`} onClick={() => setTab('holidays')}>
          Holidays &amp; Weekly Off
        </button>
      </div>

      {toast && (
        <div className={`sh-toast ${toast.type === 'error' ? 'error' : ''}`}>
          <span>{toast.text}</span>
          <button type="button" onClick={() => setToast(null)}>✕</button>
        </div>
      )}

      {loading ? (
        <Loader label="Loading..." />
      ) : tab === 'shifts' ? (
        shifts.length === 0 ? (
          <div className="sh-empty">No shifts configured yet. Click <strong>New Shift</strong> to create one.</div>
        ) : (
          <section className="sh-grid">
            {shifts.map((s) => (
              <article key={s._id} className="sh-card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <h3 style={{ margin: 0 }}>{s.name}</h3>
                  {s.isDefault && <span className="sh-badge">Default</span>}
                </div>
                <div className="sh-time">{s.startTime} – {s.endTime}</div>
                <div className="sh-meta">
                  <span>Break: <strong>{s.breakMinutes} mins</strong></span>
                  <span>Grace Period: <strong>{s.gracePeriodMinutes} mins</strong></span>
                  <span>Half Day Threshold: <strong>{s.halfDayHours} hrs</strong></span>
                  <span>Assigned Employees: <strong>{s.assignedCount || 0}</strong></span>
                </div>
                <div className="sh-actions">
                  <button
                    type="button"
                    className="sh-act-btn"
                    onClick={() => {
                      setAssignShift(s);
                      setSelectedEmpIds(employees.filter((e) => e.shiftId === s._id).map((e) => e._id));
                    }}
                  >
                    <UserPlus size={13} /> Assign
                  </button>
                  <button
                    type="button"
                    className="sh-act-btn"
                    onClick={() => {
                      setEditingShift(s);
                      setShiftForm({
                        name: s.name,
                        startTime: s.startTime,
                        endTime: s.endTime,
                        breakMinutes: s.breakMinutes,
                        gracePeriodMinutes: s.gracePeriodMinutes,
                        halfDayHours: s.halfDayHours,
                        isDefault: Boolean(s.isDefault),
                      });
                      setShiftModal(true);
                    }}
                  >
                    <Pencil size={13} /> Edit
                  </button>
                  <button type="button" className="sh-act-btn danger" onClick={() => deleteShift(s)}>
                    <Trash2 size={13} />
                  </button>
                </div>
              </article>
            ))}
          </section>
        )
      ) : (
        <>
          <section className="sh-card">
            <h3 style={{ margin: 0 }}>Weekly Off Days</h3>
            <div className="sh-days">
              {WEEKDAYS.map((day) => (
                <button
                  key={day}
                  type="button"
                  className={`sh-day-chip ${weeklyOffDays.includes(day) ? 'selected' : ''}`}
                  onClick={() => toggleWeeklyOff(day)}
                >
                  {day}
                </button>
              ))}
            </div>
          </section>

          <section className="sh-card">
            <h3 style={{ margin: 0 }}>Company &amp; National Holidays</h3>
            {holidays.length === 0 ? (
              <div className="sh-empty">No holidays added yet.</div>
            ) : (
              <div className="sh-table-wrap">
                <table className="sh-table">
                  <thead>
                    <tr>
                      <th>Holiday</th>
                      <th>Date</th>
                      <th>Type</th>
                      <th>Description</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {holidays.map((h) => (
                      <tr key={h._id}>
                        <td><strong>{h.name}</strong></td>
                        <td>{new Date(h.date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}</td>
                        <td><span className={`sh-badge ${h.type}`}>{h.type}</span></td>
                        <td>{h.description || '—'}</td>
                        <td>
                          <button type="button" className="sh-act-btn danger" onClick={() => removeHoliday(h._id)}>
                            <Trash2 size={13} /> Remove
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}

      {/* Shift Modal */}
      <Model
        isOpen={shiftModal}
        onClose={() => setShiftModal(false)}
        title={editingShift ? `Edit ${editingShift.name}` : 'Create Shift'}
        size="sm"
        footer={
          <>
            <button type="button" className="sh-btn-sec" onClick={() => setShiftModal(false)}>Cancel</button>
            <button type="submit" form="shift-form" className="sh-btn-pri" disabled={busy}>
              {busy ? 'Saving...' : 'Save Shift'}
            </button>
          </>
        }
      >
        <form id="shift-form" className="sh-form-grid" onSubmit={saveShift}>
          <div className="sh-field span-2">
            <label>Shift Name *</label>
            <input value={shiftForm.name} onChange={(e) => setShiftForm((p) => ({ ...p, name: e.target.value }))} required />
          </div>
          <div className="sh-field">
            <label>Start Time *</label>
            <input type="time" value={shiftForm.startTime} onChange={(e) => setShiftForm((p) => ({ ...p, startTime: e.target.value }))} required />
          </div>
          <div className="sh-field">
            <label>End Time *</label>
            <input type="time" value={shiftForm.endTime} onChange={(e) => setShiftForm((p) => ({ ...p, endTime: e.target.value }))} required />
          </div>
          <div className="sh-field">
            <label>Break (mins)</label>
            <input type="number" min={0} value={shiftForm.breakMinutes} onChange={(e) => setShiftForm((p) => ({ ...p, breakMinutes: Number(e.target.value) }))} />
          </div>
          <div className="sh-field">
            <label>Grace Period (mins)</label>
            <input type="number" min={0} value={shiftForm.gracePeriodMinutes} onChange={(e) => setShiftForm((p) => ({ ...p, gracePeriodMinutes: Number(e.target.value) }))} />
          </div>
          <div className="sh-field span-2">
            <label>Half Day Threshold (hours)</label>
            <input type="number" min={1} max={12} value={shiftForm.halfDayHours} onChange={(e) => setShiftForm((p) => ({ ...p, halfDayHours: Number(e.target.value) }))} />
          </div>
          <label className="sh-field span-2" style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <input type="checkbox" checked={shiftForm.isDefault} onChange={(e) => setShiftForm((p) => ({ ...p, isDefault: e.target.checked }))} />
            <span>Set as default shift</span>
          </label>
        </form>
      </Model>

      {/* Assign Shift Modal */}
      <Model
        isOpen={Boolean(assignShift)}
        onClose={() => setAssignShift(null)}
        title={`Assign Teachers — ${assignShift?.name || ''}`}
        size="sm"
        footer={
          <>
            <button type="button" className="sh-btn-sec" onClick={() => setAssignShift(null)}>Cancel</button>
            <button type="button" className="sh-btn-pri" onClick={handleAssignSubmit} disabled={busy}>
              Assign ({selectedEmpIds.length})
            </button>
          </>
        }
      >
        <div style={{ display: 'grid', gap: 8, maxHeight: 260, overflowY: 'auto' }}>
          {employees.map((e) => (
            <label key={e._id} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.85rem' }}>
              <input
                type="checkbox"
                checked={selectedEmpIds.includes(e._id)}
                onChange={() =>
                  setSelectedEmpIds((prev) =>
                    prev.includes(e._id) ? prev.filter((x) => x !== e._id) : [...prev, e._id]
                  )
                }
              />
              <span>{e.name} ({e.employeeCode})</span>
            </label>
          ))}
        </div>
      </Model>

      {/* Holiday Modal */}
      <Model
        isOpen={holModal}
        onClose={() => setHolModal(false)}
        title="Add Holiday"
        size="sm"
        footer={
          <>
            <button type="button" className="sh-btn-sec" onClick={() => setHolModal(false)}>Cancel</button>
            <button type="submit" form="hol-form" className="sh-btn-pri" disabled={busy}>
              Save Holiday
            </button>
          </>
        }
      >
        <form id="hol-form" className="sh-form-grid" onSubmit={saveHoliday}>
          <div className="sh-field span-2">
            <label>Holiday Name *</label>
            <input value={holForm.name} onChange={(e) => setHolForm((p) => ({ ...p, name: e.target.value }))} required />
          </div>
          <div className="sh-field">
            <label>Date *</label>
            <input type="date" value={holForm.date} onChange={(e) => setHolForm((p) => ({ ...p, date: e.target.value }))} required />
          </div>
          <div className="sh-field">
            <label>Type</label>
            <select value={holForm.type} onChange={(e) => setHolForm((p) => ({ ...p, type: e.target.value }))}>
              <option value="company">Company Holiday</option>
              <option value="national">National Holiday</option>
            </select>
          </div>
          <div className="sh-field span-2">
            <label>Description</label>
            <input value={holForm.description} onChange={(e) => setHolForm((p) => ({ ...p, description: e.target.value }))} />
          </div>
        </form>
      </Model>
    </div>
  );
};

export default Shifts;
