import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  LogIn,
  AlertCircle,
  ShieldCheck,
  Building2,
  GraduationCap,
  Users,
  Phone,
  KeyRound,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import './CSS/Login.css';

const PORTALS = [
  {
    id: 'SUPER_ADMIN',
    label: 'Super Admin',
    icon: ShieldCheck,
    title: 'Super Admin Console',
    subtitle: 'Sign in with your fixed platform owner credentials to manage organizations and admins.',
    placeholder: 'superadmin@attendflow.com',
    accent: 'super',
  },
  {
    id: 'ORG_ADMIN',
    label: 'Org Admin',
    icon: Building2,
    title: 'Organization Admin',
    subtitle: 'Sign in with the ID and password issued by your Super Admin.',
    placeholder: 'admin@organization.com',
    accent: 'org',
  },
  {
    id: 'TEACHER',
    label: 'Teacher',
    icon: GraduationCap,
    title: 'Teacher Portal',
    subtitle: 'Sign in with the account created by your Organization Admin.',
    placeholder: 'teacher@school.edu',
    accent: 'teacher',
  },
  {
    id: 'PARENT',
    label: 'Parent',
    icon: Users,
    title: 'Parent Portal',
    subtitle: 'Sign in with your registered mobile number or email and password.',
    placeholder: 'Email or 10-digit mobile number',
    accent: 'parent',
  },
];

const ROLE_ROUTE_PREFIX = {
  SUPER_ADMIN: '/superadmin',
  ORG_ADMIN: '/organization',
  TEACHER: '/teacher',
  PARENT: '/parent',
};

const Login = () => {
  const { login, getDefaultRouteForRole } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [portal, setPortal] = useState('SUPER_ADMIN');
  const [form, setForm] = useState({ email: '', password: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [capsLockOn, setCapsLockOn] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const activePortal = PORTALS.find((p) => p.id === portal) || PORTALS[0];
  const ActiveIcon = activePortal.icon;

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
    if (error) setError('');
  };

  const handleKeyState = (e) => {
    if (typeof e.getModifierState === 'function') {
      setCapsLockOn(e.getModifierState('CapsLock'));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.email.trim() || !form.password) {
      setError(
        portal === 'PARENT'
          ? 'Please enter your registered mobile number/email and password.'
          : 'Please enter both your Email ID and password.'
      );
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      const data = await login({
        email: form.email.trim(),
        identifier: form.email.trim(),
        password: form.password,
        expectedRole: portal,
      });
      const role = data.user?.role;
      const fallback = getDefaultRouteForRole(role);
      const fromPath = location.state?.from?.pathname;
      const rolePrefix = ROLE_ROUTE_PREFIX[role];
      const canUseFromPath = Boolean(fromPath && rolePrefix && fromPath.startsWith(rolePrefix));
      navigate(canUseFromPath ? fromPath : fallback, { replace: true });
    } catch (err) {
      if (err.response?.status === 403) {
        setForm((prev) => ({ ...prev, password: '' }));
      }
      setError(
        err.response?.data?.message || 'Unable to sign in. Please verify your ID and password.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="login-wrap">
      <div className="login-portal-group">
        <div className="login-portal-tabs" role="tablist" aria-label="Select portal view">
          {PORTALS.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={portal === item.id}
                className={`login-portal-tab ${portal === item.id ? `active ${item.accent}` : ''}`}
                onClick={() => {
                  setPortal(item.id);
                  setError('');
                }}
              >
                <Icon size={14} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
        <div className={`login-portal-lock ${activePortal.accent}`}>
          <Lock size={12} />
          <span>
            Role-locked portal: Only <strong>{activePortal.label}</strong> accounts can sign in here.
          </span>
        </div>
      </div>

      <header className="login-header">
        <div className={`login-badge-icon ${activePortal.accent}`}>
          <ActiveIcon size={22} />
        </div>
        <div>
          <h2>{activePortal.title}</h2>
          <p>{activePortal.subtitle}</p>
        </div>
      </header>

      <form className="login-form" onSubmit={handleSubmit} noValidate>
        {error && (
          <div className="login-error" role="alert">
            <AlertCircle size={17} />
            <span>{error}</span>
          </div>
        )}

        <div className="login-field">
          <label htmlFor="login-email">
            {portal === 'PARENT' ? 'Registered Email or Mobile Number' : 'Email ID'}
          </label>
          <div className="login-input-wrap">
            {portal === 'PARENT' ? (
              <Phone size={16} className="login-input-icon" />
            ) : (
              <Mail size={16} className="login-input-icon" />
            )}
            <input
              id="login-email"
              name="email"
              type={portal === 'PARENT' ? 'text' : 'email'}
              autoComplete={portal === 'PARENT' ? 'username' : 'email'}
              placeholder={activePortal.placeholder}
              value={form.email}
              onChange={handleChange}
              required
            />
          </div>
        </div>

        <div className="login-field">
          <div className="login-label-row">
            <label htmlFor="login-password">Password</label>
            <Link to="/forgot-password" className="login-link">
              Forgot password?
            </Link>
          </div>
          <div className="login-input-wrap">
            <Lock size={16} className="login-input-icon" />
            <input
              id="login-password"
              name="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              placeholder="Enter your password"
              value={form.password}
              onChange={handleChange}
              onKeyUp={handleKeyState}
              onKeyDown={handleKeyState}
              required
            />
            <button
              type="button"
              className="login-eye-btn"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
          {capsLockOn && (
            <span className="login-caps">Caps Lock is turned on.</span>
          )}
        </div>

        <button
          type="submit"
          className={`login-submit ${activePortal.accent}`}
          disabled={submitting}
        >
          {submitting ? (
            <span className="login-spinner" aria-hidden="true" />
          ) : (
            <LogIn size={17} />
          )}
          <span>{submitting ? 'Authenticating...' : `Sign in as ${activePortal.label}`}</span>
        </button>
      </form>

      <footer className="login-footer-note">
        <KeyRound size={15} />
        <span>
          <strong>Invite-only access:</strong> Admin accounts are created by the Super Admin;
          Teacher and Parent accounts are created &amp; linked by your School Admin.
        </span>
      </footer>
    </div>
  );
};

export default Login;
