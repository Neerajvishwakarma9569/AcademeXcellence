import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import {
  Users,
  UserCheck,
  UserX,
  Clock3,
  CalendarOff,
  Network,
  FileClock,
  TrendingUp,
  RefreshCw,
} from 'lucide-react';
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { useAuth } from '../../context/AuthContext';
import StatsCard from '../../components/dashboard/StatsCard';
import Loader from '../../components/common/Loader';
import './CSS/Dashboard.css';

const formatTime = (iso) =>
  iso ? new Date(iso).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) : '—';

const formatDate = (iso) =>
  iso ? new Date(iso).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }) : '—';

const tooltipStyle = {
  backgroundColor: 'var(--bg-surface)',
  borderColor: 'var(--border-color)',
  borderRadius: '10px',
  fontSize: '0.82rem',
  color: 'var(--text-primary)',
};

const Dashboard = () => {
  const { api } = useAuth();
  const outletCtx = useOutletContext() || {};
  const searchQuery = (outletCtx.searchQuery || '').trim().toLowerCase();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/organizations/me/dashboard');
      if (res.data?.success) setData(res.data.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load organization dashboard.');
    } finally {
      setLoading(false);
    }
  }, [api]);

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  const stats = data?.stats || {};
  const charts = data?.charts || {};

  const filteredTable = useMemo(() => {
    const list = data?.todayAttendanceTable || [];
    if (!searchQuery) return list;
    return list.filter(
      (row) =>
        row.employeeId?.name?.toLowerCase().includes(searchQuery) ||
        row.employeeId?.employeeCode?.toLowerCase().includes(searchQuery) ||
        row.status?.toLowerCase().includes(searchQuery)
    );
  }, [data, searchQuery]);

  if (loading && !data) {
    return <Loader label="Loading organization dashboard..." />;
  }

  const hasPieData = (charts.attendanceOverview || []).some((d) => d.value > 0);
  const hasWeeklyData = (charts.weeklyAttendanceChart || []).some(
    (d) => d.present > 0 || d.late > 0 || d.absent > 0 || d.onLeave > 0
  );
  const hasMonthlyData = (charts.monthlyAttendanceChart || []).some((d) => d.logs > 0);
  const hasDeptData = (charts.departmentChart || []).length > 0;

  const kpis = [
    { title: 'Total Teachers', value: stats.totalEmployees ?? 0, subtitle: 'In your school', icon: Users, tone: 'indigo' },
    { title: 'Present Today', value: stats.presentToday ?? 0, subtitle: 'Checked in / half-day', icon: UserCheck, tone: 'emerald' },
    { title: 'Absent Today', value: stats.absentToday ?? 0, subtitle: 'Not checked in yet', icon: UserX, tone: 'rose' },
    { title: 'Late Teachers', value: stats.lateEmployees ?? 0, subtitle: 'Arrived past grace time', icon: Clock3, tone: 'amber' },
    { title: 'On Leave', value: stats.onLeave ?? 0, subtitle: 'Approved leave today', icon: CalendarOff, tone: 'sky' },
    { title: 'Classes (LKG–12)', value: stats.totalDepartments ?? 0, subtitle: 'Active school classes', icon: Network, tone: 'teal' },
    { title: 'Pending Leaves', value: stats.pendingLeaveRequests ?? 0, subtitle: 'Awaiting approval', icon: FileClock, tone: 'amber' },
    { title: 'Monthly Attendance', value: `${stats.monthlyAttendancePct ?? 0}%`, subtitle: 'Current month rate', icon: TrendingUp, tone: 'emerald' },
  ];

  return (
    <div className="org-dash">
      <header className="org-dash-head">
        <div>
          <h1>{data?.organization?.companyName || 'School'} Dashboard</h1>
          <p>Live school teacher attendance, class strength, check-in feed, and leave queue.</p>
        </div>

        <button type="button" className="org-dash-refresh" onClick={fetchDashboard}>
          <RefreshCw size={15} />
          <span>Refresh</span>
        </button>
      </header>

      {error && <div className="org-error">{error}</div>}

      {/* 8 KPI Cards */}
      <section className="org-kpi-grid">
        {kpis.map((card) => (
          <StatsCard key={card.title} {...card} />
        ))}
      </section>

      {/* 4 Interactive Charts */}
      <section className="org-charts-grid">
        <div className="org-chart-card">
          <div>
            <h3>Attendance Overview</h3>
            <p>Today&apos;s workforce status distribution</p>
          </div>
          {hasPieData ? (
            <div className="org-chart-box">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={charts.attendanceOverview}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={58}
                    outerRadius={90}
                    paddingAngle={3}
                  >
                    {(charts.attendanceOverview || []).map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={tooltipStyle} />
                  <Legend wrapperStyle={{ fontSize: '0.8rem' }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="org-chart-empty">No employee or attendance records for today yet.</div>
          )}
        </div>

        <div className="org-chart-card">
          <div>
            <h3>Weekly Attendance</h3>
            <p>Last 7 days breakdown across statuses</p>
          </div>
          {hasWeeklyData ? (
            <div className="org-chart-box">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={charts.weeklyAttendanceChart}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" vertical={false} />
                  <XAxis dataKey="day" stroke="var(--text-muted)" fontSize={12} tickLine={false} />
                  <YAxis stroke="var(--text-muted)" fontSize={12} tickLine={false} allowDecimals={false} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Legend wrapperStyle={{ fontSize: '0.8rem' }} />
                  <Bar dataKey="present" name="Present" stackId="a" fill="#10b981" />
                  <Bar dataKey="late" name="Late" stackId="a" fill="#f59e0b" />
                  <Bar dataKey="onLeave" name="On Leave" stackId="a" fill="#0ea5e9" />
                  <Bar dataKey="absent" name="Absent" stackId="a" fill="#ef4444" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="org-chart-empty">No weekly attendance activity logged yet.</div>
          )}
        </div>

        <div className="org-chart-card">
          <div>
            <h3>Monthly Attendance Trend</h3>
            <p>Attendance percentage over the last 6 months</p>
          </div>
          {hasMonthlyData ? (
            <div className="org-chart-box">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={charts.monthlyAttendanceChart}>
                  <defs>
                    <linearGradient id="orgAttGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#0d9488" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#0d9488" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" vertical={false} />
                  <XAxis dataKey="month" stroke="var(--text-muted)" fontSize={12} tickLine={false} />
                  <YAxis domain={[0, 100]} stroke="var(--text-muted)" fontSize={12} tickLine={false} unit="%" />
                  <Tooltip contentStyle={tooltipStyle} formatter={(v) => [`${v}%`, 'Attendance Rate']} />
                  <Area type="monotone" dataKey="rate" stroke="#0d9488" strokeWidth={2.5} fill="url(#orgAttGrad)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="org-chart-empty">No monthly attendance history recorded yet.</div>
          )}
        </div>

        <div className="org-chart-card">
          <div>
            <h3>Employees by Department</h3>
            <p>Headcount distribution across departments</p>
          </div>
          {hasDeptData ? (
            <div className="org-chart-box">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={charts.departmentChart}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" vertical={false} />
                  <XAxis dataKey="department" stroke="var(--text-muted)" fontSize={12} tickLine={false} />
                  <YAxis stroke="var(--text-muted)" fontSize={12} tickLine={false} allowDecimals={false} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Bar dataKey="employees" name="Employees" fill="#4f46e5" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="org-chart-empty">Add employees &amp; departments to view distribution.</div>
          )}
        </div>
      </section>

      {/* Recent Check-ins & Leaves */}
      <section className="org-lower-grid">
        <div className="org-panel">
          <div className="org-panel-head">
            <h3>Recent Check-in Activity</h3>
            <Link to="/organization/attendance" className="org-panel-link">View all</Link>
          </div>
          {data?.recentCheckIns?.length ? (
            <ul className="org-feed-list">
              {data.recentCheckIns.map((item) => (
                <li key={item._id} className="org-feed-item">
                  <div>
                    <strong>{item.employeeId?.name || 'Employee'}</strong>
                    <span className="org-subtext">
                      {item.employeeId?.employeeCode} • In: {formatTime(item.checkIn)}
                    </span>
                  </div>
                  <span className={`org-pill ${item.status}`}>{item.status.replaceAll('_', ' ')}</span>
                </li>
              ))}
            </ul>
          ) : (
            <div className="org-empty">No recent check-ins recorded yet.</div>
          )}
        </div>

        <div className="org-panel">
          <div className="org-panel-head">
            <h3>Recent Leave Requests</h3>
            <Link to="/organization/leaves" className="org-panel-link">Manage leaves</Link>
          </div>
          {data?.recentLeaves?.length ? (
            <ul className="org-feed-list">
              {data.recentLeaves.map((lv) => (
                <li key={lv._id} className="org-feed-item">
                  <div>
                    <strong>{lv.employeeId?.name || 'Employee'}</strong>
                    <span className="org-subtext" style={{ textTransform: 'capitalize' }}>
                      {lv.leaveType} • {formatDate(lv.startDate)} – {formatDate(lv.endDate)} ({lv.totalDays}d)
                    </span>
                  </div>
                  <span className={`org-pill ${lv.status}`}>{lv.status}</span>
                </li>
              ))}
            </ul>
          ) : (
            <div className="org-empty">No leave requests submitted yet.</div>
          )}
        </div>
      </section>

      {/* Today's Employee Attendance Table */}
      <section className="org-panel">
        <div className="org-panel-head">
          <h3>Today&apos;s Attendance Log</h3>
          <Link to="/organization/attendance" className="org-panel-link">Open Attendance</Link>
        </div>

        {filteredTable.length === 0 ? (
          <div className="org-empty">No attendance logs marked today yet.</div>
        ) : (
          <div className="org-table-wrap">
            <table className="org-table">
              <thead>
                <tr>
                  <th>Teacher</th>
                  <th>Check-in</th>
                  <th>Check-out</th>
                  <th>Working Hours</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {filteredTable.map((row) => (
                  <tr key={row._id}>
                    <td>
                      <strong>{row.employeeId?.name || '—'}</strong>
                      <span className="org-subtext">{row.employeeId?.employeeCode || ''}</span>
                    </td>
                    <td>{formatTime(row.checkIn)}</td>
                    <td>{formatTime(row.checkOut)}</td>
                    <td>
                      {row.workMinutes
                        ? `${Math.floor(row.workMinutes / 60)}h ${row.workMinutes % 60}m`
                        : '—'}
                    </td>
                    <td>
                      <span className={`org-pill ${row.status}`}>
                        {row.status.replaceAll('_', ' ')}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};

export default Dashboard;
