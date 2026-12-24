import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { sendPasswordResetEmail } from 'firebase/auth';
import { auth } from '../../firebase';
import useSEO from '../../utils/useSEO';
import RedesignShell from './RedesignShell';
import { REDESIGN_ROUTES } from './redesignRoutes';
import './RedesignPages.css';

const RedesignResetPassword = () => {
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState({ type: '', message: '' });
  const [sending, setSending] = useState(false);

  useSEO({
    title: 'Reset Password — ExamFobiya 3.0 Preview',
    description: 'Testing Lab preview of the ExamFobiya 3.0 password reset page.',
    path: REDESIGN_ROUTES.resetPassword,
    noindex: true,
    nofollow: true,
  });

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSending(true);
    setStatus({ type: '', message: '' });
    try {
      await sendPasswordResetEmail(auth, email.trim());
      setStatus({
        type: 'success',
        message: 'If an account matches this email, a password reset link has been sent.',
      });
    } catch (err) {
      setStatus({
        type: 'error',
        message: err?.message || 'Could not send reset email right now.',
      });
    } finally {
      setSending(false);
    }
  };

  return (
    <RedesignShell>
      <div className="ef-container">
        <div className="ef-center-card" style={{ textAlign: 'left' }}>
          <span className="ef-pill ef-pill-neutral">Account Recovery</span>
          <h1>Reset your password</h1>
          <p>Enter the email linked to your ExamFobiya account to receive a password reset link.</p>

          <form className="ef-form-stack" onSubmit={handleSubmit}>
            {status.message && (
              <div className={`ef-alert ef-alert-${status.type}`}>{status.message}</div>
            )}

            <div className="ef-field">
              <label htmlFor="ef-reset-email">Email Address</label>
              <input
                id="ef-reset-email"
                type="email"
                className="ef-input"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
              />
            </div>

            <button type="submit" className="ef-btn ef-btn-primary" disabled={sending}>
              {sending ? 'Sending...' : 'Send Reset Link'}
            </button>
          </form>

          <div style={{ marginTop: '1.25rem', textAlign: 'center' }}>
            <Link to={REDESIGN_ROUTES.login} className="ef-text-link">
              Back to Sign In
            </Link>
          </div>
        </div>
      </div>
    </RedesignShell>
  );
};

export default RedesignResetPassword;
