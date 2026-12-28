import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldAlert, ArrowLeft } from 'lucide-react';
import './CSS/Register.css';

const Register = () => {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <header className="register-header" style={{ marginBottom: 0 }}>
        <div
          style={{
            width: 48,
            height: 48,
            borderRadius: 13,
            display: 'grid',
            placeItems: 'center',
            background: 'var(--color-primary-soft)',
            color: 'var(--color-primary)',
            marginBottom: 14,
          }}
        >
          <ShieldAlert size={24} />
        </div>
        <h2>Invite-Only Access</h2>
        <p>
          Public self-registration is disabled for security. Only the Super Admin can create
          Organization Admin accounts and issue login ID &amp; password credentials.
        </p>
      </header>

      <div className="register-note">
        <strong>Need an account?</strong>
        <br />
        • <strong>Organization Admin:</strong> Contact the platform Super Admin for your credentials.
        <br />
        • <strong>Teacher:</strong> Contact your School Admin for your login credentials.
      </div>

      <Link
        to="/login"
        className="register-submit"
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 8,
          textDecoration: 'none',
        }}
      >
        <ArrowLeft size={16} />
        <span>Back to Sign In</span>
      </Link>
    </div>
  );
};

export default Register;
