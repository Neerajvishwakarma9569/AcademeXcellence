import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import {
  Building2,
  CheckCircle2,
  Ban,
  UserCog,
  Users,
  CalendarCheck2,
  IndianRupee,
  Layers,
  Clock3,
  LifeBuoy,
  RefreshCw,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import StatsCard from '../../components/dashboard/StatsCard';
import Charts from '../../components/dashboard/Charts';
import RecentActivity from '../../components/dashboard/RecentActivity';
import Loader from '../../components/common/Loader';
import './CSS/Dashboard.css';

const formatCurrency = (amount) =>
  `₹${Number(amount || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;

const formatDate = (iso) => {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

const Dashboard = () => {
  const { api } = useAuth();
  const outletContext = useOutletContext() || {};
  const searchQuery = (outletContext.searchQuery || '').trim().toLowerCase();

  const [months, setMonths] = useState(6);
  const [days, setDays] = useState(7);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [dashboard, setDashboard] = useState(null);

  const fetchDashboard = useCallback(
    async (isManualRefresh = false) => {
      if (isManualRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      setError('');

      try {
        const { data } = await api.get(`/superadmin/dashboard?months=${months}&days=${days}`);
        if (data.success) {
          setDashboard(data.data);
        }
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to load dashboard overview.');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [api, months, days]
  );

  useEffect(() => {
    fetchDashboard(false);
  }, [fetchDashboard]);

  const stats = dashboard?.stats || {};
  const charts = dashboard?.charts || {};

  const filteredOrgs = useMemo(() => {
    const list = dashboard?.recentOrganizations || [];
    if (!searchQuery) return list;
    return list.filter(
      (o) =>
        o.companyName?.toLowerCase().includes(searchQuery) ||
        o.companyEmail?.toLowerCase().includes(searchQuery) ||
        o.organizationId?.toLowerCase().includes(searchQuery)
    );
  }, [dashboard, searchQuery]);

  const filteredPayments = useMemo(() => {
    const list = dashboard?.recentPayments || [];
    if (!searchQuery) return list;
    return list.filter(
      (p) =>
        p.invoiceNumber?.toLowerCase().includes(searchQuery) ||
        p.organizationId?.companyName?.toLowerCase().includes(searchQuery) ||
        p.status?.toLowerCase().includes(searchQuery)
    );
  }, [dashboard, searchQuery]);

  const filteredActivities = useMemo(() => {
    const list = dashboard?.recentActivities || [];
    if (!searchQuery) return list;
    return list.filter(
      (a) =>
        a.action?.toLowerCase().includes(searchQuery) ||
        a.actorEmail?.toLowerCase().includes(searchQuery) ||
        a.description?.toLowerCase().includes(searchQuery)
    );
  }, [dashboard, searchQuery]);

  if (loading && !dashboard) {
    return <Loader label="Loading live Super Admin analytics..." />;
  }

  const kpiCards = [
    {
      title: 'Total Organizations',
      value: stats.totalOrganizations ?? 0,
      subtitle: 'Non-archived tenants',
      icon: Building2,
      tone: 'indigo',
    },
    {
      title: 'Active Organizations',
      value: stats.activeOrganizations ?? 0,
      subtitle: 'Currently operational',
      icon: CheckCircle2,
      tone: 'emerald',
    },
    {
      title: 'Suspended Organizations',
      value: stats.suspendedOrganizations ?? 0,
      subtitle: 'Access restricted',
      icon: Ban,
      tone: 'rose',
    },
    {
      title: 'Organization Admins',
      value: stats.totalAdmins ?? 0,
      subtitle: 'Across all tenants',
      icon: UserCog,
      tone: 'sky',
    },
    {
      title: 'Total Teachers',
      value: stats.totalTeachers ?? stats.totalEmployees ?? 0,
      subtitle: 'Active school teachers',
      icon: Users,
      tone: 'teal',
    },
    {
      title: "Today's Attendance",
      value: stats.todayAttendance ?? 0,
      subtitle: `${stats.attendanceRate ?? 0}% teachers present`,
      icon: CalendarCheck2,
      tone: 'emerald',
    },
    {
      title: 'Total Revenue',
      value: formatCurrency(stats.totalRevenue),
      subtitle: 'Paid subscription invoices',
      icon: IndianRupee,
      tone: 'indigo',
    },
    {
      title: 'Active Subscriptions',
      value: stats.activeSubscriptions ?? 0,
      subtitle: 'Active & trial plans',
      icon: Layers,
      tone: 'teal',
    },
    {
      title: 'Pending Payments',
      value: stats.pendingPayments ?? 0,
      subtitle: 'Awaiting settlement',
      icon: Clock3,
      tone: 'amber',
    },
    {
      title: 'Pending Tickets',
      value: stats.pendingSupportTickets ?? 0,
      subtitle: 'Open support queue',
      icon: LifeBuoy,
      tone: 'rose',
    },
  ];

  return (
    <div className="sa-dash">
      <header className="sa-dash-header">
        <div>
          <h1>Super Admin Dashboard</h1>
          <p>Live multi-tenant overview of organizations, revenue, attendance, and activity.</p>
        </div>

        <div className="sa-dash-controls">
          <select
            className="sa-dash-select"
            value={months}
            onChange={(e) => setMonths(Number(e.target.value))}
            aria-label="Revenue and growth window"
          >
            <option value={3}>Last 3 Months</option>
            <option value={6}>Last 6 Months</option>
            <option value={12}>Last 12 Months</option>
          </select>

          <select
            className="sa-dash-select"
            value={days}
            onChange={(e) => setDays(Number(e.target.value))}
            aria-label="Attendance analytics window"
          >
            <option value={7}>Attendance: 7 Days</option>
            <option value={14}>Attendance: 14 Days</option>
            <option value={30}>Attendance: 30 Days</option>
          </select>

          <button
            type="button"
            className="sa-dash-refresh-btn"
            onClick={() => fetchDashboard(true)}
            disabled={refreshing}
          >
            <RefreshCw size={15} />
            <span>{refreshing ? 'Refreshing...' : 'Refresh'}</span>
          </button>
        </div>
      </header>

      {error && (
        <div className="sa-dash-error" role="alert">
          <span>{error}</span>
          <button type="button" className="sa-dash-refresh-btn" onClick={() => fetchDashboard(true)}>
            Retry
          </button>
        </div>
      )}

      {/* 10 KPI Summary Cards */}
      <section className="sa-kpi-grid" aria-label="Key platform metrics">
        {kpiCards.map((card) => (
          <StatsCard key={card.title} {...card} />
        ))}
      </section>

      {/* Interactive Recharts Analytics */}
      <Charts
        revenueChart={charts.revenueChart}
        organizationGrowthChart={charts.organizationGrowthChart}
        attendanceAnalytics={charts.attendanceAnalytics}
        months={months}
        days={days}
      />

      {/* Lower Recent Panels */}
      <section className="sa-lower-grid">
        <div className="sa-tables-stack">
          {/* Recent Organizations */}
          <div className="sa-panel">
            <div className="sa-panel-header">
              <h3>Recent Organizations</h3>
              <Link to="/superadmin/organizations" className="sa-panel-link">
                View all
              </Link>
            </div>

            {filteredOrgs.length === 0 ? (
              <div className="sa-empty-table">No organizations found yet.</div>
            ) : (
              <div className="sa-table-wrap">
                <table className="sa-table">
                  <thead>
                    <tr>
                      <th>Company</th>
                      <th>Industry</th>
                      <th>Plan</th>
                      <th>Usage</th>
                      <th>Status</th>
                      <th>Created</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredOrgs.map((org) => (
                      <tr key={org._id}>
                        <td>
                          <strong>{org.companyName}</strong>
                          <span className="sa-cell-sub">{org.organizationId}</span>
                        </td>
                        <td>{org.industry || '—'}</td>
                        <td>{org.subscriptionPlan?.name || 'Trial'}</td>
                        <td>
                          {org.currentEmployeeCount || 0} / {org.employeeLimit || 0}
                        </td>
                        <td>
                          <span className={`sa-status-pill ${org.status}`}>{org.status}</span>
                        </td>
                        <td>{formatDate(org.createdAt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Recent Payments */}
          <div className="sa-panel">
            <div className="sa-panel-header">
              <h3>Recent Payments</h3>
              <Link to="/superadmin/payments" className="sa-panel-link">
                View billing
              </Link>
            </div>

            {filteredPayments.length === 0 ? (
              <div className="sa-empty-table">No payments recorded yet.</div>
            ) : (
              <div className="sa-table-wrap">
                <table className="sa-table">
                  <thead>
                    <tr>
                      <th>Invoice</th>
                      <th>Organization</th>
                      <th>Amount</th>
                      <th>Cycle</th>
                      <th>Status</th>
                      <th>Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredPayments.map((pay) => (
                      <tr key={pay._id}>
                        <td>
                          <strong>{pay.invoiceNumber}</strong>
                        </td>
                        <td>{pay.organizationId?.companyName || '—'}</td>
                        <td>{formatCurrency(pay.amount)}</td>
                        <td style={{ textTransform: 'capitalize' }}>{pay.billingCycle}</td>
                        <td>
                          <span className={`sa-status-pill ${pay.status}`}>
                            {pay.status.replaceAll('_', ' ')}
                          </span>
                        </td>
                        <td>{formatDate(pay.paidAt || pay.createdAt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        {/* Recent Activities */}
        <RecentActivity activities={filteredActivities} />
      </section>
    </div>
  );
};

export default Dashboard;
