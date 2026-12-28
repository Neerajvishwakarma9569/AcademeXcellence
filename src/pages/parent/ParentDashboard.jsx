import React, { useCallback, useEffect, useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import {
  Users,
  CalendarCheck,
  TrendingUp,
  CheckCircle2,
  XCircle,
  Wallet,
  GraduationCap,
  BookOpen,
  Megaphone,
  Bell,
  CalendarDays,
  RefreshCw,
  AlertCircle,
  ArrowRight,
  CalendarOff,
  MessageSquare,
  ChevronRight,
  Sparkles,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
} from 'recharts';
import { useAuth } from '../../context/AuthContext';
import './CSS/ParentDashboard.css';

const STATUS_BADGE = {
  PRESENT: { label: 'Present', cls: 'emerald' },
  ABSENT: { label: 'Absent', cls: 'rose' },
  LATE: { label: 'Late', cls: 'amber' },
  HALF_DAY: { label: 'Half Day', cls: 'violet' },
  LEAVE: { label: 'On Leave', cls: 'sky' },
  HOLIDAY: { label: 'Holiday', cls: 'sky' },
  NOT_MARKED: { label: 'Not Marked', cls: 'slate' },
  NOT_LINKED: { label: 'No Child', cls: 'slate' },
};

const PIE_COLORS = ['#16a34a', '#f59e0b', '#ef4444', '#0ea5e9'];

const getGreeting = () => {
  const h = new Date().getHours();
  if (h < 12) return 'Good Morning';
  if (h < 17) return 'Good Afternoon';
  return 'Good Evening';
};

const getInitials = (name = '') => {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return 'P';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
};

const formatInr = (val) =>
  `₹${Number(val || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;

const formatDate = (d) => {
  if (!d) return '—';
  const dt = new Date(d);
  if (Number.isNaN(dt.getTime())) return '—';
  return dt.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
};

const DashboardSkeleton = () => (
  <div className="pd-page" aria-busy="true" aria-label="Loading parent dashboard">
    <div className="pd-skel pd-skel-hero" />
    <div className="pd-actions-grid">
      {Array.from({ length: 4 }).map((_, i) => (
        <div key={i} className="pd-card pd-skel-action" />
      ))}
    </div>
    <div className="pd-kpi-grid">
      {Array.from({ length: 8 }).map((_, i) => (
        <div key={i} className="pd-card pd-skel-kpi" />
      ))}
    </div>
    <div className="pd-charts-grid">
      <div className="pd-card pd-skel-chart" />
      <div className="pd-card pd-skel-chart" />
    </div>
  </div>
);

const ParentDashboard = () => {
  const { api, user, organization } = useAuth();
  const outlet = useOutletContext() || {};
  const { selectedChildId, setSelectedChildId, childrenList = [] } = outlet;

  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const qs = selectedChildId ? `?studentId=${encodeURIComponent(selectedChildId)}` : '';
      const { data } = await api.get(`/parent/dashboard${qs}`);
      if (data?.success) setDashboard(data.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not load Parent Dashboard data.');
    } finally {
      setLoading(false);
    }
  }, [api, selectedChildId]);

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  if (loading && !dashboard) return <DashboardSkeleton />;

  const d = dashboard || {};
  const stats = d.stats || {};
  const child = d.selectedChild || null;
  const linkedChildren = d.children || childrenList;
  const todayMeta = STATUS_BADGE[stats.todayStatus] || STATUS_BADGE.NOT_MARKED;

  const todayFormatted = new Date().toLocaleDateString('en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  const pieData = [
    { name: 'Present', value: stats.presentDays ?? 0 },
    { name: 'Late', value: stats.lateDays ?? 0 },
    { name: 'Absent', value: stats.absentDays ?? 0 },
    { name: 'Leave', value: stats.leaveDays ?? 0 },
  ].filter((x) => x.value > 0);

  const quickActions = [
    { to: '/parent/attendance', title: 'Attendance', desc: 'Calendar & PDF report', icon: CalendarCheck, tone: 'emerald' },
    { to: '/parent/leaves', title: 'Apply Leave', desc: 'Submit leave request', icon: CalendarOff, tone: 'amber' },
    { to: '/parent/fees', title: 'Fees & Receipts', desc: 'Dues & payment history', icon: Wallet, tone: 'blue' },
    { to: '/parent/communication', title: 'Message Teacher', desc: 'Chat or book a PTM', icon: MessageSquare, tone: 'indigo' },
  ];

  const kpis = [
    { label: 'Linked Children', value: d.totalChildren ?? 0, hint: 'Active student profiles', icon: Users, tone: 'blue' },
    { label: "Today's Status", value: todayMeta.label, hint: stats.todayRemarks || 'Marked by school', icon: CalendarCheck, tone: todayMeta.cls },
    { label: 'Monthly Attendance', value: `${stats.monthlyPercentage ?? 0}%`, hint: `${stats.totalMarkedDays ?? 0} days marked`, icon: TrendingUp, tone: 'sky' },
    { label: 'Present / Absent', value: `${stats.presentDays ?? 0} / ${stats.absentDays ?? 0}`, hint: `Late: ${stats.lateDays ?? 0} • Leave: ${stats.leaveDays ?? 0}`, icon: CheckCircle2, tone: 'emerald' },
    { label: 'Pending Fees', value: formatInr(stats.pendingFees), hint: `Paid: ${formatInr(stats.paidFees)}`, icon: Wallet, tone: (stats.pendingFees || 0) > 0 ? 'amber' : 'emerald' },
    { label: 'Upcoming Exams', value: stats.upcomingExamsCount ?? 0, hint: 'Scheduled for class', icon: GraduationCap, tone: 'indigo' },
    { label: 'Pending Homework', value: stats.pendingHomeworkCount ?? 0, hint: 'Open coursework', icon: BookOpen, tone: 'violet' },
    { label: 'Unread Alerts', value: stats.unreadNotificationsCount ?? 0, hint: 'School notifications', icon: XCircle, tone: 'rose' },
  ];

  return (
    <div className="pd-page">
      {/* PREMIUM HERO WELCOME BANNER (Matches TeacherDashboard) */}
      <header className="pd-hero">
        <div className="pd-hero-glow pd-hero-glow-1" aria-hidden="true" />
        <div className="pd-hero-glow pd-hero-glow-2" aria-hidden="true" />
        <div className="pd-hero-dots" aria-hidden="true" />

        <div className="pd-hero-main">
          <div className="pd-hero-avatar">{getInitials(child?.name || user?.name)}</div>
          <div className="pd-hero-copy">
            <div className="pd-hero-date-pill">
              <CalendarDays size={13} />
              <span>{todayFormatted}</span>
            </div>
            <h1>
              {getGreeting()}, {user?.name ? user.name.split(' ')[0] : 'Parent'}
            </h1>
            <p className="pd-hero-meta">
              <span>{organization?.companyName || 'School Portal'}</span>
              {child && (
                <>
                  <span className="pd-dot">•</span>
                  <span className="pd-class-chip">
                    {child.name}
                    {child.classId ? ` (${child.classId.name}-${child.classId.section})` : ''}
                  </span>
                </>
              )}
              {child?.rollNumber && (
                <>
                  <span className="pd-dot">•</span>
                  <span>Roll #{child.rollNumber}</span>
                </>
              )}
            </p>
            {linkedChildren.length > 1 && (
              <div className="pd-child-pills" role="group" aria-label="Switch linked child">
                {linkedChildren.map((c) => (
                  <button
                    key={c._id}
                    type="button"
                    className={`pd-child-pill ${String(child?._id) === String(c._id) ? 'active' : ''}`}
                    onClick={() => setSelectedChildId?.(c._id)}
                  >
                    {c.name}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="pd-hero-side">
          <div className="pd-hero-rate">
            <div className="pd-hero-rate-num">{stats.monthlyPercentage ?? 0}%</div>
            <div className="pd-hero-rate-lbl">Monthly Attendance</div>
          </div>

          <div className="pd-hero-actions">
            <Link to="/parent/attendance" className="pd-hero-btn primary">
              <CalendarCheck size={15} />
              <span>View Attendance</span>
            </Link>
            <button
              type="button"
              className="pd-hero-btn ghost"
              onClick={fetchDashboard}
              disabled={loading}
            >
              <RefreshCw size={15} className={loading ? 'pd-spin' : ''} />
              <span>Refresh</span>
            </button>
          </div>
        </div>
      </header>

      {error && (
        <div className="pd-error" role="alert">
          <AlertCircle size={17} />
          <span>{error}</span>
          <button type="button" className="pd-btn-retry" onClick={fetchDashboard}>
            Retry
          </button>
        </div>
      )}

      {/* QUICK ACTIONS DOCK */}
      <section className="pd-actions-grid" aria-label="Quick actions">
        {quickActions.map((act) => {
          const Icon = act.icon;
          return (
            <Link key={act.to} to={act.to} className={`pd-action-card tone-${act.tone}`}>
              <div className={`pd-act-icon tone-${act.tone}`}>
                <Icon size={19} />
              </div>
              <div className="pd-act-text">
                <strong>{act.title}</strong>
                <span>{act.desc}</span>
              </div>
              <ArrowRight size={15} className="pd-act-arrow" />
            </Link>
          );
        })}
      </section>

      {/* 8 KPI CARDS */}
      <section className="pd-kpi-grid" aria-label="Student overview stats">
        {kpis.map((k) => {
          const Icon = k.icon;
          return (
            <article key={k.label} className={`pd-kpi tone-${k.tone}`}>
              <div className={`pd-kpi-icon tone-${k.tone}`}>
                <Icon size={19} />
              </div>
              <div className="pd-kpi-copy">
                <span>{k.label}</span>
                <strong>{k.value}</strong>
                <small>{k.hint}</small>
              </div>
            </article>
          );
        })}
      </section>

      {!child ? (
        <div className="pd-empty-state">
          <Users size={38} />
          <h3>No Student Linked Yet</h3>
          <p>
            Ask your School Admin or Class Teacher to link your child to your registered email or
            mobile number to view live attendance, homework, exam results, and fees.
          </p>
        </div>
      ) : (
        <>
          {/* DUAL INTERACTIVE CHARTS */}
          <section className="pd-charts-grid">
            <article className="pd-card">
              <div className="pd-card-head">
                <div>
                  <h2>Recent Attendance Trend</h2>
                  <p>Last 10 school days for {child.name}</p>
                </div>
                <Link to="/parent/attendance" className="pd-link">
                  Calendar <ChevronRight size={14} />
                </Link>
              </div>
              <div className="pd-chart-box">
                <ResponsiveContainer width="100%" height={240}>
                  <BarChart data={d.attendanceTrend || []}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.22)" />
                    <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                    <YAxis domain={[0, 1]} ticks={[0, 0.5, 1]} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="present" name="Present" fill="#2563eb" radius={[6, 6, 0, 0]} />
                    <Bar dataKey="absent" name="Absent" fill="#ef4444" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </article>

            <article className="pd-card">
              <div className="pd-card-head">
                <div>
                  <h2>Monthly Breakdown</h2>
                  <p>Present, late, absent &amp; leave distribution</p>
                </div>
                <Sparkles size={16} className="pd-spark" />
              </div>
              <div className="pd-chart-box">
                {pieData.length === 0 ? (
                  <div className="pd-chart-empty">No attendance marked yet this month.</div>
                ) : (
                  <ResponsiveContainer width="100%" height={240}>
                    <PieChart>
                      <Pie
                        data={pieData}
                        dataKey="value"
                        nameKey="name"
                        innerRadius={56}
                        outerRadius={86}
                        paddingAngle={3}
                      >
                        {pieData.map((_, idx) => (
                          <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip />
                      <Legend />
                    </PieChart>
                  </ResponsiveContainer>
                )}
              </div>
            </article>
          </section>

          {/* DETAIL ACTIVITY GRID */}
          <div className="pd-main-grid">
            <div className="pd-col">
              <section className="pd-card">
                <div className="pd-card-head">
                  <div>
                    <h2>Homework &amp; Assignments</h2>
                    <p>Open coursework assigned by teachers</p>
                  </div>
                  <Link to="/parent/homework" className="pd-link">
                    View all <ChevronRight size={14} />
                  </Link>
                </div>
                {(d.homeworkList || []).length === 0 ? (
                  <p className="pd-muted">No open homework or assignments right now.</p>
                ) : (
                  <div className="pd-list">
                    {d.homeworkList.map((hw) => (
                      <div key={hw._id} className="pd-list-item">
                        <div className="pd-item-icon tone-blue"><BookOpen size={15} /></div>
                        <div className="pd-item-body">
                          <strong>{hw.title}</strong>
                          <span>
                            {hw.subject} &bull; {hw.teacherName} &bull; Due {formatDate(hw.dueDate)}
                          </span>
                        </div>
                        <span className={`pd-pill ${hw.submissionStatus === 'pending' ? 'amber' : 'emerald'}`}>
                          {hw.submissionStatus}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              <section className="pd-card">
                <div className="pd-card-head">
                  <div>
                    <h2>Upcoming Examinations</h2>
                    <p>Scheduled exams for {child.classId?.name || 'class'}</p>
                  </div>
                  <Link to="/parent/academics" className="pd-link">
                    Results <ChevronRight size={14} />
                  </Link>
                </div>
                {(d.upcomingExams || []).length === 0 ? (
                  <p className="pd-muted">No upcoming examinations scheduled yet.</p>
                ) : (
                  <div className="pd-list">
                    {d.upcomingExams.map((ex) => (
                      <div key={ex._id} className="pd-list-item">
                        <div className="pd-item-icon tone-indigo"><GraduationCap size={15} /></div>
                        <div className="pd-item-body">
                          <strong>{ex.examName} — {ex.subject}</strong>
                          <span>Max Marks: {ex.maxMarks} &bull; {formatDate(ex.examDate)}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </div>

            <div className="pd-col">
              <section className="pd-card pd-child-summary">
                <div className="pd-child-head">
                  <div className="pd-big-avatar">{getInitials(child.name)}</div>
                  <div>
                    <h3>{child.name}</h3>
                    <p>
                      {child.classId
                        ? `${child.classId.name} — Section ${child.classId.section}`
                        : 'Class Unassigned'}{' '}
                      &bull; Roll #{child.rollNumber}
                    </p>
                  </div>
                </div>
                <div className="pd-child-meta-grid">
                  <div>
                    <span>Class Teacher</span>
                    <strong>{child.classId?.classTeacherId?.name || 'Not Assigned'}</strong>
                  </div>
                  <div>
                    <span>Room</span>
                    <strong>{child.classId?.room || '—'}</strong>
                  </div>
                  <div>
                    <span>Admission No</span>
                    <strong>{child.admissionNumber || '—'}</strong>
                  </div>
                  <div>
                    <span>All Children Dues</span>
                    <strong>{formatInr(stats.allChildrenPendingFees)}</strong>
                  </div>
                </div>
              </section>

              <section className="pd-card">
                <div className="pd-card-head">
                  <div>
                    <h2>Announcements</h2>
                    <p>Latest notices from school</p>
                  </div>
                  <Link to="/parent/announcements" className="pd-link">
                    All <ChevronRight size={14} />
                  </Link>
                </div>
                {(d.announcements || []).length === 0 ? (
                  <p className="pd-muted">No announcements posted yet.</p>
                ) : (
                  <div className="pd-list">
                    {d.announcements.map((a) => (
                      <div key={a._id} className="pd-list-item">
                        <div className="pd-item-icon tone-sky"><Megaphone size={15} /></div>
                        <div className="pd-item-body">
                          <strong>{a.title}</strong>
                          <span>{a.message}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              <section className="pd-card">
                <div className="pd-card-head">
                  <div>
                    <h2>Recent Alerts &amp; Events</h2>
                    <p>Notifications, holidays &amp; exams</p>
                  </div>
                  <Link to="/parent/notifications" className="pd-link">
                    View all <ChevronRight size={14} />
                  </Link>
                </div>
                {(d.notifications || []).length === 0 && (d.upcomingEvents || []).length === 0 ? (
                  <p className="pd-muted">You are all caught up!</p>
                ) : (
                  <div className="pd-list">
                    {(d.notifications || []).slice(0, 3).map((n) => (
                      <div key={n._id} className={`pd-list-item ${!n.isRead ? 'unread' : ''}`}>
                        <div className="pd-item-icon tone-blue"><Bell size={15} /></div>
                        <div className="pd-item-body">
                          <strong>{n.title}</strong>
                          <span>{n.message}</span>
                        </div>
                      </div>
                    ))}
                    {(d.upcomingEvents || []).slice(0, 3).map((ev) => (
                      <div key={ev._id} className="pd-list-item">
                        <div className={`pd-item-icon tone-${ev.category === 'holiday' ? 'emerald' : 'indigo'}`}>
                          <CalendarDays size={15} />
                        </div>
                        <div className="pd-item-body">
                          <strong>{ev.title}</strong>
                          <span>{formatDate(ev.date)} &bull; {ev.category}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default ParentDashboard;
