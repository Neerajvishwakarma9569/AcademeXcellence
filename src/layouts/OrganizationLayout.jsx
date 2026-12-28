import React, { useEffect, useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  School,
  CalendarCheck2,
  CalendarOff,
  Clock,
  CalendarDays,
  BarChart3,
  Wallet,
  Bell,
  UserCog,
  Building2,
  IndianRupee,
  UserPlus,
  Settings,
  LogOut,
  Menu,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import Header from '../components/common/Header';
import './CSS/OrganizationLayout.css';

const ORG_NAV = [
  {
    group: 'School & Classes',
    items: [
      { to: '/organization/dashboard', label: 'Dashboard', icon: LayoutDashboard },
      { to: '/organization/departments', label: 'Classes (LKG–12)', icon: School },
      { to: '/organization/admissions', label: 'Admissions', icon: UserPlus },
      { to: '/organization/parents', label: 'Parent Accounts', icon: Users },
      { to: '/organization/fees', label: 'Fees Management', icon: IndianRupee },
      { to: '/organization/teachers', label: 'Teachers', icon: Users },
      { to: '/organization/teacher-attendance', label: 'Teacher Attendance', icon: CalendarCheck2 },
      { to: '/organization/attendance', label: 'Staff Attendance Logs', icon: CalendarCheck2 },
      { to: '/organization/leaves', label: 'Leave Management', icon: CalendarOff },
    ],
  },
  {
    group: 'Scheduling',
    items: [
      { to: '/organization/shifts', label: 'Shift Management', icon: Clock },
      { to: '/organization/holidays', label: 'Holiday Management', icon: CalendarDays },
      { to: '/organization/reports', label: 'Reports & Analytics', icon: BarChart3 },
      { to: '/organization/payroll', label: 'Payroll', icon: Wallet },
    ],
  },
  {
    group: 'Administration',
    items: [
      { to: '/organization/notifications', label: 'Notifications', icon: Bell },
      { to: '/organization/users', label: 'Subjects & Accounts', icon: UserCog },
      { to: '/organization/company-profile', label: 'School Profile', icon: Building2 },
      { to: '/organization/settings', label: 'Settings', icon: Settings },
    ],
  },
];

const OrganizationLayout = () => {
  const { organization, logout } = useAuth();
  const navigate = useNavigate();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    if (!mobileOpen) return undefined;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [mobileOpen]);

  const handleToggle = () => {
    if (window.innerWidth <= 1024) setMobileOpen((p) => !p);
    else setCollapsed((p) => !p);
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  return (
    <div className={`org-shell ${collapsed ? 'collapsed' : ''}`}>
      <div
        className={`org-backdrop ${mobileOpen ? 'visible' : ''}`}
        onClick={() => setMobileOpen(false)}
      />

      <aside className={`org-sidebar ${collapsed ? 'collapsed' : ''} ${mobileOpen ? 'mobile-open' : ''}`}>
        <div className="org-sb-head">
          <div className="org-sb-brand">
            <div className="org-sb-logo" style={{ overflow: 'hidden', padding: 0, background: '#0f172a' }}>
              <img
                src="/academexcellence-logo.jpg"
                alt="AcademeXcellence"
                style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
              />
            </div>
            <div className="org-sb-text">
              <strong>{organization?.companyName || 'AcademeXcellence'}</strong>
              <span>Organization Admin</span>
            </div>
          </div>
          <button
            type="button"
            className="org-sb-close"
            onClick={() => setMobileOpen(false)}
            aria-label="Close sidebar"
          >
            <X size={18} />
          </button>
        </div>

        <nav className="org-sb-nav">
          {ORG_NAV.map((section) => (
            <div key={section.group}>
              <div className="org-sb-group">{section.group}</div>
              {section.items.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    title={collapsed ? item.label : undefined}
                    onClick={() => setMobileOpen(false)}
                    className={({ isActive }) => `org-sb-link ${isActive ? 'active' : ''}`}
                  >
                    <Icon size={18} />
                    <span className="org-sb-label">{item.label}</span>
                  </NavLink>
                );
              })}
            </div>
          ))}
        </nav>

        <div className="org-sb-foot">
          <button
            type="button"
            className="org-sb-link logout"
            onClick={handleLogout}
            title={collapsed ? 'Logout' : undefined}
          >
            <LogOut size={18} />
            <span className="org-sb-label">Logout</span>
          </button>
        </div>
      </aside>

      <div className="org-main">
        <Header
          onToggleSidebar={handleToggle}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
        />

        <main className="org-content">
          <Outlet context={{ searchQuery, setSearchQuery }} />
        </main>

        <nav className="org-bottom-nav" aria-label="Admin mobile navigation">
          <NavLink to="/organization/dashboard" className={({ isActive }) => `org-bn-item ${isActive ? 'active' : ''}`}>
            <LayoutDashboard size={19} />
            <span>Home</span>
          </NavLink>
          <NavLink to="/organization/departments" className={({ isActive }) => `org-bn-item ${isActive ? 'active' : ''}`}>
            <School size={19} />
            <span>Classes</span>
          </NavLink>
          <NavLink to="/organization/fees" className={({ isActive }) => `org-bn-item ${isActive ? 'active' : ''}`}>
            <IndianRupee size={19} />
            <span>Fees</span>
          </NavLink>
          <NavLink to="/organization/teachers" className={({ isActive }) => `org-bn-item ${isActive ? 'active' : ''}`}>
            <Users size={19} />
            <span>Teachers</span>
          </NavLink>
          <button
            type="button"
            className={`org-bn-item ${mobileOpen ? 'active' : ''}`}
            onClick={() => setMobileOpen(true)}
            aria-label="Open menu"
          >
            <Menu size={19} />
            <span>More</span>
          </button>
        </nav>
      </div>
    </div>
  );
};

export default OrganizationLayout;
