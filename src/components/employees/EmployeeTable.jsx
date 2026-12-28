import React from 'react';
import { Eye, UserCheck, UserX } from 'lucide-react';
import '../CSS/EmployeeTable.css';

const formatDate = (iso) =>
  iso
    ? new Date(iso).toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      })
    : '—';

const EmployeeTable = ({
  employees = [],
  showOrganization = true,
  onViewProfile,
  onToggleStatus,
}) => {
  return (
    <div className="emp-table-wrap">
      <table className="emp-table">
        <thead>
          <tr>
            <th>Employee</th>
            <th>Code</th>
            <th>Designation</th>
            {showOrganization && <th>Organization</th>}
            <th>Joined</th>
            <th>Status</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {employees.map((emp) => (
            <tr key={emp._id}>
              <td>
                <strong>{emp.name}</strong>
                <span className="emp-table-sub">{emp.email}</span>
              </td>
              <td>{emp.employeeCode}</td>
              <td>{emp.designation || 'Staff'}</td>
              {showOrganization && (
                <td>
                  <strong>{emp.organizationId?.companyName || '—'}</strong>
                  <span className="emp-table-sub">
                    {emp.organizationId?.organizationId || ''}
                  </span>
                </td>
              )}
              <td>{formatDate(emp.joiningDate)}</td>
              <td>
                <span className={`emp-status-pill ${emp.status}`}>{emp.status}</span>
              </td>
              <td>
                <div className="emp-table-actions">
                  <button
                    type="button"
                    className="emp-icon-btn"
                    title="View profile"
                    onClick={() => onViewProfile?.(emp)}
                  >
                    <Eye size={15} />
                  </button>
                  <button
                    type="button"
                    className={`emp-icon-btn ${emp.status === 'active' ? 'danger' : ''}`}
                    title={emp.status === 'active' ? 'Deactivate' : 'Activate'}
                    onClick={() => onToggleStatus?.(emp)}
                  >
                    {emp.status === 'active' ? <UserX size={15} /> : <UserCheck size={15} />}
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default EmployeeTable;
