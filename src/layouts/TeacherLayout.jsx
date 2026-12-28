import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  UserCircle,
  Users,
  School,
  BookOpen,
  ClipboardCheck,
  History,
  CalendarClock,
  FileText,
  NotebookPen,
  GraduationCap,
  Award,
  CalendarOff,
  Bell,
  MessageSquare,
  BarChart3,
  Settings,
  LogOut,
  Menu,
  Moon,
  Sun,
  X,
  Search,
  ChevronDown,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import './CSS/TeacherLayout.css';

const TEACHER_NAV = [
  {
    group: 'Overview',
    items: [
      { to: '/teacher/dashboard', label: 'Dashboard', icon: LayoutDashboard },
      { to: '/teacher/profile', label: 'My Profile', icon: UserCircle },
    ],
  },
  {
    group: 'Academics',
    items: [
      { to: '/teacher/students', label: 'My Students', icon: Users },
      { to: '/teacher/classes', label: 'My Classes', icon: School },
      { to: '/teacher/subjects', label: 'My Subjects', icon: BookOpen },
      { to: '/teacher/attendance', label: 'Student Attendance', icon: ClipboardCheck },
      { to: '/teacher/attendance-history', label: 'Attendance History', icon: History },
      { to: '/teacher/timetable', label: 'Timetable', icon: CalendarClock },
    ],
  },
  {
    group: 'Coursework & Exams',
    items: [
      { to: '/teacher/assignments', label: 'Assignments', icon: FileText },
      { to: '/teacher/homework', label: 'Homework', icon: NotebookPen },
      { to: '/teacher/exams', label: 'Examinations', icon: GraduationCap },
      { to: '/teacher/marks', label: 'Marks & Results', icon: Award },
    ],
  },
  {
    group: 'Communication',
    items: [
      { to: '/teacher/leaves', label: 'Leave Management', icon: CalendarOff },
      { to: '/teacher/notifications', label: 'Notifications', icon: Bell },
      { to: '/teacher/messages', label: 'Messages', icon: MessageSquare },
      { to: '/teacher/reports', label: 'Reports', icon: BarChart3 },
      { to: '/teacher/settings', label: 'Settings', icon: Settings },
    ],
  },
];

const FLAT_NAV = TEACHER_NAV.flatMap((section) =>
  section.items.map((item) => ({ ...item, group: section.group }))
);

const getInitials = (name = '') => {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return 'T';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
};

