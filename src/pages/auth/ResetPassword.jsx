import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import './CSS/ResetPassword.css';

const ResetPassword = () => {
  const { resetPassword } = useAuth();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const [token, setToken] = useState(searchParams.get('token') || '');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!token.trim()) {
      setError('Reset token is missing.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    setError('');
    setSuccess('');

    try {
      const data = await resetPassword({ token: token.trim(), password });
      setSuccess(data.message);
      setTimeout(() => navigate('/login', { replace: true }), 1400);
    } catch (err) {
      const validationErrors = err.response?.data?.errors;
      if (Array.isArray(validationErrors) && validationErrors.length) {
        setError(validationErrors.map((item) => item.message).join(' • '));
      } else {
        setError(err.response?.data?.message || 'Unable to reset password.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <header className="reset-header">
        <h2>Reset password</h2>
        <p>Create a strong new password for your account.</p>
      </header>

      <form className="reset-form" onSubmit={handleSubmit}>
        {error && <div className="reset-error">{error}</div>}
        {success && <div className="reset-success">{success}</div>}

        <div className="reset-field">
          <label htmlFor="reset-token">Reset Token</label>
          <input
            id="reset-token"
            type="text"
            placeholder="Paste reset token"
            value={token}
            onChange={(e) => setToken(e.target.value)}
            required
          />
        </div>

        <div className="reset-field">
          <label htmlFor="reset-password">New Password</label>
          <input
            id="reset-password"
            type="password"
            placeholder="Min 8 chars, upper, lower & number"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </div>

        <div className="reset-field">
          <label htmlFor="reset-confirm">Confirm Password</label>
          <input
            id="reset-confirm"
            type="password"
            placeholder="Re-enter new password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            required
          />
        </div>

        <button type="submit" className="reset-submit" disabled={submitting}>
          {submitting ? 'Updating...' : 'Reset Password'}
        </button>
      </form>

      <footer className="reset-footer">
        <Link to="/login" className="reset-link">
          Back to sign in
        </Link>
      </footer>
    </div>
  );
};

export default ResetPassword;
