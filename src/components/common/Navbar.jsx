import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Menu,
  Search,
  Bell,
  Moon,
  Sun,
  ChevronDown,
  UserCircle,
  Settings,
  LogOut,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import '../CSS/Navbar.css';

const Navbar = ({ onToggleSidebar, searchQuery, onSearchChange }) => {
  const { user, api, theme, toggleTheme, logout } = useAuth();
  const navigate = useNavigate();

  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const notifRef = useRef(null);
  const profileRef = useRef(null);

  useEffect(() => {
    let active = true;
    const fetchSummary = async () => {
      try {
        const { data } = await api.get('/superadmin/notifications/summary');
        if (active && data.success) {
          setNotifications(data.notifications || []);
          setUnreadCount(data.unreadCount || 0);
        }
      } catch {
        // Silently keep empty state if API unavailable
      }
    };
    fetchSummary();
    return () => {
      active = false;
    };
  }, [api]);

  useEffect(() => {
    const handleOutside = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setNotifOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(e.target)) {
        setProfileOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  const initials = (user?.name || 'SA')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <header className="sa-navbar">
      <div className="sa-navbar-left">
        <button
          type="button"
          className="sa-icon-btn"
          onClick={onToggleSidebar}
          aria-label="Toggle sidebar navigation"
        >
          <Menu size={19} />
        </button>

        <div className="sa-navbar-search">
          <Search size={16} />
          <input
            type="search"
            placeholder="Search organizations, invoices, or activities..."
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            aria-label="Search dashboard"
          />
        </div>
      </div>

      <div className="sa-navbar-right">
        <button
          type="button"
          className="sa-icon-btn"
          onClick={toggleTheme}
          aria-label="Toggle light and dark theme"
          title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
        >
          {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
        </button>

        <div className="sa-popover-anchor" ref={notifRef}>
          <button
            type="button"
            className="sa-icon-btn"
            onClick={() => {
              setNotifOpen((prev) => !prev);
              setProfileOpen(false);
            }}
            aria-label="Notifications"
          >
            <Bell size={18} />
            {unreadCount > 0 && <span className="sa-badge-dot">{unreadCount}</span>}
          </button>

          {notifOpen && (
            <div className="sa-popover" role="menu">
              <div className="sa-popover-header">
                <span>Notifications</span>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                  {unreadCount} unread
                </span>
              </div>
              <div className="sa-popover-list">
                {notifications.length === 0 ? (
                  <div className="sa-popover-empty">No notifications yet.</div>
                ) : (
                  notifications.map((n) => (
                    <div key={n._id} className="sa-notif-item">
                      <div className="sa-notif-title">{n.title}</div>
                      <div className="sa-notif-msg">{n.message}</div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        <div className="sa-popover-anchor" ref={profileRef}>
          <button
            type="button"
            className="sa-profile-trigger"
            onClick={() => {
              setProfileOpen((prev) => !prev);
              setNotifOpen(false);
            }}
          >
            <span className="sa-avatar">{initials}</span>
            <span className="sa-profile-meta">
              <strong>{user?.name || 'Super Admin'}</strong>
              <span>SUPER_ADMIN</span>
            </span>
            <ChevronDown size={15} color="var(--text-muted)" />
          </button>

          {profileOpen && (
            <div className="sa-popover profile-menu" role="menu">
              <button
                type="button"
                className="sa-menu-item"
                onClick={() => {
                  setProfileOpen(false);
                  navigate('/superadmin/profile');
                }}
              >
                <UserCircle size={16} />
                <span>My Profile</span>
              </button>
              <button
                type="button"
                className="sa-menu-item"
                onClick={() => {
                  setProfileOpen(false);
                  navigate('/superadmin/settings');
                }}
              >
                <Settings size={16} />
                <span>System Settings</span>
              </button>
              <button type="button" className="sa-menu-item danger" onClick={handleLogout}>
                <LogOut size={16} />
                <span>Logout</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};

export default Navbar;
