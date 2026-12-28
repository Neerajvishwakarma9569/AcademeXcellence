import React from 'react';
import {
  ShieldCheck,
  Building2,
  GraduationCap,
  LockKeyhole,
  ArrowRight,
  Moon,
  Sun,
  Layers,
  Fingerprint,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import './CSS/AuthLayout.css';

const AuthLayout = ({ children }) => {
  const { theme, toggleTheme } = useAuth();

  return (
    <div className="auth-shell">
      <aside className="auth-hero-panel">
        <div className="auth-grid-overlay" aria-hidden="true" />
        <div className="auth-orb auth-orb-1" aria-hidden="true" />
        <div className="auth-orb auth-orb-2" aria-hidden="true" />

        <div className="auth-hero-inner">
          <div className="auth-brand">
            <div className="auth-brand-mark" style={{ overflow: 'hidden', padding: 0, background: '#0f172a' }}>
              <img
                src="/academexcellence-logo.jpg"
                alt="AcademeXcellence Logo"
                style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
              />
            </div>
            <div className="auth-brand-copy">
              <strong>AcademeXcellence</strong>
              <span>Smart School Management SaaS</span>
            </div>
          </div>

          <div className="auth-hero-body">
            <span className="auth-hero-pill">
              <ShieldCheck size={14} />
              Zero-Trust Multi-Tenant Platform
            </span>

            <h1>Command every organization, admin, and classroom securely.</h1>

            <p>
              Centralized attendance management, role-scoped permissions, live analytics, and
              strict tenant isolation — governed from one executive control center.
            </p>

            <div className="auth-hierarchy-card">
              <div className="auth-hierarchy-title">
                <LockKeyhole size={14} />
                <span>Provisioning &amp; Access Hierarchy</span>
              </div>

              <div className="auth-tier">
                <div className="auth-tier-icon super">
                  <ShieldCheck size={16} />
                </div>
                <div className="auth-tier-text">
                  <strong>Super Admin</strong>
                  <span>Fixed owner account • Creates Admins &amp; issues credentials</span>
                </div>
              </div>

              <div className="auth-tier-arrow" aria-hidden="true">
                <ArrowRight size={13} />
              </div>

              <div className="auth-tier">
                <div className="auth-tier-icon org">
                  <Building2 size={16} />
                </div>
                <div className="auth-tier-text">
                  <strong>Organization Admin</strong>
                  <span>Manages workforce, teachers, subjects &amp; leave approvals</span>
                </div>
              </div>

              <div className="auth-tier-arrow" aria-hidden="true">
                <ArrowRight size={13} />
              </div>

              <div className="auth-tier">
                <div className="auth-tier-icon teacher">
                  <GraduationCap size={16} />
                </div>
                <div className="auth-tier-text">
                  <strong>Teachers</strong>
                  <span>Daily attendance, timetable, coursework, exams &amp; reports</span>
                </div>
              </div>
            </div>

            <div className="auth-trust-row">
              <span>
                <Fingerprint size={13} /> JWT + RBAC
              </span>
              <span>
                <ShieldCheck size={13} /> bcrypt Secured
              </span>
              <span>
                <LockKeyhole size={13} /> Audit Logged
              </span>
            </div>
          </div>

          <div className="auth-hero-footer">
            &copy; {new Date().getFullYear()} AcademeXcellence &bull; Smart School Management SaaS
          </div>
        </div>
      </aside>

      <main className="auth-form-panel">
        <div className="auth-form-glow" aria-hidden="true" />

        <button
          type="button"
          className="auth-theme-toggle"
          onClick={toggleTheme}
          aria-label="Toggle color theme"
        >
          {theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
          <span>{theme === 'dark' ? 'Light Mode' : 'Dark Mode'}</span>
        </button>

        <section className="auth-card">{children}</section>
      </main>
    </div>
  );
};

export default AuthLayout;
