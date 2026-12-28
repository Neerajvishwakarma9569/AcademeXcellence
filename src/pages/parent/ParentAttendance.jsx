import React, { useCallback, useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import {
  ChevronLeft,
  ChevronRight,
  FileDown,
  AlertTriangle,
  Lock,
  Calendar as CalendarIcon,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import Loader from '../../components/common/Loader';
import './CSS/ParentAttendance.css';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const STATUS_META = {
  PRESENT: { label: 'Present', short: 'P', cls: 'present' },
  ABSENT: { label: 'Absent', short: 'A', cls: 'absent' },
  LATE: { label: 'Late', short: 'L', cls: 'late' },
  HALF_DAY: { label: 'Half Day', short: 'H', cls: 'half' },
  LEAVE: { label: 'Leave', short: 'LV', cls: 'leave' },
  HOLIDAY: { label: 'Holiday', short: 'HO', cls: 'holiday' },
  WEEKLY_OFF: { label: 'Sun', short: '—', cls: 'off' },
  UNMARKED: { label: 'Unmarked', short: '', cls: 'unmarked' },
};

const getCurrentMonth = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
};

const shiftMonth = (monthKey, delta) => {
  const [yr, mo] = monthKey.split('-').map(Number);
  const dt = new Date(yr, mo - 1 + delta, 1);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`;
};

const formatMonthLabel = (monthKey) => {
  const [yr, mo] = monthKey.split('-').map(Number);
  return new Date(yr, mo - 1, 1).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
};

const ParentAttendance = () => {
  const { api } = useAuth();
  const { selectedChild, selectedChildId } = useOutletContext() || {};

  const [month, setMonth] = useState(getCurrentMonth);
  const [statusFilter, setStatusFilter] = useState('');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedDay, setSelectedDay] = useState(null);
  const [exportBusy, setExportBusy] = useState('');

  const loadMonthly = useCallback(async () => {
    if (!selectedChildId) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    setSelectedDay(null);
    try {
      const res = await api.get(
        `/parent/attendance/${selectedChildId}/monthly?month=${encodeURIComponent(month)}`
      );
      if (res.data?.success) setData(res.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load attendance calendar.');
    } finally {
      setLoading(false);
    }
  }, [api, selectedChildId, month]);

  useEffect(() => {
    loadMonthly();
  }, [loadMonthly]);

  const handleExport = async (format) => {
    if (!selectedChildId) return;
    setExportBusy(format);
    try {
      const res = await api.get(
        `/parent/attendance/${selectedChildId}/export?month=${encodeURIComponent(month)}&format=${format}`,
        { responseType: 'blob' }
      );
      const slug = String(selectedChild?.name || 'student')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-');
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const a = document.createElement('a');
      a.href = url;
      a.download = `attendance-${slug}-${month}.${format}`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      setError(err.response?.data?.message || `Failed to export ${format.toUpperCase()} report.`);
    } finally {
      setExportBusy('');
    }
  };

  if (!selectedChildId) {
    return (
      <div className="pa-empty">
        <CalendarIcon size={36} />
        <h3>No Student Selected</h3>
        <p>Please link a child account via the school office to view attendance records.</p>
      </div>
    );
  }

  const summary = data?.summary || {};
  const calendar = data?.calendar || [];
  const firstWeekday = data?.firstWeekday || 0;
  const records = (data?.records || []).filter((r) =>
    statusFilter ? r.status === statusFilter : true
  );

  return (
    <div className="pa-page">
      <header className="pa-head">
        <div>
          <h1>Attendance — {selectedChild?.name || 'Student'}</h1>
          <p>
            {selectedChild?.classId
              ? `${selectedChild.classId.name}-${selectedChild.classId.section} • `
              : ''}
            Daily status, monthly calendar &amp; downloadable reports.
          </p>
        </div>

        <div className="pa-controls">
          <div className="pa-month-nav">
            <button type="button" onClick={() => setMonth((m) => shiftMonth(m, -1))} aria-label="Previous month">
              <ChevronLeft size={16} />
            </button>
            <span>{formatMonthLabel(month)}</span>
            <button type="button" onClick={() => setMonth((m) => shiftMonth(m, 1))} aria-label="Next month">
              <ChevronRight size={16} />
            </button>
          </div>
          <button
            type="button"
            className="pa-btn-sec"
            disabled={Boolean(exportBusy)}
            onClick={() => handleExport('csv')}
          >
            <FileDown size={14} /> {exportBusy === 'csv' ? 'Exporting...' : 'CSV'}
          </button>
          <button
            type="button"
            className="pa-btn-pri"
            disabled={Boolean(exportBusy)}
            onClick={() => handleExport('pdf')}
          >
            <FileDown size={14} /> {exportBusy === 'pdf' ? 'Generating...' : 'PDF Report'}
          </button>
        </div>
      </header>

      <div className="pa-readonly-note">
        <Lock size={14} />
        <span>Attendance is read-only for parents. Only authorized teachers or school admins can mark or correct it.</span>
      </div>

      {error && <div className="pa-error">{error}</div>}

      {summary.lowAttendanceAlert && (
        <div className="pa-alert-banner" role="alert">
          <AlertTriangle size={18} />
          <div>
            <strong>Low Attendance Alert!</strong>
            <span>{summary.alertMessage}</span>
          </div>
        </div>
      )}

      {loading ? (
        <Loader label="Loading attendance calendar..." />
      ) : (
        <>
          <section className="pa-kpis">
            <div className="pa-kpi primary"><span>Attendance %</span><strong>{summary.percentage ?? 0}%</strong></div>
            <div className="pa-kpi present"><span>Present</span><strong>{summary.presentDays ?? 0}</strong></div>
            <div className="pa-kpi absent"><span>Absent</span><strong>{summary.absentDays ?? 0}</strong></div>
            <div className="pa-kpi late"><span>Late</span><strong>{summary.lateDays ?? 0}</strong></div>
            <div className="pa-kpi half"><span>Half Day</span><strong>{summary.halfDays ?? 0}</strong></div>
            <div className="pa-kpi leave"><span>Leave</span><strong>{summary.leaveDays ?? 0}</strong></div>
          </section>

          <section className="pa-card">
            <div className="pa-card-head">
              <h2>Monthly Calendar — {formatMonthLabel(month)}</h2>
              <div className="pa-legend">
                <span className="dot present">Present</span>
                <span className="dot absent">Absent</span>
                <span className="dot late">Late</span>
                <span className="dot half">Half</span>
                <span className="dot leave">Leave</span>
                <span className="dot holiday">Holiday</span>
              </div>
            </div>

            <div className="pa-cal-grid">
              {WEEKDAYS.map((w) => (
                <div key={w} className="pa-cal-wd">{w}</div>
              ))}
              {Array.from({ length: firstWeekday }).map((_, i) => (
                <div key={`pad-${i}`} className="pa-cal-pad" />
              ))}
              {calendar.map((day) => {
                const meta = STATUS_META[day.status] || STATUS_META.UNMARKED;
                const active = selectedDay?.date === day.date;
                return (
                  <button
                    key={day.date}
                    type="button"
                    className={`pa-cal-cell ${meta.cls} ${active ? 'selected' : ''}`}
                    onClick={() => setSelectedDay(day)}
                  >
                    <span className="pa-day-num">{day.day}</span>
                    {meta.short && <span className="pa-day-tag">{meta.short}</span>}
                  </button>
                );
              })}
            </div>

            {selectedDay && (
              <div className="pa-day-detail">
                <strong>
                  {selectedDay.date} ({selectedDay.weekday}) —{' '}
                  {STATUS_META[selectedDay.status]?.label || selectedDay.status}
                </strong>
                <span>
                  {selectedDay.period ? `${selectedDay.period} • ` : ''}
                  {selectedDay.subject ? `${selectedDay.subject} • ` : ''}
                  {selectedDay.markedBy ? `Marked by ${selectedDay.markedBy} • ` : ''}
                  {selectedDay.remarks || 'No remarks recorded.'}
                </span>
              </div>
            )}
          </section>

          <section className="pa-card">
            <div className="pa-card-head">
              <h2>Attendance History ({records.length})</h2>
              <select
                className="pa-filter"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                aria-label="Filter attendance by status"
              >
                <option value="">All Statuses</option>
                <option value="PRESENT">Present</option>
                <option value="ABSENT">Absent</option>
                <option value="LATE">Late</option>
                <option value="HALF_DAY">Half Day</option>
                <option value="LEAVE">Leave</option>
                <option value="HOLIDAY">Holiday</option>
              </select>
            </div>

            {records.length === 0 ? (
              <p className="pa-muted">No attendance records found for this filter.</p>
            ) : (
              <div className="pa-table-wrap">
                <table className="pa-table">
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Status</th>
                      <th>Period</th>
                      <th>Subject</th>
                      <th>Marked By</th>
                      <th>Remarks</th>
                    </tr>
                  </thead>
                  <tbody>
                    {records.map((r) => {
                      const meta = STATUS_META[r.status] || STATUS_META.UNMARKED;
                      return (
                        <tr key={r._id}>
                          <td>{new Date(r.date).toISOString().slice(0, 10)}</td>
                          <td><span className={`pa-badge ${meta.cls}`}>{meta.label}</span></td>
                          <td>{r.period || '—'}</td>
                          <td>{r.subject || '—'}</td>
                          <td>{r.teacherId?.name || 'Teacher'}</td>
                          <td>{r.remarks || '—'}</td>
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

export default ParentAttendance;
