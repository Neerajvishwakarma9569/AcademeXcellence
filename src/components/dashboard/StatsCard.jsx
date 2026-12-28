import React from 'react';
import '../CSS/StatsCard.css';

const StatsCard = ({ title, value, subtitle, icon: Icon, tone = 'indigo' }) => {
  return (
    <article className={`stats-card tone-${tone}`}>
      <div className="stats-card-top">
        <span className="stats-card-title">{title}</span>
        {Icon && (
          <div className="stats-card-icon" aria-hidden="true">
            <Icon size={19} />
          </div>
        )}
      </div>
      <div className="stats-card-value">{value}</div>
      {subtitle && <span className="stats-card-subtitle">{subtitle}</span>}
    </article>
  );
};

export default StatsCard;
