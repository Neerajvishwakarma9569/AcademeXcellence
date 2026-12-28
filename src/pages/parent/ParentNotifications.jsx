import React, { useCallback, useEffect, useState } from 'react';
import { Bell, Megaphone, CheckCheck, AlertCircle } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import Loader from '../../components/common/Loader';
import './CSS/ParentNotifications.css';

const formatDate = (d) =>
  d ? new Date(d).toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }) : '—';

const ParentNotifications = ({ mode = 'all' }) => {
  const { api } = useAuth();
  const [items, setItems] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const qs = new URLSearchParams();
      if (mode === 'announcements') qs.set('type', 'announcement');
      if (unreadOnly) qs.set('unreadOnly', 'true');
      const { data } = await api.get(`/parent/notifications?${qs.toString()}`);
      if (data?.success) {
        setItems(data.data || []);
        setUnreadCount(data.unreadCount ?? 0);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load notifications.');
    } finally {
      setLoading(false);
    }
  }, [api, mode, unreadOnly]);

  useEffect(() => {
    load();
  }, [load]);

  const markRead = async (id) => {
    try {
      await api.put(`/parent/notifications/${id}/read`);
      setItems((prev) => prev.map((n) => (n._id === id ? { ...n, isRead: true } : n)));
      setUnreadCount((c) => Math.max(0, c - 1));
    } catch {
      // ignore
    }
  };

  const isAnnouncements = mode === 'announcements';

  return (
    <div className="pn-page">
      <header className="pn-head">
        <div>
          <h1>{isAnnouncements ? 'School Announcements' : 'Notifications Centre'}</h1>
          <p>
            {isAnnouncements
              ? 'Official notices, circulars, holidays & announcements from school.'
              : 'Real-time alerts for absence, late arrival, homework, exams, leaves & fee dues.'}
          </p>
        </div>
        <div className="pn-controls">
          <span className="pn-unread-chip">{unreadCount} Unread</span>
          <label className="pn-toggle">
            <input
              type="checkbox"
              checked={unreadOnly}
              onChange={(e) => setUnreadOnly(e.target.checked)}
            />
            <span>Unread only</span>
          </label>
        </div>
      </header>

      {error && (
        <div className="pn-error"><AlertCircle size={16} /> {error}</div>
      )}

      {loading ? (
        <Loader label="Loading alerts..." />
      ) : items.length === 0 ? (
        <div className="pn-empty">
          {isAnnouncements ? <Megaphone size={36} /> : <Bell size={36} />}
          <h3>All Caught Up!</h3>
          <p>No {isAnnouncements ? 'announcements' : 'notifications'} found for this filter.</p>
        </div>
      ) : (
        <div className="pn-list">
          {items.map((n) => (
            <article key={n._id} className={`pn-item ${!n.isRead ? 'unread' : ''}`}>
              <div className="pn-icon">
                {n.type === 'announcement' ? <Megaphone size={18} /> : <Bell size={18} />}
              </div>
              <div className="pn-body">
                <div className="pn-top">
                  <strong>{n.title}</strong>
                  <span className="pn-type">{String(n.type || 'alert').replace(/_/g, ' ')}</span>
                </div>
                <p>{n.message}</p>
                <small>{formatDate(n.createdAt)}</small>
              </div>
              {!n.isRead && (
                <button type="button" className="pn-read-btn" onClick={() => markRead(n._id)}>
                  <CheckCheck size={14} /> Mark Read
                </button>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  );
};

export default ParentNotifications;