const TeacherLayout = () => {
  const { api, user, organization, theme, toggleTheme, logout } = useAuth();
  const navigate = useNavigate();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);

  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [notifLoading, setNotifLoading] = useState(false);

  const [profileOpen, setProfileOpen] = useState(false);

  const searchRef = useRef(null);
  const notifRef = useRef(null);
  const profileRef = useRef(null);

  useEffect(() => {
    let active = true;
    const fetchNotifs = async () => {
      setNotifLoading(true);
      try {
        const res = await api.get('/teacher/notifications');
        if (active && res.data?.success) {
          setNotifications(res.data.data || []);
        }
      } catch {
        // Keep dropdown usable even if network briefly fails
      } finally {
        if (active) setNotifLoading(false);
      }
    };
    fetchNotifs();
    return () => {
      active = false;
    };
  }, [api]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (searchRef.current && !searchRef.current.contains(e.target)) setSearchOpen(false);
      if (notifRef.current && !notifRef.current.contains(e.target)) setNotifOpen(false);
      if (profileRef.current && !profileRef.current.contains(e.target)) setProfileOpen(false);
    };
    const handleEsc = (e) => {
      if (e.key === 'Escape') {
        setSearchOpen(false);
        setNotifOpen(false);
        setProfileOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, []);

  useEffect(() => {
    if (!mobileOpen) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [mobileOpen]);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return FLAT_NAV.slice(0, 6);
    return FLAT_NAV.filter(
      (item) =>
        item.label.toLowerCase().includes(q) || item.group.toLowerCase().includes(q)
    ).slice(0, 8);
  }, [searchQuery]);

  const handleToggle = () => {
    if (window.innerWidth <= 1024) setMobileOpen((p) => !p);
    else setCollapsed((p) => !p);
  };

  const handleLogout = async () => {
    setProfileOpen(false);
    await logout();
    navigate('/login', { replace: true });
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (searchResults.length > 0) {
      navigate(searchResults[0].to);
      setSearchOpen(false);
      setSearchQuery('');
    }
  };

  const unreadCount = Math.min(notifications.length, 99);

  return (
    <div className={`tch-shell ${collapsed ? 'collapsed' : ''}`}>
      <div
        className={`tch-backdrop ${mobileOpen ? 'visible' : ''}`}
        onClick={() => setMobileOpen(false)}
      />

      <aside className={`tch-sidebar ${collapsed ? 'collapsed' : ''} ${mobileOpen ? 'mobile-open' : ''}`}>
        <div className="tch-sb-head">
          <div className="tch-sb-brand">
            <div className="tch-sb-logo" style={{ overflow: 'hidden', padding: 0, background: '#0f172a' }}>
              <img
                src="/academexcellence-logo.jpg"
                alt="AcademeXcellence"
                style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
              />
            </div>
            <div className="tch-sb-text">
              <strong>{organization?.companyName || 'AcademeXcellence'}</strong>
              <span>Teacher Panel</span>
            </div>
          </div>
          <button
            type="button"
            className="tch-sb-close"
            onClick={() => setMobileOpen(false)}
            aria-label="Close sidebar"
          >
            <X size={18} />
          </button>
        </div>

        <nav className="tch-sb-nav" aria-label="Teacher navigation">
          {TEACHER_NAV.map((section) => (
            <div key={section.group}>
              <div className="tch-sb-group">{section.group}</div>
              {section.items.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    title={collapsed ? item.label : undefined}
                    onClick={() => setMobileOpen(false)}
                    className={({ isActive }) => `tch-sb-link ${isActive ? 'active' : ''}`}
                  >
                    <Icon size={17} />
                    <span className="tch-sb-label">{item.label}</span>
                  </NavLink>
                );
              })}
            </div>
          ))}
        </nav>

        <div className="tch-sb-foot">
          <button type="button" className="tch-sb-link logout" onClick={handleLogout}>
            <LogOut size={17} />
            <span className="tch-sb-label">Logout</span>
          </button>
        </div>
      </aside>

      <div className="tch-main">
        <header className="tch-topbar">
          <div className="tch-tb-left">
            <button type="button" className="tch-tb-btn" onClick={handleToggle} aria-label="Toggle sidebar">
              <Menu size={18} />
            </button>

            <div className={`tch-search-wrap ${mobileSearchOpen ? 'mobile-show' : ''}`} ref={searchRef}>
              <form className="tch-search-box" onSubmit={handleSearchSubmit}>
                <Search size={15} className="tch-search-icon" />
                <input
                  type="text"
                  value={searchQuery}
                  onFocus={() => setSearchOpen(true)}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setSearchOpen(true);
                  }}
                  placeholder="Jump to classes, attendance, marks..."
                  aria-label="Search teacher modules"
                />
                {mobileSearchOpen && (
                  <button
                    type="button"
                    className="tch-search-close-mob"
                    aria-label="Close search"
                    onClick={() => {
                      setMobileSearchOpen(false);
                      setSearchOpen(false);
                    }}
                  >
                    <X size={15} />
                  </button>
                )}
              </form>
              {searchOpen && (
                <div className="tch-dropdown tch-search-menu">
                  {searchResults.length ? (
                    searchResults.map((item) => {
                      const Icon = item.icon;
                      return (
                        <button
                          key={item.to}
                          type="button"
                          className="tch-dd-item"
                          onClick={() => {
                            navigate(item.to);
                            setSearchOpen(false);
                            setMobileSearchOpen(false);
                            setSearchQuery('');
                          }}
                        >
                          <Icon size={15} />
                          <div>
                            <strong>{item.label}</strong>
                            <span>{item.group}</span>
                          </div>
                        </button>
                      );
                    })
                  ) : (
                    <div className="tch-dd-empty">No matching module found.</div>
                  )}
                </div>
              )}
            </div>
            <span className="tch-mobile-title">{organization?.companyName || 'Teacher Panel'}</span>
          </div>

          <div className="tch-tb-right">
            <button
              type="button"
              className="tch-tb-btn tch-mob-search-trigger"
              onClick={() => {
                setMobileSearchOpen((p) => !p);
                setSearchOpen(true);
              }}
              aria-label="Search modules"
            >
              <Search size={16} />
            </button>
            <button
              type="button"
              className="tch-tb-btn"
              onClick={toggleTheme}
              aria-label="Toggle color theme"
              title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
            >
              {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
            </button>

            {/* Notifications Dropdown */}
            <div className="tch-dd-wrap" ref={notifRef}>
              <button
                type="button"
                className="tch-tb-btn tch-notif-btn"
                onClick={() => {
                  setNotifOpen((p) => !p);
                  setProfileOpen(false);
                }}
                aria-label="Open notifications"
              >
                <Bell size={16} />
                {unreadCount > 0 && <span className="tch-badge">{unreadCount > 9 ? '9+' : unreadCount}</span>}
              </button>
              {notifOpen && (
                <div className="tch-dropdown tch-notif-menu">
                  <div className="tch-dd-head">
                    <strong>Notifications</strong>
                    <Link to="/teacher/notifications" onClick={() => setNotifOpen(false)}>
                      View all
                    </Link>
                  </div>
                  <div className="tch-dd-list">
                    {notifLoading ? (
                      <div className="tch-dd-empty">Loading alerts...</div>
                    ) : notifications.length ? (
                      notifications.slice(0, 5).map((n) => (
                        <div key={n._id} className="tch-notif-item">
                          <strong>{n.title}</strong>
                          <p>{n.message}</p>
                        </div>
                      ))
                    ) : (
                      <div className="tch-dd-empty">You&apos;re all caught up!</div>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Profile Dropdown */}
            <div className="tch-dd-wrap" ref={profileRef}>
              <button
                type="button"
                className="tch-profile-trigger"
                onClick={() => {
                  setProfileOpen((p) => !p);
                  setNotifOpen(false);
                }}
                aria-label="Open profile menu"
              >
                <span className="tch-avatar">{getInitials(user?.name)}</span>
                <span className="tch-profile-meta">
                  <strong>{user?.name || 'Teacher'}</strong>
                  <span>Teacher</span>
                </span>
                <ChevronDown size={14} className="tch-chev" />
              </button>

              {profileOpen && (
                <div className="tch-dropdown tch-profile-menu">
                  <div className="tch-dd-head tch-profile-head">
                    <strong>{user?.name || 'Teacher'}</strong>
                    <span>{user?.email}</span>
                  </div>
                  <Link to="/teacher/profile" className="tch-dd-item" onClick={() => setProfileOpen(false)}>
                    <UserCircle size={15} />
                    <div>
                      <strong>My Profile</strong>
                      <span>ID, subjects &amp; photo</span>
                    </div>
                  </Link>
                  <Link to="/teacher/settings" className="tch-dd-item" onClick={() => setProfileOpen(false)}>
                    <Settings size={15} />
                    <div>
                      <strong>Settings</strong>
                      <span>Password &amp; preferences</span>
                    </div>
                  </Link>
                  <button type="button" className="tch-dd-item danger" onClick={handleLogout}>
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

        <main className="tch-content">
          <Outlet />
        </main>

        {/* Thumb-friendly Mobile Bottom Navigation Bar */}
        <nav className="tch-bottom-nav" aria-label="Quick mobile navigation">
          <NavLink to="/teacher/dashboard" className={({ isActive }) => `tch-bn-item ${isActive ? 'active' : ''}`}>
            <LayoutDashboard size={19} />
            <span>Home</span>
          </NavLink>
          <NavLink to="/teacher/attendance" className={({ isActive }) => `tch-bn-item ${isActive ? 'active' : ''}`}>
            <ClipboardCheck size={19} />
            <span>Attendance</span>
          </NavLink>
          <NavLink to="/teacher/attendance-history" className={({ isActive }) => `tch-bn-item ${isActive ? 'active' : ''}`}>
            <History size={19} />
            <span>History</span>
          </NavLink>
          <NavLink to="/teacher/classes" className={({ isActive }) => `tch-bn-item ${isActive ? 'active' : ''}`}>
            <School size={19} />
            <span>Classes</span>
          </NavLink>
          <button
            type="button"
            className={`tch-bn-item ${mobileOpen ? 'active' : ''}`}
            onClick={() => setMobileOpen(true)}
            aria-label="Open full menu"
          >
            <Menu size={19} />
            <span>More</span>
          </button>
        </nav>
      </div>
    </div>
  );
};

export default TeacherLayout;