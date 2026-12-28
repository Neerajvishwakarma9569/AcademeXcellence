import React from 'react';
import '../CSS/Loader.css';

const Loader = ({ fullscreen = false, label = 'Loading...' }) => {
  return (
    <div className={`loader-wrapper ${fullscreen ? 'fullscreen' : ''}`} role="status" aria-live="polite">
      <span className="loader-spinner" aria-hidden="true" />
      {label && <span className="loader-label">{label}</span>}
    </div>
  );
};

export default Loader;
