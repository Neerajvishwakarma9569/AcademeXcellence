import React from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import '../CSS/Charts.css';

const formatCurrencyShort = (val) => {
  if (val >= 100000) return `₹${(val / 100000).toFixed(1)}L`;
  if (val >= 1000) return `₹${(val / 1000).toFixed(1)}k`;
  return `₹${val}`;
};

const tooltipStyle = {
  backgroundColor: 'var(--bg-surface)',
  borderColor: 'var(--border-color)',
  borderRadius: '10px',
  fontSize: '0.82rem',
  color: 'var(--text-primary)',
  boxShadow: 'var(--shadow-md)',
};

const Charts = ({
  revenueChart = [],
  organizationGrowthChart = [],
  attendanceAnalytics = [],
  months = 6,
  days = 7,
}) => {
  const hasRevenueData = revenueChart.some((d) => d.revenue > 0);
  const hasOrgGrowthData = organizationGrowthChart.some((d) => d.totalOrgs > 0 || d.newOrgs > 0);
  const hasAttendanceData = attendanceAnalytics.some(
    (d) => d.present > 0 || d.late > 0 || d.absent > 0 || d.onLeave > 0
  );

  return (
    <section className="charts-grid" aria-label="Platform analytics charts">
      {/* Revenue Chart */}
      <div className="chart-card">
        <div className="chart-card-header">
          <div>
            <h3>Revenue Trend</h3>
            <p>Paid subscription collections across tenants</p>
          </div>
          <span className="chart-badge">Last {months} mo</span>
        </div>

        {hasRevenueData ? (
          <div className="chart-canvas">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={revenueChart} margin={{ top: 8, right: 10, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#4f46e5" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" vertical={false} />
                <XAxis dataKey="month" stroke="var(--text-muted)" fontSize={12} tickLine={false} />
                <YAxis
                  stroke="var(--text-muted)"
                  fontSize={12}
                  tickLine={false}
                  tickFormatter={formatCurrencyShort}
                />
                <Tooltip
                  contentStyle={tooltipStyle}
                  formatter={(value) => [`₹${Number(value).toLocaleString('en-IN')}`, 'Revenue']}
                />
                <Area
                  type="monotone"
                  dataKey="revenue"
                  stroke="#4f46e5"
                  strokeWidth={2.5}
                  fill="url(#revGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <div className="chart-empty">
            <strong>No paid revenue recorded yet</strong>
            <span>Paid invoices will populate this trend automatically.</span>
          </div>
        )}
      </div>

      {/* Organization Growth Chart */}
      <div className="chart-card">
        <div className="chart-card-header">
          <div>
            <h3>Organization Growth</h3>
            <p>New tenant signups vs. total active base</p>
          </div>
          <span className="chart-badge">Last {months} mo</span>
        </div>

        {hasOrgGrowthData ? (
          <div className="chart-canvas">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={organizationGrowthChart}
                margin={{ top: 8, right: 10, left: 0, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" vertical={false} />
                <XAxis dataKey="month" stroke="var(--text-muted)" fontSize={12} tickLine={false} />
                <YAxis stroke="var(--text-muted)" fontSize={12} tickLine={false} allowDecimals={false} />
                <Tooltip contentStyle={tooltipStyle} />
                <Legend wrapperStyle={{ fontSize: '0.8rem' }} />
                <Bar dataKey="newOrgs" name="New Orgs" fill="#0d9488" radius={[6, 6, 0, 0]} />
                <Bar dataKey="totalOrgs" name="Total Orgs" fill="#6366f1" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <div className="chart-empty">
            <strong>No organizations registered yet</strong>
            <span>Create or register an organization to see growth metrics.</span>
          </div>
        )}
      </div>

      {/* Attendance Analytics */}
      <div className="chart-card span-2">
        <div className="chart-card-header">
          <div>
            <h3>Attendance Analytics</h3>
            <p>Cross-organization daily attendance status breakdown</p>
          </div>
          <span className="chart-badge">Last {days} days</span>
        </div>

        {hasAttendanceData ? (
          <div className="chart-canvas">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={attendanceAnalytics}
                margin={{ top: 8, right: 10, left: 0, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" vertical={false} />
                <XAxis dataKey="day" stroke="var(--text-muted)" fontSize={12} tickLine={false} />
                <YAxis stroke="var(--text-muted)" fontSize={12} tickLine={false} allowDecimals={false} />
                <Tooltip contentStyle={tooltipStyle} />
                <Legend wrapperStyle={{ fontSize: '0.8rem' }} />
                <Bar dataKey="present" name="Present" stackId="a" fill="#10b981" />
                <Bar dataKey="late" name="Late" stackId="a" fill="#f59e0b" />
                <Bar dataKey="onLeave" name="On Leave" stackId="a" fill="#0ea5e9" />
                <Bar dataKey="absent" name="Absent" stackId="a" fill="#ef4444" radius={[5, 5, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <div className="chart-empty">
            <strong>No attendance logs recorded in the last {days} days</strong>
            <span>As employees check in across organizations, daily patterns will appear here.</span>
          </div>
        )}
      </div>
    </section>
  );
};

export default Charts;
