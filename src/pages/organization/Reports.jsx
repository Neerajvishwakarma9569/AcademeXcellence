import React, { useCallback, useEffect, useState } from 'react';
import { FileSpreadsheet, FileText, FileDown } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import Loader from '../../components/common/Loader';
import './CSS/Reports.css';

const ORG_REPORTS = [
  { key: 'daily-attendance', label: 'Daily Attendance' },
  { key: 'monthly-attendance', label: 'Monthly Attendance' },
  { key: 'employee-wise', label: 'Teacher-wise' },
  { key: 'department-wise', label: 'Class-wise' },
  { key: 'late-arrival', label: 'Late Arrival' },
  { key: 'absent-employees', label: 'Absent Teachers' },
  { key: 'leave-report', label: 'Leave Report' },
  { key: 'working-hours', label: 'Working Hours' },
];

const Reports = ({ initialMode = 'reports' }) => {
  const { api } = useAuth();
  const [mode, setMode] = useState(initialMode);
  const [selectedType, setSelectedType] = useState('daily-attendance');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [payrollMonth, setPayrollMonth] = useState(() => new Date().toISOString().slice(0, 7));

  const [report, setReport] = useState(null);
  const [payroll, setPayroll] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setMode(initialMode);
  }, [initialMode]);

  const fetchReport = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      if (mode === 'payroll') {
        const { data } = await api.get(`/reports/org/payroll?month=${payrollMonth}`);
        if (data.success) setPayroll(data.data || []);
      } else {
        const params = new URLSearchParams();
        if (fromDate) params.set('from', fromDate);
        if (toDate) params.set('to', toDate);
        const qs = params.toString();
        const { data } = await api.get(`/reports/org/${selectedType}${qs ? `?${qs}` : ''}`);
        if (data.success) setReport(data.report);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load data.');
    } finally {
      setLoading(false);
    }
  }, [api, mode, selectedType, fromDate, toDate, payrollMonth]);

  useEffect(() => {
    fetchReport();
  }, [fetchReport]);

  const handleExport = async (format) => {
    try {
      const params = new URLSearchParams({ format });
      if (fromDate) params.set('from', fromDate);
      if (toDate) params.set('to', toDate);
      const res = await api.get(`/reports/org/${selectedType}/export?${params.toString()}`, {
        responseType: 'blob',
      });
      const ext = format === 'pdf' ? 'pdf' : format === 'csv' ? 'csv' : 'xlsx';
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const a = document.createElement('a');
      a.href = url;
      a.download = `${selectedType}.${ext}`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } catch {
      setError(`Failed to export ${format.toUpperCase()}.`);
    }
  };

  const downloadSlip = async (emp) => {
    try {
      const res = await api.get(`/reports/org/payroll/${emp.employeeId}/slip?month=${payrollMonth}`, {
        responseType: 'blob',
      });
      const url = window.URL.createObjectURL(new Blob([res.data], { type: 'application/pdf' }));
      const a = document.createElement('a');
      a.href = url;
      a.download = `salary-slip-${emp.employeeCode}-${payrollMonth}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } catch {
      setError('Failed to download salary slip PDF.');
    }
  };

  return (
    <div className="org-rep-page">
      <header className="org-rep-head">
        <div>
          <h1>{mode === 'payroll' ? 'Salary & Payroll' : 'Reports & Analytics'}</h1>
          <p>
            {mode === 'payroll'
              ? 'Permission-restricted monthly payroll calculation with PDF salary slips.'
              : 'Generate workforce reports and export to Excel, PDF, or CSV.'}
          </p>
        </div>

        <div className="org-rep-actions">
          <button
            type="button"
            className="org-rep-btn"
            onClick={() => setMode(mode === 'payroll' ? 'reports' : 'payroll')}
          >
            {mode === 'payroll' ? 'Switch to Reports' : 'Open Payroll'}
          </button>

          {mode === 'reports' && (
            <>
              <button type="button" className="org-rep-btn excel" onClick={() => handleExport('excel')}>
                <FileSpreadsheet size={15} /> Excel
              </button>
              <button type="button" className="org-rep-btn pdf" onClick={() => handleExport('pdf')}>
                <FileText size={15} /> PDF
              </button>
              <button type="button" className="org-rep-btn" onClick={() => handleExport('csv')}>
                <FileDown size={15} /> CSV
              </button>
            </>
          )}
        </div>
      </header>

      {error && <div className="org-rep-error">{error}</div>}

      {mode === 'reports' ? (
        <>
          <div className="org-rep-tabs">
            {ORG_REPORTS.map((r) => (
              <button
                key={r.key}
                type="button"
                className={`org-rep-tab ${selectedType === r.key ? 'active' : ''}`}
                onClick={() => setSelectedType(r.key)}
              >
                {r.label}
              </button>
            ))}
          </div>

          <section className="org-rep-card">
            <div className="org-rep-toolbar">
              <h3 style={{ margin: 0 }}>{report?.title || 'Report Preview'}</h3>
              <div className="org-rep-actions">
                <input type="date" className="org-rep-input" value={fromDate} onChange={(e) => setFromDate(e.target.value)} />
                <input type="date" className="org-rep-input" value={toDate} onChange={(e) => setToDate(e.target.value)} />
                <button type="button" className="org-rep-btn" onClick={fetchReport}>Apply</button>
              </div>
            </div>

            {loading ? (
              <Loader label="Generating report..." />
            ) : !report?.rows?.length ? (
              <div className="org-rep-empty">No records available for this report window.</div>
            ) : (
              <div className="org-rep-table-wrap">
                <table className="org-rep-table">
                  <thead>
                    <tr>
                      {report.columns.map((c) => <th key={c.key}>{c.header}</th>)}
                    </tr>
                  </thead>
                  <tbody>
                    {report.rows.map((row, idx) => (
                      <tr key={idx}>
                        {report.columns.map((c) => <td key={c.key}>{String(row[c.key] ?? '—')}</td>)}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      ) : (
        <section className="org-rep-card">
          <div className="org-rep-toolbar">
            <h3 style={{ margin: 0 }}>Monthly Payroll Summary</h3>
            <input
              type="month"
              className="org-rep-input"
              value={payrollMonth}
              onChange={(e) => setPayrollMonth(e.target.value)}
            />
          </div>

          {loading ? (
            <Loader label="Calculating monthly payroll..." />
          ) : payroll.length === 0 ? (
            <div className="org-rep-empty">No employees found for payroll calculation.</div>
          ) : (
            <div className="org-rep-table-wrap">
              <table className="org-rep-table">
                <thead>
                  <tr>
                    <th>Employee</th>
                    <th>Base Salary</th>
                    <th>Worked Days</th>
                    <th>Unpaid Deduction</th>
                    <th>Overtime</th>
                    <th>Net Pay</th>
                    <th>Slip</th>
                  </tr>
                </thead>
                <tbody>
                  {payroll.map((p) => (
                    <tr key={p.employeeId}>
                      <td>
                        <strong>{p.name}</strong>
                        <div style={{ fontSize: '0.73rem', color: 'var(--text-muted)' }}>{p.employeeCode}</div>
                      </td>
                      <td>₹{p.baseSalary.toLocaleString('en-IN')}</td>
                      <td>{p.workedDays} / {p.daysInMonth}</td>
                      <td style={{ color: 'var(--color-danger)' }}>-₹{p.unpaidDeduction.toLocaleString('en-IN')}</td>
                      <td style={{ color: 'var(--color-success)' }}>+₹{p.overtimePay.toLocaleString('en-IN')} ({p.overtimeHours}h)</td>
                      <td><strong>₹{p.netPay.toLocaleString('en-IN')}</strong></td>
                      <td>
                        <button type="button" className="org-rep-btn" onClick={() => downloadSlip(p)}>
                          <FileDown size={14} /> PDF Slip
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}
    </div>
  );
};

export default Reports;
