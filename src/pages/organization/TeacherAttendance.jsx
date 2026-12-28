import React, { useCallback, useEffect, useState } from 'react';
import {
  ClipboardCheck,
  BarChart3,
  Search,
  FileDown,
  FileSpreadsheet,
  Eye,
  X,
  Users,
  IndianRupee,
  CheckCircle2,
  Clock,
  XCircle,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import Loader from '../../components/common/Loader';
import './CSS/TeacherAttendance.css';

const formatInr = (val) =>
  `₹${Number(val || 0).toLocaleString('en-IN', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })}`;

const getCurrentMonth = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
};

const getDaysInMonth = (monthKey) => {
  const [y, m] = String(monthKey).split('-').map(Number);
  if (!y || !m || m < 1 || m > 12) return 30;
  return new Date(y, m, 0).getDate();
};

const STATUS_LABEL = {
  PRESENT: 'Present',
  HALF_DAY: 'Half Day',
  ABSENT: 'Absent',
};

const TeacherAttendance = () => {
  const { api } = useAuth();
  const [tab, setTab] = useState('mark');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState(null);

  // Daily marking state
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [dailyRows, setDailyRows] = useState([]);
  const [entries, setEntries] = useState({});
  const [savedCount, setSavedCount] = useState(0);
  const [submitSummary, setSubmitSummary] = useState(null);

  // Monthly report & salary state
  const [month, setMonth] = useState(getCurrentMonth);
  const [workingDays, setWorkingDays] = useState(() => getDaysInMonth(getCurrentMonth()));
  const [searchQuery, setSearchQuery] = useState('');
  const [reportSummary, setReportSummary] = useState({
    month: getCurrentMonth(),
    workingDays: 30,
    totalTeachers: 0,
    totalPresentDays: 0,
    totalHalfDays: 0,
    totalAbsentDays: 0,
    totalMonthlySalaryBudget: 0,
    totalPayableSalary: 0,
    totalDeductions: 0,
  });
  const [reportRows, setReportRows] = useState([]);
  const [detailTeacher, setDetailTeacher] = useState(null);

  const showToast = (text, type = 'success') => setToast({ text, type });

  const loadDaily = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get(
        `/organizations/me/teacher-attendance?date=${encodeURIComponent(date)}`
      );
      const list = data?.data || [];
      setDailyRows(list);
      setSavedCount(data?.savedCount || 0);
      const map = {};
      list.forEach((t) => {
        map[t.teacherId] = {
          status: t.status || '',
          remarks: t.remarks || '',
          saved: Boolean(t.saved),
        };
      });
      setEntries(map);
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to load teachers.', 'error');
    } finally {
      setLoading(false);
    }
  }, [api, date]);

  const loadReport = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        month,
        workingDays: String(workingDays || getDaysInMonth(month)),
      });
      if (searchQuery.trim()) params.set('search', searchQuery.trim());
      const { data } = await api.get(
        `/organizations/me/teacher-attendance/report?${params.toString()}`
      );
      setReportRows(data?.rows || []);
      if (data?.summary) setReportSummary(data.summary);
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to load report.', 'error');
    } finally {
      setLoading(false);
    }
  }, [api, month, workingDays, searchQuery]);

  useEffect(() => {
    if (tab === 'mark') loadDaily();
    else loadReport();
  }, [tab, loadDaily, loadReport]);

  const toggleCheck = (teacherId, target) => {
    setEntries((prev) => {
      const cur = prev[teacherId] || { status: '', remarks: '', saved: false };
      return {
        ...prev,
        [teacherId]: {
          ...cur,
          status: cur.status === target ? '' : target,
        },
      };
    });
  };

  const bulkSet = (status) => {
    setEntries((prev) => {
      const next = { ...prev };
      dailyRows.forEach((t) => {
        next[t.teacherId] = { ...(next[t.teacherId] || { remarks: '' }), status };
      });
      return next;
    });
  };

  const handleSubmitDaily = async () => {
    if (!dailyRows.length) return;
    const unmarked = dailyRows.filter((t) => !entries[t.teacherId]?.status);
    if (unmarked.length > 0) {
      showToast(
        `Please tick Present, Half Day, or Absent for ${unmarked.length} remaining teacher(s).`,
        'error'
      );
      return;
    }
    setBusy(true);
    try {
      const payload = {
        date,
        entries: dailyRows.map((t) => ({
          teacherId: t.teacherId,
          status: entries[t.teacherId].status,
          remarks: entries[t.teacherId].remarks || '',
        })),
      };
      const { data } = await api.post('/organizations/me/teacher-attendance', payload);
      setSubmitSummary(data?.data || null);
      showToast(data.message);
      await loadDaily();
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to save attendance.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleExport = async (format, teacherObj = null) => {
    try {
      const params = new URLSearchParams({
        format,
        month,
        workingDays: String(workingDays || getDaysInMonth(month)),
      });
      if (teacherObj?.teacherId) params.set('teacherId', teacherObj.teacherId);
      const res = await api.get(
        `/organizations/me/teacher-attendance/export?${params.toString()}`,
        { responseType: 'blob' }
      );
      const ext = format === 'excel' ? 'xlsx' : format;
      const slug = teacherObj?.name
        ? `teacher-salary-${teacherObj.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${month}`
        : `teachers-attendance-salary-${month}`;
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const a = document.createElement('a');
      a.href = url;
      a.download = `${slug}.${ext}`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
      showToast(`Downloaded ${ext.toUpperCase()} report.`);
    } catch {
      showToast('Export failed.', 'error');
    }
  };

  const presentCnt = dailyRows.filter((t) => entries[t.teacherId]?.status === 'PRESENT').length;
  const halfDayCnt = dailyRows.filter((t) => entries[t.teacherId]?.status === 'HALF_DAY').length;
  const absentCnt = dailyRows.filter((t) => entries[t.teacherId]?.status === 'ABSENT').length;
  const unmarkedCnt = dailyRows.filter((t) => !entries[t.teacherId]?.status).length;

  return (
    <div className="ta-page">
      <header className="ta-head">
        <div>
          <h1>Teacher Attendance &amp; Salary</h1>
          <p>
            Mark daily Present / Half Day / Absent with checkboxes, view monthly summaries,
            search any teacher, and automatically calculate day-wise salary.
          </p>
        </div>
        <div className="ta-tabs">
          <button
            type="button"
            className={`ta-tab ${tab === 'mark' ? 'active' : ''}`}
            onClick={() => setTab('mark')}
          >
            <ClipboardCheck size={16} /> Mark Attendance
          </button>
          <button
            type="button"
            className={`ta-tab ${tab === 'report' ? 'active' : ''}`}
            onClick={() => setTab('report')}
          >
            <BarChart3 size={16} /> Summary &amp; Salary
          </button>
        </div>
      </header>

      {toast && (
        <div className={`ta-toast ${toast.type === 'error' ? 'error' : ''}`} role="status">
          <span>{toast.text}</span>
          <button type="button" onClick={() => setToast(null)}>×</button>
        </div>
      )}

      {/* TAB 1: DAILY CHECKBOX MARKING */}
      {tab === 'mark' && (
        <section className="ta-card">
          <div className="ta-top-row">
            <div className="ta-field">
              <label>Attendance Date</label>
              <input
                type="date"
                max={new Date().toISOString().slice(0, 10)}
                value={date}
                onChange={(e) => {
                  setDate(e.target.value);
                  setSubmitSummary(null);
                }}
              />
            </div>

            <div className="ta-bulk-row">
              <button type="button" className="ta-btn-sec" onClick={() => bulkSet('PRESENT')}>
                Tick All Present
              </button>
              <button type="button" className="ta-btn-sec" onClick={() => bulkSet('HALF_DAY')}>
                Tick All Half Day
              </button>
              <button type="button" className="ta-btn-sec" onClick={() => bulkSet('ABSENT')}>
                Tick All Absent
              </button>
              <button type="button" className="ta-btn-sec" onClick={() => bulkSet('')}>
                Clear All
              </button>
            </div>
          </div>

          {submitSummary && (
            <div className="ta-summary-banner" role="status">
              <div className="ta-sum-head">
                <div>
                  <h3>Attendance Submitted Summary ({submitSummary.date})</h3>
                  <p>Attendance Rate: <strong>{submitSummary.attendanceRate}%</strong></p>
                </div>
                <button type="button" className="ta-close" onClick={() => setSubmitSummary(null)}>
                  <X size={16} />
                </button>
              </div>
              <div className="ta-sum-kpis">
                <div><span>Total</span><strong>{submitSummary.saved}</strong></div>
                <div className="ok"><span>Present</span><strong>{submitSummary.presentCount}</strong></div>
                <div className="warn"><span>Half Day</span><strong>{submitSummary.halfDayCount}</strong></div>
                <div className="bad"><span>Absent</span><strong>{submitSummary.absentCount}</strong></div>
              </div>
              {(submitSummary.halfDayTeachers?.length > 0 || submitSummary.absentTeachers?.length > 0) && (
                <div className="ta-sum-names">
                  {submitSummary.halfDayTeachers?.length > 0 && (
                    <div>
                      <strong>Half Day:</strong>{' '}
                      {submitSummary.halfDayTeachers.map((t) => (
                        <span key={t._id} className="ta-pill HALF_DAY">{t.name}</span>
                      ))}
                    </div>
                  )}
                  {submitSummary.absentTeachers?.length > 0 && (
                    <div>
                      <strong>Absent:</strong>{' '}
                      {submitSummary.absentTeachers.map((t) => (
                        <span key={t._id} className="ta-pill ABSENT">{t.name}</span>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {savedCount > 0 && (
            <div className="ta-info-bar">
              Loaded <strong>{savedCount}</strong> already saved attendance record(s) for {date}.
              You can update any checkbox and submit again.
            </div>
          )}

          {loading ? (
            <Loader label="Loading teachers..." />
          ) : dailyRows.length === 0 ? (
            <div className="ta-empty">
              No teachers added yet. Create teachers first in <strong>Teachers</strong> section.
            </div>
          ) : (
            <>
              <div className="ta-table-wrap">
                <table className="ta-table">
                  <thead>
                    <tr>
                      <th>Teacher</th>
                      <th>Monthly Salary</th>
                      <th style={{ textAlign: 'center' }}>Present</th>
                      <th style={{ textAlign: 'center' }}>Half Day</th>
                      <th style={{ textAlign: 'center' }}>Absent</th>
                      <th>Remarks</th>
                    </tr>
                  </thead>
                  <tbody>
                    {dailyRows.map((t) => {
                      const cur = entries[t.teacherId] || { status: '', remarks: '', saved: false };
                      const rowCls =
                        cur.status === 'PRESENT'
                          ? 'row-present'
                          : cur.status === 'HALF_DAY'
                          ? 'row-half'
                          : cur.status === 'ABSENT'
                          ? 'row-absent'
                          : 'row-unmarked';

                      return (
                        <tr key={t.teacherId} className={rowCls}>
                          <td>
                            <strong>{t.name}</strong>
                            <div className="ta-sub">
                              {t.teacherCode} • {t.designation}
                              {cur.saved ? ' • Saved' : ''}
                            </div>
                          </td>
                          <td>
                            <strong>{formatInr(t.salary)}</strong>
                            <div className="ta-sub">/ month</div>
                          </td>
                          <td className="ta-check-cell">
                            <label className={`ta-chk present ${cur.status === 'PRESENT' ? 'checked' : ''}`}>
                              <input
                                type="checkbox"
                                checked={cur.status === 'PRESENT'}
                                onChange={() => toggleCheck(t.teacherId, 'PRESENT')}
                              />
                              <span>Present</span>
                            </label>
                          </td>
                          <td className="ta-check-cell">
                            <label className={`ta-chk half ${cur.status === 'HALF_DAY' ? 'checked' : ''}`}>
                              <input
                                type="checkbox"
                                checked={cur.status === 'HALF_DAY'}
                                onChange={() => toggleCheck(t.teacherId, 'HALF_DAY')}
                              />
                              <span>Half Day</span>
                            </label>
                          </td>
                          <td className="ta-check-cell">
                            <label className={`ta-chk absent ${cur.status === 'ABSENT' ? 'checked' : ''}`}>
                              <input
                                type="checkbox"
                                checked={cur.status === 'ABSENT'}
                                onChange={() => toggleCheck(t.teacherId, 'ABSENT')}
                              />
                              <span>Absent</span>
                            </label>
                          </td>
                          <td>
                            <input
                              className="ta-remark-input"
                              value={cur.remarks}
                              placeholder="Optional note..."
                              onChange={(e) =>
                                setEntries((p) => ({
                                  ...p,
                                  [t.teacherId]: { ...cur, remarks: e.target.value },
                                }))
                              }
                            />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="ta-footer">
                <div className="ta-live-stats">
                  <span>Total: <strong>{dailyRows.length}</strong></span>
                  <span className="ok">Present: <strong>{presentCnt}</strong></span>
                  <span className="warn">Half Day: <strong>{halfDayCnt}</strong></span>
                  <span className="bad">Absent: <strong>{absentCnt}</strong></span>
                  {unmarkedCnt > 0 && (
                    <span className="muted">Unmarked: <strong>{unmarkedCnt}</strong></span>
                  )}
                </div>
                <button
                  type="button"
                  className="ta-btn-pri"
                  disabled={busy}
                  onClick={handleSubmitDaily}
                >
                  {busy ? 'Saving...' : 'Submit Teacher Attendance'}
                </button>
              </div>
            </>
          )}
        </section>
      )}

      {/* TAB 2: MONTHLY SUMMARY, SEARCH & DAY-WISE SALARY */}
      {tab === 'report' && (
        <>
          <div className="ta-kpis">
            <div className="ta-kpi">
              <div className="ta-kpi-ico indigo"><Users size={19} /></div>
              <div><span>Teachers</span><strong>{reportSummary.totalTeachers}</strong></div>
            </div>
            <div className="ta-kpi">
              <div className="ta-kpi-ico green"><CheckCircle2 size={19} /></div>
              <div><span>Present Days</span><strong>{reportSummary.totalPresentDays}</strong></div>
            </div>
            <div className="ta-kpi">
              <div className="ta-kpi-ico amber"><Clock size={19} /></div>
              <div><span>Half Days</span><strong>{reportSummary.totalHalfDays}</strong></div>
            </div>
            <div className="ta-kpi">
              <div className="ta-kpi-ico red"><XCircle size={19} /></div>
              <div><span>Absent Days</span><strong>{reportSummary.totalAbsentDays}</strong></div>
            </div>
            <div className="ta-kpi">
              <div className="ta-kpi-ico blue"><IndianRupee size={19} /></div>
              <div><span>Salary Budget</span><strong>{formatInr(reportSummary.totalMonthlySalaryBudget)}</strong></div>
            </div>
            <div className="ta-kpi">
              <div className="ta-kpi-ico green"><IndianRupee size={19} /></div>
              <div>
                <span>Payable Salary</span>
                <strong>{formatInr(reportSummary.totalPayableSalary)}</strong>
              </div>
            </div>
          </div>

          <section className="ta-card">
            <div className="ta-rep-toolbar">
              <div className="ta-search-wrap">
                <Search size={16} />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search teacher name, code, email or phone..."
                />
                {searchQuery && (
                  <button type="button" className="ta-search-clear" onClick={() => setSearchQuery('')}>
                    <X size={14} />
                  </button>
                )}
              </div>

              <div className="ta-rep-controls">
                <input
                  type="month"
                  className="ta-ctrl-input"
                  value={month}
                  onChange={(e) => {
                    const nextM = e.target.value;
                    setMonth(nextM);
                    setWorkingDays(getDaysInMonth(nextM));
                  }}
                />
                <label className="ta-wd-label">
                  <span>Working Days</span>
                  <input
                    type="number"
                    min="1"
                    max="31"
                    value={workingDays}
                    onChange={(e) => setWorkingDays(Number(e.target.value) || 1)}
                  />
                </label>
                <button type="button" className="ta-btn-sec" onClick={() => handleExport('pdf')}>
                  <FileDown size={14} /> PDF
                </button>
                <button type="button" className="ta-btn-sec" onClick={() => handleExport('excel')}>
                  <FileSpreadsheet size={14} /> Excel
                </button>
                <button type="button" className="ta-btn-sec" onClick={() => handleExport('csv')}>
                  <FileDown size={14} /> CSV
                </button>
              </div>
            </div>

            {loading ? (
              <Loader label="Calculating attendance & salaries..." />
            ) : reportRows.length === 0 ? (
              <div className="ta-empty">No teacher records match your search.</div>
            ) : (
              <div className="ta-table-wrap">
                <table className="ta-table">
                  <thead>
                    <tr>
                      <th>Teacher</th>
                      <th>Monthly Salary</th>
                      <th>Present</th>
                      <th>Half Day</th>
                      <th>Absent</th>
                      <th>Payable Days</th>
                      <th>Attendance %</th>
                      <th>Deduction</th>
                      <th>Calculated Salary</th>
                      <th>Report</th>
                    </tr>
                  </thead>
                  <tbody>
                    {reportRows.map((r) => (
                      <tr key={r.teacherId}>
                        <td>
                          <button
                            type="button"
                            className="ta-link-btn"
                            onClick={() => setDetailTeacher(r)}
                          >
                            {r.name}
                          </button>
                          <div className="ta-sub">{r.teacherCode} • {r.email}</div>
                        </td>
                        <td>
                          <strong>{formatInr(r.monthlySalary)}</strong>
                          <div className="ta-sub">{formatInr(r.perDaySalary)}/day</div>
                        </td>
                        <td><span className="ta-pill PRESENT">{r.presentDays}d</span></td>
                        <td><span className="ta-pill HALF_DAY">{r.halfDays}d</span></td>
                        <td><span className="ta-pill ABSENT">{r.absentDays}d</span></td>
                        <td><strong>{r.payableDays}d</strong></td>
                        <td>
                          <div className="ta-acc-box">
                            <div className="ta-acc-bar">
                              <div
                                className={`ta-acc-fill ${r.attendanceRate >= 75 ? 'high' : r.attendanceRate >= 50 ? 'mid' : 'low'}`}
                                style={{ width: `${Math.min(100, Math.max(0, r.attendanceRate))}%` }}
                              />
                            </div>
                            <strong>{r.attendanceRate}%</strong>
                          </div>
                        </td>
                        <td className={r.absentDeduction > 0 ? 'ta-bad' : 'ta-muted'}>
                          {formatInr(r.absentDeduction)}
                        </td>
                        <td className="ta-ok">
                          <strong>{formatInr(r.earnedSalary)}</strong>
                        </td>
                        <td>
                          <div className="ta-row-acts">
                            <button
                              type="button"
                              className="ta-btn-sec sm"
                              onClick={() => setDetailTeacher(r)}
                            >
                              <Eye size={13} /> View
                            </button>
                            <button
                              type="button"
                              className="ta-btn-sec sm"
                              title="Download Teacher Salary Slip PDF"
                              onClick={() => handleExport('pdf', r)}
                            >
                              <FileDown size={13} />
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
        </>
      )}

      {/* SPECIFIC TEACHER ATTENDANCE & SALARY SLIP MODAL */}
      {detailTeacher && (
        <div className="ta-modal-bg" onClick={() => setDetailTeacher(null)}>
          <div className="ta-modal" onClick={(e) => e.stopPropagation()}>
            <div className="ta-modal-head">
              <div>
                <h2>{detailTeacher.name} — Salary &amp; Attendance Report</h2>
                <p>
                  {detailTeacher.teacherCode} • {detailTeacher.designation} • Month: {month}
                </p>
              </div>
              <button type="button" className="ta-close" onClick={() => setDetailTeacher(null)}>
                <X size={18} />
              </button>
            </div>

            <div className="ta-slip-grid">
              <div><span>Monthly Salary</span><strong>{formatInr(detailTeacher.monthlySalary)}</strong></div>
              <div><span>Per Day Salary ({detailTeacher.workingDays}d)</span><strong>{formatInr(detailTeacher.perDaySalary)}</strong></div>
              <div className="ok"><span>Present Days (×1)</span><strong>{detailTeacher.presentDays} day(s)</strong></div>
              <div className="warn"><span>Half Days (×0.5)</span><strong>{detailTeacher.halfDays} day(s)</strong></div>
              <div className="bad"><span>Absent Days (×0)</span><strong>{detailTeacher.absentDays} day(s)</strong></div>
              <div><span>Total Payable Days</span><strong>{detailTeacher.payableDays} day(s)</strong></div>
              <div className="bad"><span>Absent Deduction</span><strong>{formatInr(detailTeacher.absentDeduction)}</strong></div>
              <div className="highlight"><span>Final Calculated Salary</span><strong>{formatInr(detailTeacher.earnedSalary)}</strong></div>
            </div>

            <div className="ta-modal-dl">
              <button type="button" className="ta-btn-pri" onClick={() => handleExport('pdf', detailTeacher)}>
                <FileDown size={14} /> Download PDF Slip
              </button>
              <button type="button" className="ta-btn-sec" onClick={() => handleExport('excel', detailTeacher)}>
                <FileSpreadsheet size={14} /> Excel
              </button>
              <button type="button" className="ta-btn-sec" onClick={() => handleExport('csv', detailTeacher)}>
                <FileDown size={14} /> CSV
              </button>
            </div>

            <div>
              <h4 style={{ margin: '0 0 8px' }}>Day-by-Day Attendance Log ({detailTeacher.records?.length || 0})</h4>
              {!detailTeacher.records?.length ? (
                <div className="ta-empty">No attendance records marked for {detailTeacher.name} in {month}.</div>
              ) : (
                <div className="ta-table-wrap">
                  <table className="ta-table">
                    <thead><tr><th>Date</th><th>Status</th><th>Remarks</th></tr></thead>
                    <tbody>
                      {detailTeacher.records.map((rec) => (
                        <tr key={rec._id}>
                          <td>{new Date(rec.date).toLocaleDateString('en-IN')}</td>
                          <td><span className={`ta-pill ${rec.status}`}>{STATUS_LABEL[rec.status] || rec.status}</span></td>
                          <td>{rec.remarks || '—'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default TeacherAttendance;
