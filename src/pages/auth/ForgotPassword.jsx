import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import './CSS/ForgotPassword.css';

const ForgotPassword = () => {
  const { forgotPassword } = useAuth();
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [devResetToken, setDevResetToken] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    setSuccess('');
    setDevResetToken('');

    try {
      const data = await forgotPassword(email.trim());
      setSuccess(data.message);
      if (data.devResetToken) {
        setDevResetToken(data.devResetToken);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to process your request right now.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <header className="forgot-header">
        <h2>Forgot password?</h2>
        <p>Enter your account email and we will generate a secure 15-minute reset link.</p>
      </header>

      <form className="forgot-form" onSubmit={handleSubmit}>
        {error && <div className="forgot-alert-error">{error}</div>}
        {success && <div className="forgot-alert-success">{success}</div>}
        {devResetToken && (
          <div className="forgot-dev-box">
            <strong>Development Reset Link:</strong>{' '}
            <Link to={`/reset-password?token=${devResetToken}`} className="forgot-link">
              Open Reset Password Page
            </Link>
          </div>
        )}

        <div className="forgot-field">
          <label htmlFor="forgot-email">Email address</label>
          <input
            id="forgot-email"
            type="email"
            placeholder="you@company.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>

        <button type="submit" className="forgot-submit" disabled={submitting}>
          {submitting ? 'Sending link...' : 'Send Reset Link'}
        </button>
      </form>

      <footer className="forgot-footer">
        <Link to="/login" className="forgot-link">
          Back to sign in
        </Link>
      </footer>
    </div>
  );
};

export default ForgotPassword;
