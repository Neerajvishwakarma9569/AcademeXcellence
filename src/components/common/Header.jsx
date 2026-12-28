import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Menu,
  Search,
  Bell,
  Moon,
  Sun,
  ChevronDown,
  Building2,
  Settings,
  LogOut,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import '../CSS/Header.css';

const Header = ({ onToggleSidebar, searchQuery, onSearchChange }) => {
  const { user, organization, api, theme, toggleTheme, logout } = useAuth();
  const navigate = useNavigate();

  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const notifRef = useRef(null);
  const profileRef = useRef(null);

  useEffect(() => {
    let active = true;
    const loadNotifs = async () => {
      try {
        const { data } = await api.get('/organizations/me/notifications');
        if (active && data.success) {
          setNotifications(data.notifications || []);
          setUnreadCount(data.unreadCount || 0);
        }
      } catch {
        // Silent fallback
      }
    };
    loadNotifs();
    return () => {
      active = false;
    };
  }, [api]);

  useEffect(() => {
    const close = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) setNotifOpen(false);
      if (profileRef.current && !profileRef.current.contains(e.target)) setProfileOpen(false);
    };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  const initials = (user?.name || 'OA')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <header className="org-header">
      <div className="org-header-left">
        <button
          type="button"
          className="org-h-icon-btn"
          onClick={onToggleSidebar}
          aria-label="Toggle sidebar"
        >
          <Menu size={19} />
        </button>

        <div className="org-h-search">
          <Search size={16} />
          <input
            type="search"
            placeholder="Search teachers, classes, attendance, leaves..."
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
          />
        </div>
      </div>

      <div className="org-h-right">
        <button
          type="button"
          className="org-h-icon-btn"
          onClick={toggleTheme}
          title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
        >
          {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
        </button>

        <div className="org-h-anchor" ref={notifRef}>
          <button
            type="button"
            className="org-h-icon-btn"
            onClick={() => {
              setNotifOpen((p) => !p);
              setProfileOpen(false);
            }}
            aria-label="Notifications"
          >
            <Bell size={18} />
            {unreadCount > 0 && <span className="org-h-badge">{unreadCount}</span>}
          </button>

          {notifOpen && (
            <div className="org-h-popover">
              <div className="org-h-pop-head">
                <span>Notifications</span>
                <span style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                  {unreadCount} new
                </span>
              </div>
              {notifications.length === 0 ? (
                <div className="org-h-empty">No notifications right now.</div>
              ) : (
                notifications.slice(0, 6).map((n) => (
                  <div key={n._id} className="org-h-notif-item">
                    <strong>{n.title}</strong>
                    <span>{n.message}</span>
                  </div>
                ))
              )}
            </div>
          )}
        </div>

        <div className="org-h-anchor" ref={profileRef}>
          <button
            type="button"
            className="org-h-profile-btn"
            onClick={() => {
              setProfileOpen((p) => !p);
              setNotifOpen(false);
            }}
          >
            <span className="org-h-avatar">{initials}</span>
            <span className="org-h-meta">
              <strong>{user?.name || 'Org Admin'}</strong>
              <span>{organization?.companyName || 'ORG_ADMIN'}</span>
            </span>
            <ChevronDown size={14} color="var(--text-muted)" />
          </button>

          {profileOpen && (
            <div className="org-h-popover profile">
              <button
                type="button"
                className="org-h-menu-item"
                onClick={() => {
                  setProfileOpen(false);
                  navigate('/organization/company-profile');
                }}
              >
                <Building2 size={15} />
                <span>Company Profile</span>
              </button>
              <button
                type="button"
                className="org-h-menu-item"
                onClick={() => {
                  setProfileOpen(false);
                  navigate('/organization/settings');
                }}
              >
                <Settings size={15} />
                <span>Settings</span>
              </button>
              <button type="button" className="org-h-menu-item danger" onClick={handleLogout}>
                <LogOut size={15} />
                <span>Logout</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};

export default Header;
