import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Building2,
  UserCog,
  Users,
  Layers,
  CreditCard,
  BarChart3,
  Bell,
  LifeBuoy,
  ShieldCheck,
  History,
  Settings,
  UserCircle,
  LogOut,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import '../CSS/Sidebar.css';

const NAV_GROUPS = [
  {
    title: 'Core',
    items: [
      { to: '/superadmin/dashboard', label: 'Dashboard', icon: LayoutDashboard },
      { to: '/superadmin/organizations', label: 'Schools Bio-Data', icon: Building2 },
      { to: '/superadmin/admins', label: 'Admin Management', icon: UserCog },
      { to: '/superadmin/teachers', label: 'Teacher Management', icon: Users },
    ],
  },
  {
    title: 'Revenue & Insights',
    items: [
      { to: '/superadmin/plans', label: 'Subscription Plans', icon: Layers },
      { to: '/superadmin/payments', label: 'Payments & Billing', icon: CreditCard },
      { to: '/superadmin/reports', label: 'Reports & Analytics', icon: BarChart3 },
    ],
  },
  {
    title: 'Operations',
    items: [
      { to: '/superadmin/notifications', label: 'Notifications', icon: Bell },
      { to: '/superadmin/support', label: 'Support & Complaints', icon: LifeBuoy },
      { to: '/superadmin/roles', label: 'Roles & Permissions', icon: ShieldCheck },
    ],
  },
  {
    title: 'System',
    items: [
      { to: '/superadmin/settings', label: 'System Settings', icon: Settings },
      { to: '/superadmin/profile', label: 'My Profile', icon: UserCircle },
    ],
  },
];

const Sidebar = ({ collapsed, mobileOpen, onCloseMobile }) => {
  const { logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  return (
    <>
      <div
        className={`sa-sidebar-backdrop ${mobileOpen ? 'visible' : ''}`}
        onClick={onCloseMobile}
        aria-hidden="true"
      />

      <aside
        className={`sa-sidebar ${collapsed ? 'collapsed' : ''} ${mobileOpen ? 'mobile-open' : ''}`}
        aria-label="Super Admin Navigation"
      >
        <div className="sa-sidebar-header">
          <div className="sa-sidebar-brand">
            <div className="sa-sidebar-logo" style={{ overflow: 'hidden', padding: 0, background: '#0f172a' }}>
              <img
                src="/academexcellence-logo.jpg"
                alt="AcademeXcellence"
                style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
              />
            </div>
            <div className="sa-sidebar-brand-text">
              <strong>AcademeXcellence</strong>
              <span>Super Admin</span>
            </div>
          </div>

          <button
            type="button"
            className="sa-sidebar-close-mobile"
            onClick={onCloseMobile}
            aria-label="Close sidebar"
          >
            <X size={18} />
          </button>
        </div>

        <nav className="sa-sidebar-nav">
          {NAV_GROUPS.map((group) => (
            <div key={group.title}>
              <div className="sa-sidebar-section-label">{group.title}</div>
              {group.items.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    title={collapsed ? item.label : undefined}
                    onClick={onCloseMobile}
                    className={({ isActive }) =>
                      `sa-sidebar-item ${isActive ? 'active' : ''}`
                    }
                  >
                    <Icon size={18} />
                    <span className="sa-sidebar-label">{item.label}</span>
                  </NavLink>
                );
              })}
            </div>
          ))}
        </nav>

        <div className="sa-sidebar-footer">
          <button
            type="button"
            className="sa-sidebar-item sa-sidebar-logout"
            onClick={handleLogout}
            title={collapsed ? 'Logout' : undefined}
          >
            <LogOut size={18} />
            <span className="sa-sidebar-label">Logout</span>
          </button>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
