import React from 'react';
import '../CSS/EmployeesCard.css';

const EmployeeCard = ({ employee, onViewProfile, onToggleStatus }) => {
  const initials = (employee.name || 'EM')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <article className="emp-card">
      <div className="emp-card-top">
        <div className="emp-card-avatar">{initials}</div>
        <div className="emp-card-identity">
          <strong>{employee.name}</strong>
          <span>{employee.employeeCode}</span>
        </div>
        <span className={`emp-status-pill ${employee.status}`}>{employee.status}</span>
      </div>

      <div className="emp-card-meta">
        <span>{employee.email}</span>
        <span>Designation: {employee.designation || 'Staff'}</span>
        <span>Org: {employee.organizationId?.companyName || '—'}</span>
      </div>

      <div className="emp-card-footer">
        <button type="button" className="emp-card-btn" onClick={() => onViewProfile?.(employee)}>
          Profile
        </button>
        <button type="button" className="emp-card-btn" onClick={() => onToggleStatus?.(employee)}>
          {employee.status === 'active' ? 'Deactivate' : 'Activate'}
        </button>
      </div>
    </article>
  );
};

export default EmployeeCard;
