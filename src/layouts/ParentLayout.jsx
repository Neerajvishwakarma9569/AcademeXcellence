import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  CalendarCheck,
  CalendarOff,
  Award,
  BookOpen,
  CreditCard,
  MessageSquare,
  Megaphone,
  Bell,
  Bus,
  ShieldCheck,
  UserCircle,
  Settings,
  LogOut,
  Menu,
  X,
  Moon,
  Sun,
  ChevronDown,
  GraduationCap,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import './CSS/ParentLayout.css';

const CHILD_STORAGE_KEY = 'attendflow_parent_child_id';

const PARENT_NAV = [
  {
    group: 'Overview',
    items: [
      { to: '/parent/dashboard', label: 'Dashboard', icon: LayoutDashboard },
      { to: '/parent/children', label: 'My Children', icon: Users },
    ],
  },
  {
    group: 'Academics',
    items: [
      { to: '/parent/attendance', label: 'Attendance', icon: CalendarCheck },
      { to: '/parent/leaves', label: 'Leave Requests', icon: CalendarOff },
      { to: '/parent/academics', label: 'Academic Performance', icon: Award },
      { to: '/parent/homework', label: 'Homework & Assignments', icon: BookOpen },
    ],
  },
  {
    group: 'School Services',
    items: [
      { to: '/parent/fees', label: 'Fees & Payments', icon: CreditCard },
      { to: '/parent/communication', label: 'Teacher Communication', icon: MessageSquare },
      { to: '/parent/announcements', label: 'School Announcements', icon: Megaphone },
      { to: '/parent/notifications', label: 'Notifications', icon: Bell },
      { to: '/parent/bus-tracking', label: 'Bus Tracking', icon: Bus },
      { to: '/parent/pickup', label: 'Authorized Pickup', icon: ShieldCheck },
    ],
  },
  {
    group: 'Account',
    items: [
      { to: '/parent/profile', label: 'My Profile', icon: UserCircle },
      { to: '/parent/settings', label: 'Settings', icon: Settings },
    ],
  },
];

const getInitials = (name = '') => {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return 'P';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
};

