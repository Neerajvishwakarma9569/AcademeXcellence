import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  School,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  XCircle,
  FileText,
  CalendarOff,
  RefreshCw,
  ClipboardCheck,
  AlertCircle,
  Clock,
  Plus,
  GraduationCap,
  ArrowRight,
  Bell,
  Sparkles,
  MapPin,
  CalendarDays,
} from 'lucide-react';
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { useAuth } from '../../context/AuthContext';
import './CSS/TeacherDashboard.css';

const getGreeting = () => {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good Morning';
  if (hour < 17) return 'Good Afternoon';
  return 'Good Evening';
};

const getInitials = (name = '') => {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return 'T';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
};

const DashboardSkeleton = () => (
  <div className="td-page" aria-busy="true" aria-label="Loading dashboard">
    <div className="td-skel td-skel-hero" />
    <section className="td-kpi-grid">
      {Array.from({ length: 8 }).map((_, i) => (
        <div key={i} className="td-card td-skel-card">
          <div className="td-skel td-skel-line" />
          <div className="td-skel td-skel-num" />
        </div>
      ))}
    </section>
    <section className="td-charts-grid">
      <div className="td-card td-skel-chart" />
      <div className="td-card td-skel-chart" />
    </section>
  </div>
);

const TeacherDashboard = () => {
  const { api } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/teacher/dashboard');
      if (res.data?.success) {
        setData(res.data.data);
      } else {
        setError(res.data?.message || 'Unable to load dashboard data.');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to connect to the server. Please retry.');
    } finally {
      setLoading(false);
    }
  }, [api]);

  useEffect(() => {
    load();
  }, [load]);

  if (loading && !data) return <DashboardSkeleton />;

  const stats = data?.stats || {};
  const charts = data?.charts || {};
  const teacher = data?.teacher || {};
  const upcomingClasses = data?.upcomingClasses || [];
  const classTeacherClasses = data?.classTeacherClasses || [];
  const subjectClassAssignments = data?.subjectClassAssignments || [];
  const hasPie = (charts.attendanceOverview || []).some((d) => d.value > 0);
  const hasWeek = (charts.weeklyAttendanceChart || []).some(
    (d) => d.present > 0 || d.late > 0 || d.absent > 0
  );

  const todayFormatted = new Date().toLocaleDateString('en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  const kpis = [
    { label: 'Assigned Students', value: stats.totalStudents ?? 0, icon: Users, tone: 'indigo', hint: 'Across your classes' },
    { label: 'Assigned Classes', value: stats.totalClasses ?? 0, icon: School, tone: 'teal', hint: 'LKG–Class 12' },
    { label: 'Assigned Subjects', value: stats.totalSubjects ?? 0, icon: BookOpen, tone: 'sky', hint: 'Active curriculum' },
    { label: "Today's Periods", value: stats.todaysClasses ?? 0, icon: CalendarClock, tone: 'violet', hint: 'Scheduled today' },
    { label: "Today's Present", value: stats.todayPresent ?? 0, icon: CheckCircle2, tone: 'emerald', hint: 'Marked present/late' },
    { label: "Today's Absent", value: stats.todayAbsent ?? 0, icon: XCircle, tone: 'rose', hint: 'Follow up needed' },
    { label: 'Pending Assignments', value: stats.pendingAssignments ?? 0, icon: FileText, tone: 'amber', hint: 'Open submissions' },
    { label: 'Pending Leaves', value: stats.pendingLeaves ?? 0, icon: CalendarOff, tone: 'orange', hint: 'Awaiting approval' },
  ];

  const quickActions = [
    { to: '/teacher/attendance', title: 'Take Attendance', desc: 'Mark today’s class register', icon: ClipboardCheck, tone: 'emerald' },
    { to: '/teacher/assignments', title: 'New Assignment', desc: 'Post homework or PDF task', icon: Plus, tone: 'indigo' },
    { to: '/teacher/timetable', title: 'My Timetable', desc: 'View daily & weekly grid', icon: CalendarClock, tone: 'sky' },
    { to: '/teacher/leaves', title: 'Apply Leave', desc: 'Submit request to admin', icon: CalendarOff, tone: 'amber' },
  ];

  return (
    <div className="td-page">
      {/* HERO WELCOME BANNER */}
      <header className="td-hero">
        <div className="td-hero-glow td-hero-glow-1" aria-hidden="true" />
        <div className="td-hero-glow td-hero-glow-2" aria-hidden="true" />
        <div className="td-hero-dots" aria-hidden="true" />

        <div className="td-hero-main">
          <div className="td-hero-avatar-wrap">
            {teacher.photo ? (
              <img src={teacher.photo} alt={teacher.name || 'Teacher'} className="td-hero-avatar-img" />
            ) : (
              <div className="td-hero-avatar">{getInitials(teacher.name)}</div>
            )}
          </div>

          <div className="td-hero-copy">
            <div className="td-hero-date-pill">
              <CalendarDays size={13} />
              <span>{todayFormatted}</span>
            </div>
            <h1>
              {getGreeting()}, {teacher.name ? teacher.name.split(' ')[0] : 'Teacher'}
            </h1>
            <p className="td-hero-meta">
              <span>{data?.organization?.companyName || 'School Portal'}</span>
              <span className="td-dot">•</span>
              <span>{teacher.designation || 'Teacher'}</span>
              <span className="td-dot">•</span>
              <span className="td-code-chip">ID: {data?.teacherCode || 'TCH'}</span>
            </p>
          </div>
        </div>

        <div className="td-hero-side">
          <div className="td-hero-rate">
            <div className="td-hero-rate-num">{stats.todayAttendanceRate ?? 0}%</div>
            <div className="td-hero-rate-lbl">Today&apos;s Attendance</div>
          </div>

          <div className="td-hero-actions">
            <Link to="/teacher/attendance" className="td-hero-btn primary">
              <ClipboardCheck size={15} />
              <span>Mark Attendance</span>
            </Link>
            <button
              type="button"
              className="td-hero-btn ghost"
              onClick={load}
              disabled={loading}
              aria-label="Refresh dashboard"
            >
              <RefreshCw size={15} className={loading ? 'td-spin' : ''} />
              <span>Refresh</span>
            </button>
          </div>
        </div>
      </header>

      {error && (
        <div className="td-error" role="alert">
          <AlertCircle size={17} />
          <span>{error}</span>
          <button type="button" className="td-btn" onClick={load}>
            Retry
          </button>
        </div>
      )}

      {/* QUICK ACTIONS DOCK */}
      <section className="td-actions-grid" aria-label="Quick actions">
        {quickActions.map((act) => {
          const Icon = act.icon;
          return (
            <Link key={act.to} to={act.to} className={`td-action-card tone-${act.tone}`}>
              <div className={`td-act-icon tone-${act.tone}`}>
                <Icon size={19} />
              </div>
              <div className="td-act-text">
                <strong>{act.title}</strong>
                <span>{act.desc}</span>
              </div>
              <ArrowRight size={15} className="td-act-arrow" />
            </Link>
          );
        })}
      </section>

      {/* CLASS TEACHER HOMEROOM SPOTLIGHT */}
      {classTeacherClasses.length > 0 ? (
        <section className="td-ct-grid">
          {classTeacherClasses.map((ct) => {
            const marked = ct.todayPresent + ct.todayAbsent;
            const pct = marked > 0 ? Math.round((ct.todayPresent / marked) * 100) : 0;
            return (
              <article key={ct._id} className="td-ct-card">
                <div className="td-ct-left">
                  <div className="td-ct-eyebrow">
                    <GraduationCap size={14} />
                    <span>Class Teacher &bull; Homeroom Incharge</span>
                  </div>
                  <h2>
                    {ct.name} <span>Section {ct.section}</span>
                  </h2>
                  <div className="td-ct-meta">
                    <span><MapPin size={13} /> Room {ct.room || '—'}</span>
                    <span><CalendarDays size={13} /> Session {ct.academicYear}</span>
                  </div>

                  <div className="td-ct-progress-wrap">
                    <div className="td-ct-progress-head">
                      <span>Today&apos;s attendance progress</span>
                      <strong>{pct}%</strong>
                    </div>
                    <div className="td-ct-bar">
                      <div className="td-ct-bar-fill" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                </div>

                <div className="td-ct-right">
                  <div className="td-ct-stats">
                    <div className="td-ct-stat">
                      <strong>{ct.studentCount}</strong>
                      <span>Students</span>
                    </div>
                    <div className="td-ct-stat ok">
                      <strong>{ct.todayPresent}</strong>
                      <span>Present</span>
                    </div>
                    <div className="td-ct-stat bad">
                      <strong>{ct.todayAbsent}</strong>
                      <span>Absent</span>
                    </div>
                  </div>

                  <div className="td-ct-btns">
                    <Link to="/teacher/attendance" className="td-btn td-btn-primary">
                      <ClipboardCheck size={15} /> Take Attendance
                    </Link>
                    <Link to="/teacher/students" className="td-btn">
                      <Users size={15} /> Class Roster
                    </Link>
                  </div>
                </div>
              </article>
            );
          })}
        </section>
      ) : (
        <div className="td-notice-card">
          <Sparkles size={16} />
          <span>
            You are not currently assigned as a <strong>Class Teacher</strong> of a homeroom class.
            Your assigned subject classes (if any) are listed below.
          </span>
        </div>
      )}

      {/* 8-KPI STATS GRID */}
      <section className="td-kpi-grid" aria-label="Dashboard statistics">
        {kpis.map((k) => {
          const Icon = k.icon;
          return (
            <article key={k.label} className={`td-kpi-card tone-${k.tone}`}>
              <div className="td-kpi-top">
                <span className="td-kpi-label">{k.label}</span>
                <div className={`td-kpi-icon tone-${k.tone}`}>
                  <Icon size={18} />
                </div>
              </div>
              <div className="td-kpi-val">{k.value}</div>
              <div className="td-kpi-hint">{k.hint}</div>
            </article>
          );
        })}
      </section>

      {/* MY ASSIGNED SUBJECTS & CLASSES */}
      <section className="td-card">
        <div className="td-card-head">
          <div>
            <h3>My Assigned Subjects &amp; Classes</h3>
            <p className="td-card-sub">Classes and subjects officially assigned to you by School Admin</p>
          </div>
          <Link to="/teacher/classes" className="td-link-pill">
            All Classes <ArrowRight size={13} />
          </Link>
        </div>

        {subjectClassAssignments.length ? (
          <div className="td-table-wrap">
            <table className="td-table">
              <thead>
                <tr>
                  <th>Class &amp; Section</th>
                  <th>Subject to Teach</th>
                  <th>Role</th>
                  <th>Students</th>
                  <th>Room</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {subjectClassAssignments.map((row, idx) => (
                  <tr key={`${row.classId}-${row.subject}-${idx}`}>
                    <td>
                      <div className="td-cls-cell">
                        <span className="td-cls-badge">{row.className.replace('Class ', 'C')}</span>
                        <strong>{row.className} - {row.section}</strong>
                      </div>
                    </td>
                    <td><span className="td-pill">{row.subject}</span></td>
                    <td>
                      <span className={`td-pill ${row.isClassTeacher ? 'PRESENT' : 'ROLE_SUB'}`}>
                        {row.isClassTeacher ? 'Class Teacher' : 'Subject Teacher'}
                      </span>
                    </td>
                    <td><strong>{row.studentCount}</strong> students</td>
                    <td>{row.room || '—'}</td>
                    <td>
                      <Link to="/teacher/attendance" className="td-table-action">
                        Attendance <ArrowRight size={12} />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="td-empty">
            No classes or subjects assigned yet. Ask your School Admin to assign them under <strong>Classes (LKG–12)</strong>.
          </div>
        )}
      </section>

      {/* ANALYTICS CHARTS */}
      <section className="td-charts-grid">
        <div className="td-card">
          <div className="td-card-head">
            <div>
              <h3>Today&apos;s Attendance Overview</h3>
              <p className="td-card-sub">Breakdown across present, late, leave &amp; absent</p>
            </div>
            <span className="td-pill PRESENT">{stats.todayAttendanceRate ?? 0}% Present</span>
          </div>
          {hasPie ? (
            <div className="td-chart-box td-donut-wrap">
              <div className="td-donut-center" aria-hidden="true">
                <strong>{stats.todayAttendanceRate ?? 0}%</strong>
                <span>Present</span>
              </div>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={charts.attendanceOverview}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={64}
                    outerRadius={94}
                    paddingAngle={3}
                  >
                    {(charts.attendanceOverview || []).map((e) => (
                      <Cell key={e.name} fill={e.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend verticalAlign="bottom" height={30} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="td-empty">Mark today&apos;s student attendance to see the overview donut chart.</div>
          )}
        </div>

        <div className="td-card">
          <div className="td-card-head">
            <div>
              <h3>Weekly Attendance Trend</h3>
              <p className="td-card-sub">Student attendance over the last 7 days</p>
            </div>
            <span className="td-pill">Last 7 Days</span>
          </div>
          {hasWeek ? (
            <div className="td-chart-box">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={charts.weeklyAttendanceChart} barSize={26}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" vertical={false} />
                  <XAxis dataKey="day" stroke="var(--text-muted)" fontSize={12} tickLine={false} />
                  <YAxis stroke="var(--text-muted)" fontSize={12} allowDecimals={false} tickLine={false} />
                  <Tooltip />
                  <Legend verticalAlign="bottom" height={30} />
                  <Bar dataKey="present" name="Present" stackId="a" fill="#10b981" radius={[0, 0, 4, 4]} />
                  <Bar dataKey="late" name="Late" stackId="a" fill="#f59e0b" />
                  <Bar dataKey="absent" name="Absent" stackId="a" fill="#ef4444" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="td-empty">Weekly student attendance trend will appear once logged.</div>
          )}
        </div>
      </section>

      {/* LOWER 2x2 OPERATIONAL PANELS */}
      <section className="td-lower-grid">
        <div className="td-card">
          <div className="td-card-head">
            <div>
              <h3>Today&apos;s Timetable</h3>
              <p className="td-card-sub">Your class schedule for today</p>
            </div>
            <Link to="/teacher/timetable" className="td-link-pill">Manage <ArrowRight size={12} /></Link>
          </div>
          {data?.todaysTimetable?.length ? (
            <ul className="td-timeline">
              {data.todaysTimetable.map((s) => (
                <li key={s._id}>
                  <div className="td-tl-time">
                    <strong>{s.startTime}</strong>
                    <span>{s.endTime}</span>
                  </div>
                  <div className="td-tl-dot" aria-hidden="true" />
                  <div className="td-tl-body">
                    <strong>{s.subject}</strong>
                    <div className="td-sub">
                      {s.classId?.name}-{s.classId?.section} &bull; {s.period} &bull; Room {s.room || '—'}
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <div className="td-empty">No classes scheduled for today.</div>
          )}
        </div>

        <div className="td-card">
          <div className="td-card-head">
            <div>
              <h3>Upcoming Classes</h3>
              <p className="td-card-sub">Next scheduled lectures</p>
            </div>
            <Link to="/teacher/timetable" className="td-link-pill">Schedule <ArrowRight size={12} /></Link>
          </div>
          {upcomingClasses.length ? (
            <ul className="td-list">
              {upcomingClasses.map((s) => (
                <li key={s._id}>
                  <div>
                    <strong>{s.subject}</strong>
                    <div className="td-sub">
                      {s.classId?.name}-{s.classId?.section} &bull; {s.period} &bull; Room {s.room || '—'}
                    </div>
                  </div>
                  <span className="td-pill td-pill-time">
                    <Clock size={11} /> {s.dayLabel} {s.startTime}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <div className="td-empty">No upcoming classes in your timetable yet.</div>
          )}
        </div>

        <div className="td-card">
          <div className="td-card-head">
            <div>
              <h3>Recent Student Attendance</h3>
              <p className="td-card-sub">Latest recorded entries</p>
            </div>
            <Link to="/teacher/attendance-history" className="td-link-pill">History <ArrowRight size={12} /></Link>
          </div>
          {data?.recentAttendance?.length ? (
            <ul className="td-list">
              {data.recentAttendance.map((r) => (
                <li key={r._id}>
                  <div className="td-row-left">
                    <span className="td-mini-avatar">{getInitials(r.studentId?.name)}</span>
                    <div>
                      <strong>{r.studentId?.name || 'Student'}</strong>
                      <div className="td-sub">
                        {r.classId?.name}-{r.classId?.section} &bull; {r.period}
                      </div>
                    </div>
                  </div>
                  <span className={`td-pill ${r.status}`}>{r.status}</span>
                </li>
              ))}
            </ul>
          ) : (
            <div className="td-empty">No student attendance logged yet.</div>
          )}
        </div>

        <div className="td-card">
          <div className="td-card-head">
            <div>
              <h3>Recent Assignments</h3>
              <p className="td-card-sub">Latest coursework &amp; homework</p>
            </div>
            <Link to="/teacher/assignments" className="td-link-pill">View all <ArrowRight size={12} /></Link>
          </div>
          {data?.recentAssignments?.length ? (
            <ul className="td-list">
              {data.recentAssignments.map((a) => (
                <li key={a._id}>
                  <div>
                    <strong>{a.title}</strong>
                    <div className="td-sub">
                      {a.classId?.name}-{a.classId?.section} &bull; Due{' '}
                      {new Date(a.dueDate).toLocaleDateString('en-IN')}
                    </div>
                  </div>
                  <span className="td-pill">{a.kind}</span>
                </li>
              ))}
            </ul>
          ) : (
            <div className="td-empty">No assignments posted yet.</div>
          )}
        </div>

        <div className="td-card td-span-2">
          <div className="td-card-head">
            <div>
              <h3>Recent Notifications</h3>
              <p className="td-card-sub">School announcements &amp; system alerts</p>
            </div>
            <Link to="/teacher/notifications" className="td-link-pill">All Alerts <ArrowRight size={12} /></Link>
          </div>
          {data?.recentNotifications?.length ? (
            <ul className="td-list td-notif-grid">
              {data.recentNotifications.map((n) => (
                <li key={n._id} className="td-notif-card">
                  <span className="td-notif-ico">
                    <Bell size={15} />
                  </span>
                  <div>
                    <strong>{n.title}</strong>
                    <div className="td-sub">{n.message}</div>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <div className="td-empty">No notifications available.</div>
          )}
        </div>
      </section>
    </div>
  );
};

export default TeacherDashboard;
