import React from 'react';
import { Outlet, useNavigate } from 'react-router-dom';
import { UserCheck, LogOut, Moon, Sun } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import './CSS/EmployeeLayout.css';

const EmployeeLayout = () => {
  const { user, organization, logout, theme, toggleTheme } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  return (
    <div className="emp-layout-shell">
      <header className="emp-layout-topbar">
        <div className="emp-layout-brand">
          <UserCheck size={20} color="#4f46e5" />
          <span>Employee Portal</span>
        </div>
        <div className="emp-layout-actions">
          <button type="button" className="emp-layout-btn" onClick={toggleTheme}>
            {theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
          </button>
          <button type="button" className="emp-layout-btn danger" onClick={handleLogout}>
            <LogOut size={15} />
            <span>Logout</span>
          </button>
        </div>
      </header>

      <main className="emp-layout-content">
        <div className="emp-auth-card">
          <span className="emp-auth-badge">EMPLOYEE • Authenticated</span>
          <h2>Welcome, {user?.name}</h2>
          <p>
            Organization: <strong>{organization?.companyName || 'Assigned Tenant'}</strong>
          </p>
          <Outlet />
        </div>
      </main>
    </div>
  );
};

export default EmployeeLayout;
