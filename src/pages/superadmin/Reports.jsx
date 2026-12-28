import React, { useCallback, useEffect, useState } from 'react';
import {
  FileSpreadsheet,
  FileText,
  RefreshCw,
  Bell,
  BellRing,
  Building2,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Search,
  Send,
  X,
  CalendarClock,
  ShieldAlert,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import Loader from '../../components/common/Loader';
import './CSS/Reports.css';

const REPORT_OPTIONS = [
  { key: 'subscription-expiry', label: 'Organizations & Plan Expiry' },
  { key: 'org-employees', label: 'Org-wise Employees' },
  { key: 'monthly-attendance', label: 'Monthly Attendance' },
  { key: 'org-growth', label: 'Organization Growth' },
  { key: 'subscription-revenue', label: 'Subscription Revenue' },
  { key: 'payment-history', label: 'Payment History' },
  { key: 'employee-usage', label: 'Employee Usage' },
];

const STATE_LABELS = {
  expired: 'Expired',
  expiring_soon: 'Expiring Soon',
  active: 'Active',
  cancelled: 'Cancelled',
  no_plan: 'No Plan',
};

const Reports = () => {
  const { api } = useAuth();

  const [selectedType, setSelectedType] = useState('subscription-expiry');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [report, setReport] = useState(null);

  // Rich org subscriptions state
  const [orgSubSummary, setOrgSubSummary] = useState({
    totalOrganizations: 0,
    withActivePlan: 0,
    expiringSoon: 0,
    expired: 0,
    noPlan: 0,
    daysThreshold: 30,
  });
  const [orgSubRows, setOrgSubRows] = useState([]);
  const [subSearch, setSubSearch] = useState('');
  const [subStateFilter, setSubStateFilter] = useState('');
  const [daysThreshold, setDaysThreshold] = useState(30);
  const [previewOrg, setPreviewOrg] = useState(null);
  const [sendingNotif, setSendingNotif] = useState(false);

  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState('');
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const buildQuery = useCallback(() => {
    const params = new URLSearchParams();
    if (fromDate) params.set('from', fromDate);
    if (toDate) params.set('to', toDate);
    return params.toString();
  }, [fromDate, toDate]);

  const fetchOrgSubscriptions = useCallback(async () => {
    const { data } = await api.get(`/reports/org-subscriptions?daysThreshold=${daysThreshold}`);
    if (data.success) {
      setOrgSubSummary(data.summary);
      setOrgSubRows(data.rows || []);
    }
  }, [api, daysThreshold]);

  const fetchReport = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      if (selectedType === 'subscription-expiry') {
        await fetchOrgSubscriptions();
      } else {
        const qs = buildQuery();
        const url = `/reports/${selectedType}${qs ? `?${qs}` : ''}`;
        const [{ data }] = await Promise.all([
          api.get(url),
          fetchOrgSubscriptions().catch(() => {}),
        ]);
        if (data.success) setReport(data.report);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load report.');
    } finally {
      setLoading(false);
    }
  }, [api, selectedType, buildQuery, fetchOrgSubscriptions]);

  useEffect(() => {
    fetchReport();
  }, [fetchReport]);

  const handleExport = async (format) => {
    setExporting(format);
    setError('');
    try {
      const params = new URLSearchParams({ format });
      if (fromDate) params.set('from', fromDate);
      if (toDate) params.set('to', toDate);

      const response = await api.get(`/reports/${selectedType}/export?${params.toString()}`, {
        responseType: 'blob',
      });

      const mime =
        format === 'pdf'
          ? 'application/pdf'
          : 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
      const ext = format === 'pdf' ? 'pdf' : 'xlsx';
      const blob = new Blob([response.data], { type: mime });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${selectedType}-report.${ext}`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } catch {
      setError(`Failed to export ${format.toUpperCase()} report.`);
    } finally {
      setExporting('');
    }
  };

  const handleSendSingleAlert = async (orgRow) => {
    setSendingNotif(true);
    setError('');
    setSuccessMsg('');
    try {
      const { data } = await api.post('/reports/org-subscriptions/notify', {
        organizationId: orgRow._id,
        daysThreshold,
      });
      setSuccessMsg(data.message);
      setPreviewOrg(null);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to send notification.');
    } finally {
      setSendingNotif(false);
    }
  };

  const handleNotifyAllExpiring = async () => {
    const count = orgSubSummary.expiringSoon + orgSubSummary.expired;
    if (count === 0) {
      setSuccessMsg(`No organizations are expired or expiring within ${daysThreshold} day(s).`);
      return;
    }
    const ok = window.confirm(
      `Send expiry reminder notifications (with full plan details) to all ${count} expiring/expired organization(s)?`
    );
    if (!ok) return;

    setSendingNotif(true);
    setError('');
    setSuccessMsg('');
    try {
      const { data } = await api.post('/reports/org-subscriptions/notify', {
        notifyAllExpiring: true,
        daysThreshold,
      });
      setSuccessMsg(data.message);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to send bulk expiry notifications.');
    } finally {
      setSendingNotif(false);
    }
  };

  const filteredOrgSubs = orgSubRows.filter((row) => {
    if (subStateFilter && row.expiryState !== subStateFilter) return false;
    const q = subSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      String(row.companyName || '').toLowerCase().includes(q) ||
      String(row.organizationId || '').toLowerCase().includes(q) ||
      String(row.companyEmail || '').toLowerCase().includes(q) ||
      String(row.planName || '').toLowerCase().includes(q)
    );
  });

  const alertTargetCount = orgSubSummary.expiringSoon + orgSubSummary.expired;

  return (
    <div className="reports-page">
      <header className="reports-header">
        <div>
          <h1>Reports &amp; Analytics</h1>
          <p>
            Track total organizations, subscription plans, exact expiry dates, and send
            detailed plan-expiry notifications directly to each organization.
          </p>
        </div>

        <div className="reports-export-actions">
          <button
            type="button"
            className="reports-btn notify"
            disabled={sendingNotif || alertTargetCount === 0}
            onClick={handleNotifyAllExpiring}
          >
            <BellRing size={16} />
            <span>
              {sendingNotif
                ? 'Sending...'
                : `Notify Expiring (${alertTargetCount})`}
            </span>
          </button>
          <button
            type="button"
            className="reports-btn excel"
            disabled={Boolean(exporting)}
            onClick={() => handleExport('excel')}
          >
            <FileSpreadsheet size={16} />
            <span>{exporting === 'excel' ? 'Exporting...' : 'Export Excel'}</span>
          </button>
          <button
            type="button"
            className="reports-btn pdf"
            disabled={Boolean(exporting)}
            onClick={() => handleExport('pdf')}
          >
            <FileText size={16} />
            <span>{exporting === 'pdf' ? 'Exporting...' : 'Export PDF'}</span>
          </button>
        </div>
      </header>

      {/* Platform Organization & Plan Expiry KPI Summary */}
      <section className="rep-kpi-grid">
        <div className="rep-kpi">
          <div className="rep-kpi-ico indigo"><Building2 size={19} /></div>
          <div>
            <span>Total Organizations</span>
            <strong>{orgSubSummary.totalOrganizations}</strong>
            <small>Registered schools / orgs</small>
          </div>
        </div>
        <div className="rep-kpi">
          <div className="rep-kpi-ico green"><CheckCircle2 size={19} /></div>
          <div>
            <span>Active Subscriptions</span>
            <strong>{orgSubSummary.withActivePlan}</strong>
            <small>Valid plans running</small>
          </div>
        </div>
        <div className="rep-kpi warn">
          <div className="rep-kpi-ico amber"><AlertTriangle size={19} /></div>
          <div>
            <span>Expiring Soon (≤ {daysThreshold}d)</span>
            <strong>{orgSubSummary.expiringSoon}</strong>
            <small>Send reminder alert</small>
          </div>
        </div>
        <div className="rep-kpi danger">
          <div className="rep-kpi-ico red"><XCircle size={19} /></div>
          <div>
            <span>Expired Plans</span>
            <strong>{orgSubSummary.expired}</strong>
            <small>Immediate renewal needed</small>
          </div>
        </div>
        <div className="rep-kpi">
          <div className="rep-kpi-ico slate"><CalendarClock size={19} /></div>
          <div>
            <span>No Plan / Cancelled</span>
            <strong>{orgSubSummary.noPlan}</strong>
            <small>Assign a subscription plan</small>
          </div>
        </div>
      </section>

      {successMsg && (
        <div className="reports-success" role="status">
          <span>{successMsg}</span>
          <button type="button" onClick={() => setSuccessMsg('')}>×</button>
        </div>
      )}

      {error && <div className="reports-error">{error}</div>}

      <section className="reports-tabs" role="tablist">
        {REPORT_OPTIONS.map((opt) => (
          <button
            key={opt.key}
            type="button"
            role="tab"
            aria-selected={selectedType === opt.key}
            className={`reports-tab ${selectedType === opt.key ? 'active' : ''}`}
            onClick={() => setSelectedType(opt.key)}
          >
            {opt.label}
          </button>
        ))}
      </section>

      {/* SPECIAL RICH VIEW: ORGANIZATIONS & SUBSCRIPTION EXPIRY */}
      {selectedType === 'subscription-expiry' ? (
        <section className="reports-card">
          <div className="reports-toolbar">
            <div>
              <h3 style={{ margin: '0 0 3px' }}>Organizations, Plans &amp; Expiry Dates</h3>
              <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                Showing {filteredOrgSubs.length} of {orgSubRows.length} organization(s)
              </span>
            </div>

            <div className="rep-sub-filters">
              <div className="rep-search-wrap">
                <Search size={15} />
                <input
                  type="text"
                  value={subSearch}
                  onChange={(e) => setSubSearch(e.target.value)}
                  placeholder="Search org name, ID, email or plan..."
                />
              </div>

              <select
                className="rep-select"
                value={subStateFilter}
                onChange={(e) => setSubStateFilter(e.target.value)}
              >
                <option value="">All Statuses</option>
                <option value="expired">Expired</option>
                <option value="expiring_soon">Expiring Soon</option>
                <option value="active">Active</option>
                <option value="no_plan">No Plan</option>
                <option value="cancelled">Cancelled</option>
              </select>

              <select
                className="rep-select"
                value={daysThreshold}
                onChange={(e) => setDaysThreshold(Number(e.target.value))}
                title="Expiring soon window"
              >
                <option value={7}>Alert window: 7 days</option>
                <option value={15}>Alert window: 15 days</option>
                <option value={30}>Alert window: 30 days</option>
                <option value={60}>Alert window: 60 days</option>
              </select>

              <button type="button" className="reports-btn" onClick={fetchReport}>
                <RefreshCw size={15} />
                <span>Refresh</span>
              </button>
            </div>
          </div>

          {loading ? (
            <Loader label="Loading organization subscriptions..." />
          ) : filteredOrgSubs.length === 0 ? (
            <div className="reports-empty">
              No organizations match the current filter.
            </div>
          ) : (
            <div className="reports-table-wrap">
              <table className="reports-table">
                <thead>
                  <tr>
                    <th>Organization</th>
                    <th>Subscription Plan</th>
                    <th>Billing &amp; Price</th>
                    <th>Start Date</th>
                    <th>Expiry Date</th>
                    <th>Days Remaining</th>
                    <th>Status</th>
                    <th>Notify Org</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredOrgSubs.map((row) => {
                    const daysLabel =
                      row.daysRemaining === null
                        ? 'No expiry date'
                        : row.daysRemaining < 0
                        ? `Expired ${Math.abs(row.daysRemaining)}d ago`
                        : row.daysRemaining === 0
                        ? 'Expires TODAY'
                        : `${row.daysRemaining} day(s) left`;

                    return (
                      <tr key={row._id} className={`rep-row-${row.expiryState}`}>
                        <td>
                          <strong>{row.companyName}</strong>
                          <div className="rep-cell-sub">
                            ID: {row.organizationId || '—'}
                            {row.companyEmail ? ` • ${row.companyEmail}` : ''}
                          </div>
                        </td>
                        <td>
                          <strong>{row.planName}</strong>
                          <div className="rep-cell-sub">
                            Limit: {row.employeeLimit || '—'} staff
                          </div>
                        </td>
                        <td>
                          <strong>
                            ₹{Number(row.amount || 0).toLocaleString('en-IN')}
                          </strong>
                          <div className="rep-cell-sub" style={{ textTransform: 'capitalize' }}>
                            {row.hasSubscription ? row.billingCycle : '—'}
                            {row.autoRenew ? ' • Auto-renew' : ''}
                          </div>
                        </td>
                        <td>{row.startDateFormatted}</td>
                        <td>
                          <strong
                            className={
                              row.expiryState === 'expired'
                                ? 'rep-text-red'
                                : row.expiryState === 'expiring_soon'
                                ? 'rep-text-amber'
                                : ''
                            }
                          >
                            {row.endDateFormatted}
                          </strong>
                        </td>
                        <td>
                          <span className={`rep-days-pill ${row.expiryState}`}>
                            {daysLabel}
                          </span>
                        </td>
                        <td>
                          <span className={`rep-state-badge ${row.expiryState}`}>
                            {STATE_LABELS[row.expiryState] || row.expiryState}
                          </span>
                        </td>
                        <td>
                          <button
                            type="button"
                            className={`rep-notify-btn ${
                              row.expiryState === 'expired' || row.expiryState === 'expiring_soon'
                                ? 'urgent'
                                : ''
                            }`}
                            onClick={() => setPreviewOrg(row)}
                          >
                            <Bell size={13} />
                            <span>Send Alert</span>
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      ) : (
        /* OTHER 7 REPORTS */
        <section className="reports-card">
          <div className="reports-toolbar">
            <div>
              <h3 style={{ margin: '0 0 3px' }}>{report?.title || 'Loading report...'}</h3>
              <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                {report?.rows?.length ?? 0} row(s)
              </span>
            </div>

            <div className="reports-dates">
              <label className="reports-date-field">
                <span>From</span>
                <input
                  type="date"
                  value={fromDate}
                  onChange={(e) => setFromDate(e.target.value)}
                />
              </label>
              <label className="reports-date-field">
                <span>To</span>
                <input
                  type="date"
                  value={toDate}
                  onChange={(e) => setToDate(e.target.value)}
                />
              </label>
              <button type="button" className="reports-btn" onClick={fetchReport}>
                <RefreshCw size={15} />
                <span>Apply</span>
              </button>
            </div>
          </div>

          {loading ? (
            <Loader label="Generating report preview..." />
          ) : !report?.rows?.length ? (
            <div className="reports-empty">No records found for the selected report window.</div>
          ) : (
            <div className="reports-table-wrap">
              <table className="reports-table">
                <thead>
                  <tr>
                    {report.columns.map((col) => (
                      <th key={col.key}>{col.header}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {report.rows.map((row, idx) => (
                    <tr key={idx}>
                      {report.columns.map((col) => (
                        <td key={col.key}>{String(row[col.key] ?? '—')}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {/* NOTIFICATION PREVIEW MODAL (Shows ALL plan details going to the organization) */}
      {previewOrg && (
        <div className="rep-modal-bg" onClick={() => setPreviewOrg(null)}>
          <div className="rep-modal" onClick={(e) => e.stopPropagation()}>
            <div className="rep-modal-head">
              <div>
                <h2 style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <ShieldAlert size={20} /> Send Plan Expiry Notification
                </h2>
                <p>
                  This notification (with full plan details) will be delivered directly to{' '}
                  <strong>{previewOrg.companyName}</strong> Admin.
                </p>
              </div>
              <button
                type="button"
                className="rep-close-btn"
                onClick={() => setPreviewOrg(null)}
              >
                <X size={18} />
              </button>
            </div>

            <div className="rep-plan-preview">
              <div className="rep-prev-grid">
                <div><span>Organization</span><strong>{previewOrg.companyName}</strong></div>
                <div><span>Org ID</span><strong>{previewOrg.organizationId || '—'}</strong></div>
                <div><span>Plan Name</span><strong>{previewOrg.planName}</strong></div>
                <div>
                  <span>Billing &amp; Price</span>
                  <strong>
                    ₹{Number(previewOrg.amount || 0).toLocaleString('en-IN')} / {previewOrg.billingCycle}
                  </strong>
                </div>
                <div><span>Start Date</span><strong>{previewOrg.startDateFormatted}</strong></div>
                <div>
                  <span>Expiry Date</span>
                  <strong className={previewOrg.expiryState === 'expired' ? 'rep-text-red' : 'rep-text-amber'}>
                    {previewOrg.endDateFormatted}
                  </strong>
                </div>
                <div><span>Staff Limit</span><strong>{previewOrg.employeeLimit || 'Standard'}</strong></div>
                <div>
                  <span>Days Remaining</span>
                  <strong>
                    {previewOrg.daysRemaining === null
                      ? 'Not set'
                      : previewOrg.daysRemaining < 0
                      ? `Expired ${Math.abs(previewOrg.daysRemaining)} day(s) ago`
                      : `${previewOrg.daysRemaining} day(s)`}
                  </strong>
                </div>
                <div><span>Status</span><strong style={{ textTransform: 'uppercase' }}>{previewOrg.subscriptionStatus}</strong></div>
                <div><span>Auto-Renew</span><strong>{previewOrg.autoRenew ? 'Enabled' : 'Disabled'}</strong></div>
              </div>

              <div className="rep-features-box">
                <span>Included Plan Features sent in Notification:</span>
                {previewOrg.features?.length ? (
                  <ul>
                    {previewOrg.features.map((f, i) => (
                      <li key={i}>{f}</li>
                    ))}
                  </ul>
                ) : (
                  <p>Standard attendance &amp; school management access</p>
                )}
              </div>
            </div>

            <div className="rep-modal-foot">
              <button
                type="button"
                className="reports-btn"
                onClick={() => setPreviewOrg(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="reports-btn notify"
                disabled={sendingNotif}
                onClick={() => handleSendSingleAlert(previewOrg)}
              >
                <Send size={15} />
                <span>
                  {sendingNotif ? 'Sending...' : 'Send Notification to Organization'}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Reports;
