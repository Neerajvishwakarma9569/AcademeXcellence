import React, { useEffect, useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { LayoutDashboard, Building2, GraduationCap, BarChart3, Menu } from 'lucide-react';
import Sidebar from '../components/common/Sidebar';
import Navbar from '../components/common/Navbar';
import './CSS/SuperAdminLayout.css';

const SuperAdminLayout = () => {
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

  const handleToggleSidebar = () => {
    if (window.innerWidth <= 1024) {
      setMobileOpen((prev) => !prev);
    } else {
      setCollapsed((prev) => !prev);
    }
  };

  return (
    <div className={`sa-layout-shell ${collapsed ? 'sidebar-collapsed' : ''}`}>
      <Sidebar
        collapsed={collapsed}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />

      <div className="sa-layout-main">
        <Navbar
          onToggleSidebar={handleToggleSidebar}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
        />

        <main className="sa-layout-content">
          <Outlet context={{ searchQuery, setSearchQuery }} />
        </main>

        <nav className="sa-bottom-nav" aria-label="Super Admin mobile navigation">
          <NavLink to="/superadmin/dashboard" className={({ isActive }) => `sa-bn-item ${isActive ? 'active' : ''}`}>
            <LayoutDashboard size={19} />
            <span>Home</span>
          </NavLink>
          <NavLink to="/superadmin/organizations" className={({ isActive }) => `sa-bn-item ${isActive ? 'active' : ''}`}>
            <Building2 size={19} />
            <span>Schools</span>
          </NavLink>
          <NavLink to="/superadmin/teachers" className={({ isActive }) => `sa-bn-item ${isActive ? 'active' : ''}`}>
            <GraduationCap size={19} />
            <span>Teachers</span>
          </NavLink>
          <NavLink to="/superadmin/reports" className={({ isActive }) => `sa-bn-item ${isActive ? 'active' : ''}`}>
            <BarChart3 size={19} />
            <span>Reports</span>
          </NavLink>
          <button
            type="button"
            className={`sa-bn-item ${mobileOpen ? 'active' : ''}`}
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

export default SuperAdminLayout;