const ParentLayout = () => {
  const { api, user, organization, theme, toggleTheme, logout } = useAuth();
  const navigate = useNavigate();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [childMenuOpen, setChildMenuOpen] = useState(false);

  const [childrenList, setChildrenList] = useState([]);
  const [childrenLoading, setChildrenLoading] = useState(true);
  const [selectedChildId, setSelectedChildIdState] = useState(() => {
    try {
      return sessionStorage.getItem(CHILD_STORAGE_KEY) || '';
    } catch {
      return '';
    }
  });

  const profileRef = useRef(null);
  const childRef = useRef(null);

  const setSelectedChildId = useCallback((id) => {
    const val = id ? String(id) : '';
    setSelectedChildIdState(val);
    try {
      if (val) sessionStorage.setItem(CHILD_STORAGE_KEY, val);
      else sessionStorage.removeItem(CHILD_STORAGE_KEY);
    } catch {
      // Ignore storage access errors
    }
  }, []);

  const refreshChildren = useCallback(async () => {
    setChildrenLoading(true);
    try {
      const { data } = await api.get('/parent/children');
      const list = data?.data || [];
      setChildrenList(list);
      if (list.length > 0) {
        const currentExists = list.some((c) => String(c._id) === String(selectedChildId));
        if (!currentExists) {
          setSelectedChildId(list[0]._id);
        }
      } else {
        setSelectedChildId('');
      }
    } catch {
      setChildrenList([]);
    } finally {
      setChildrenLoading(false);
    }
  }, [api, selectedChildId, setSelectedChildId]);

  useEffect(() => {
    refreshChildren();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [api]);

  useEffect(() => {
    const onOutside = (e) => {
      if (profileRef.current && !profileRef.current.contains(e.target)) setProfileOpen(false);
      if (childRef.current && !childRef.current.contains(e.target)) setChildMenuOpen(false);
    };
    const onEsc = (e) => {
      if (e.key === 'Escape') {
        setProfileOpen(false);
        setChildMenuOpen(false);
        setMobileOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutside);
    document.addEventListener('keydown', onEsc);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      document.removeEventListener('keydown', onEsc);
    };
  }, []);

  useEffect(() => {
    if (!mobileOpen) return undefined;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [mobileOpen]);

  const selectedChild = useMemo(
    () => childrenList.find((c) => String(c._id) === String(selectedChildId)) || childrenList[0] || null,
    [childrenList, selectedChildId]
  );

  const handleToggleSidebar = () => {
    if (window.innerWidth <= 1024) setMobileOpen((p) => !p);
    else setCollapsed((p) => !p);
  };

  const handleLogout = async () => {
    setProfileOpen(false);
    try {
      sessionStorage.removeItem(CHILD_STORAGE_KEY);
    } catch {
      // ignore
    }
    await logout();
    navigate('/login', { replace: true });
  };

  const outletContext = useMemo(
    () => ({
      childrenList,
      childrenLoading,
      selectedChild,
      selectedChildId: selectedChild?._id || '',
      setSelectedChildId,
      refreshChildren,
    }),
    [childrenList, childrenLoading, selectedChild, setSelectedChildId, refreshChildren]
  );

  return (
    <div className={`prt-shell ${collapsed ? 'collapsed' : ''}`}>
      <div
        className={`prt-backdrop ${mobileOpen ? 'visible' : ''}`}
        onClick={() => setMobileOpen(false)}
      />

      <aside className={`prt-sidebar ${collapsed ? 'collapsed' : ''} ${mobileOpen ? 'mobile-open' : ''}`}>
        <div className="prt-sb-head">
          <div className="prt-sb-brand">
            <div className="prt-sb-logo" style={{ overflow: 'hidden', padding: 0, background: '#0f172a' }}>
              <img
                src="/academexcellence-logo.jpg"
                alt="AcademeXcellence"
                style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
              />
            </div>
            <div className="prt-sb-text">
              <strong>{organization?.companyName || 'AcademeXcellence'}</strong>
              <span>Parent Portal</span>
            </div>
          </div>
          <button
            type="button"
            className="prt-sb-close"
            onClick={() => setMobileOpen(false)}
            aria-label="Close sidebar"
          >
            <X size={18} />
          </button>
        </div>

        <nav className="prt-sb-nav" aria-label="Parent navigation">
          {PARENT_NAV.map((section) => (
            <div key={section.group}>
              <div className="prt-sb-group">{section.group}</div>
              {section.items.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    title={collapsed ? item.label : undefined}
                    onClick={() => setMobileOpen(false)}
                    className={({ isActive }) => `prt-sb-link ${isActive ? 'active' : ''}`}
                  >
                    <Icon size={17} />
                    <span className="prt-sb-label">{item.label}</span>
                  </NavLink>
                );
              })}
            </div>
          ))}
        </nav>

        <div className="prt-sb-foot">
          <button type="button" className="prt-sb-link logout" onClick={handleLogout}>
            <LogOut size={17} />
            <span className="prt-sb-label">Logout</span>
          </button>
        </div>
      </aside>

      <div className="prt-main">
        <header className="prt-topbar">
          <div className="prt-tb-left">
            <button
              type="button"
              className="prt-tb-btn"
              onClick={handleToggleSidebar}
              aria-label="Toggle sidebar"
            >
              <Menu size={18} />
            </button>

            {/* Secure Child Switcher */}
            {childrenList.length > 0 && (
              <div className="prt-child-wrap" ref={childRef}>
                <button
                  type="button"
                  className="prt-child-btn"
                  onClick={() => setChildMenuOpen((p) => !p)}
                  aria-label="Switch linked child"
                >
                  <span className="prt-child-avatar">{getInitials(selectedChild?.name)}</span>
                  <span className="prt-child-meta">
                    <strong>{selectedChild?.name}</strong>
                    <span>
                      {selectedChild?.classId
                        ? `${selectedChild.classId.name}-${selectedChild.classId.section}`
                        : 'Student'}
                    </span>
                  </span>
                  <ChevronDown size={14} />
                </button>
                {childMenuOpen && (
                  <div className="prt-dropdown prt-child-menu">
                    <div className="prt-dd-head">
                      <strong>Linked Children ({childrenList.length})</strong>
                    </div>
                    <div className="prt-dd-list">
                      {childrenList.map((child) => {
                        const active = String(child._id) === String(selectedChild?._id);
                        return (
                          <button
                            key={child._id}
                            type="button"
                            className={`prt-dd-item ${active ? 'selected' : ''}`}
                            onClick={() => {
                              setSelectedChildId(child._id);
                              setChildMenuOpen(false);
                            }}
                          >
                            <span className="prt-child-avatar sm">{getInitials(child.name)}</span>
                            <div>
                              <strong>{child.name}</strong>
                              <span>
                                {child.classId
                                  ? `${child.classId.name}-${child.classId.section} • Roll #${child.rollNumber}`
                                  : `Roll #${child.rollNumber}`}
                              </span>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="prt-tb-right">
            <button
              type="button"
              className="prt-tb-btn"
              onClick={toggleTheme}
              aria-label="Toggle color theme"
            >
              {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
            </button>

            <Link to="/parent/notifications" className="prt-tb-btn" aria-label="Notifications">
              <Bell size={16} />
            </Link>

            <div className="prt-dd-wrap" ref={profileRef}>
              <button
                type="button"
                className="prt-profile-trigger"
                onClick={() => setProfileOpen((p) => !p)}
                aria-label="Open profile menu"
              >
                <span className="prt-avatar">{getInitials(user?.name)}</span>
                <span className="prt-profile-meta">
                  <strong>{user?.name || 'Parent'}</strong>
                  <span>Parent</span>
                </span>
                <ChevronDown size={14} className="prt-chev" />
              </button>

              {profileOpen && (
                <div className="prt-dropdown prt-profile-menu">
                  <div className="prt-dd-head prt-profile-head">
                    <strong>{user?.name || 'Parent'}</strong>
                    <span>{user?.phone || user?.email}</span>
                  </div>
                  <Link to="/parent/profile" className="prt-dd-item" onClick={() => setProfileOpen(false)}>
                    <UserCircle size={15} />
                    <div>
                      <strong>My Profile</strong>
                      <span>Contact &amp; linked children</span>
                    </div>
                  </Link>
                  <Link to="/parent/settings" className="prt-dd-item" onClick={() => setProfileOpen(false)}>
                    <Settings size={15} />
                    <div>
                      <strong>Settings</strong>
                      <span>Password &amp; alerts</span>
                    </div>
                  </Link>
                  <button type="button" className="prt-dd-item danger" onClick={handleLogout}>
                    <LogOut size={15} />
                    <div>
                      <strong>Logout</strong>
                      <span>Sign out safely</span>
                    </div>
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="prt-content">
          <Outlet context={outletContext} />
        </main>

        {/* Thumb-friendly Mobile Bottom Nav */}
        <nav className="prt-bottom-nav" aria-label="Quick parent navigation">
          <NavLink to="/parent/dashboard" className={({ isActive }) => `prt-bn-item ${isActive ? 'active' : ''}`}>
            <LayoutDashboard size={19} />
            <span>Home</span>
          </NavLink>
          <NavLink to="/parent/attendance" className={({ isActive }) => `prt-bn-item ${isActive ? 'active' : ''}`}>
            <CalendarCheck size={19} />
            <span>Attendance</span>
          </NavLink>
          <NavLink to="/parent/homework" className={({ isActive }) => `prt-bn-item ${isActive ? 'active' : ''}`}>
            <BookOpen size={19} />
            <span>Homework</span>
          </NavLink>
          <NavLink to="/parent/fees" className={({ isActive }) => `prt-bn-item ${isActive ? 'active' : ''}`}>
            <CreditCard size={19} />
            <span>Fees</span>
          </NavLink>
          <button
            type="button"
            className={`prt-bn-item ${mobileOpen ? 'active' : ''}`}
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

export default ParentLayout;
