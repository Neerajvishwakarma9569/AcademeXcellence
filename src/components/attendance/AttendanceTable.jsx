import React from 'react';
import { CheckCircle2 } from 'lucide-react';
import '../CSS/AttendanceTable.css';

const formatTime = (iso) =>
  iso ? new Date(iso).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) : '—';

const formatDate = (iso) =>
  iso ? new Date(iso).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—';

const AttendanceTable = ({ records = [], isAdmin = true, onEdit, onApprove }) => {
  return (
    <div className="att-table-wrap">
      <table className="att-table">
        <thead>
          <tr>
            <th>Teacher</th>
            <th>Date</th>
            <th>Check-In</th>
            <th>Check-Out</th>
            <th>Hours</th>
            <th>Status</th>
            <th>Approval</th>
            {isAdmin && <th>Actions</th>}
          </tr>
        </thead>
        <tbody>
          {records.map((r) => (
            <tr key={r._id}>
              <td>
                <strong>{r.employeeId?.name || 'Teacher'}</strong>
                <span className="att-sub">{r.employeeId?.employeeCode || ''}</span>
              </td>
              <td>{formatDate(r.date)}</td>
              <td>{formatTime(r.checkIn)}</td>
              <td>
                {formatTime(r.checkOut)}
                {r.isEarlyLeave && (
                  <span className="att-sub" style={{ color: 'var(--color-warning)' }}>Early leave</span>
                )}
              </td>
              <td>
                {r.workMinutes ? `${Math.floor(r.workMinutes / 60)}h ${r.workMinutes % 60}m` : '—'}
              </td>
              <td>
                <span className={`att-pill ${r.status}`}>{r.status.replaceAll('_', ' ')}</span>
              </td>
              <td>
                {r.isApproved ? (
                  <span style={{ color: 'var(--color-success)', fontSize: '0.78rem', fontWeight: 600 }}>
                    Approved
                  </span>
                ) : (
                  <span style={{ color: 'var(--color-warning)', fontSize: '0.78rem', fontWeight: 600 }}>
                    Pending
                  </span>
                )}
              </td>
              {isAdmin && (
                <td>
                  <div style={{ display: 'flex', gap: 5 }}>
                    <button type="button" className="att-act-btn" onClick={() => onEdit?.(r)}>
                      Correct
                    </button>
                    {!r.isApproved && (
                      <button
                        type="button"
                        className="att-act-btn"
                        style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}
                        onClick={() => onApprove?.(r)}
                      >
                        <CheckCircle2 size={13} />
                        <span>Approve</span>
                      </button>
                    )}
                  </div>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default AttendanceTable;
