import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Sparkles } from 'lucide-react';
import './CSS/ParentPlaceholder.css';

const ParentPlaceholder = ({ title, phase, description, icon: Icon }) => (
  <div className="pp-wrap">
    <div className="pp-card">
      <div className="pp-icon">
        {Icon ? <Icon size={28} /> : <Sparkles size={28} />}
      </div>
      <span className="pp-phase">{phase}</span>
      <h1>{title}</h1>
      <p>{description}</p>
      <Link to="/parent/dashboard" className="pp-back">
        <ArrowLeft size={15} /> Back to Parent Dashboard
      </Link>
    </div>
  </div>
);

export default ParentPlaceholder;
