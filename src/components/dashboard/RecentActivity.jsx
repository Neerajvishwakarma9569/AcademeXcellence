import React from 'react';
import '../CSS/RecentActivity.css';

const formatTimeAgo = (iso) => {
  if (!iso) return '';
  const diffMs = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return new Date(iso).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

const RecentActivity = ({ activities = [] }) => {
  return (
    <section className="activity-panel" aria-label="Recent activities">
      <div className="activity-header">
        <h3>Recent Activities</h3>
        <span className="activity-count">{activities.length} events</span>
      </div>

      {activities.length === 0 ? (
        <div className="activity-empty">No administrative activity logged yet.</div>
      ) : (
        <ul className="activity-list">
          {activities.map((item) => (
            <li key={item._id} className="activity-item">
              <span
                className={`activity-dot ${item.status === 'failed' ? 'failed' : ''}`}
                aria-hidden="true"
              />
              <div className="activity-body">
                <div className="activity-title">
                  <span>{item.action.replaceAll('_', ' ')}</span>
                  <span className="activity-tag">{item.module}</span>
                </div>
                {item.description && <div className="activity-desc">{item.description}</div>}
                <div className="activity-meta">
                  {item.actorEmail || 'System'} • {formatTimeAgo(item.createdAt)}
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
};

export default RecentActivity;
