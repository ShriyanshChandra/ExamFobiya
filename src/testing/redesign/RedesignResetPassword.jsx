import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { confirmPasswordReset, verifyPasswordResetCode } from 'firebase/auth';
import { auth } from '../../firebase';
import { getApiUrl } from '../../utils/api';
import useSEO from '../../utils/useSEO';
import RedesignShell from './RedesignShell';
import { REDESIGN_ROUTES } from './redesignRoutes';
import './RedesignPages.css';
import './RedesignAuth.css';

const formatError = (err, fallback) => {
  const raw = err?.message;
  if (!raw || typeof raw !== 'string') return fallback;
  return raw.replace(/^Firebase:\s*/i, '').trim() || fallback;
};

const formatResendTimer = (seconds) => {
  const minutes = String(Math.floor(seconds / 60)).padStart(2, '0');
  const remaining = String(seconds % 60).padStart(2, '0');
  return `${minutes}:${remaining}`;
};

const RedesignResetPassword = () => {
  const [searchParams] = useSearchParams();
  const oobCode = searchParams.get('oobCode');

  // Supports both 2.0 backend OTP recovery flow and direct Firebase ?oobCode links
  const [step, setStep] = useState(oobCode ? 'verify-link' : 'email'); // 'verify-link' | 'invalid-link' | 'email' | 'otp' | 'new-password' | 'done'
  const [email, setEmail] = useState(searchParams.get('email') || '');
  const [enteredOtp, setEnteredOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [status, setStatus] = useState({ type: '', message: '' });
  const [busy, setBusy] = useState(false);
  const [resendTimer, setResendTimer] = useState(0);

  useSEO({
    title: 'Reset Password — ExamFobiya 3.0 Preview',
    description: 'Testing Lab preview of the ExamFobiya 3.0 password reset page.',
    path: REDESIGN_ROUTES.resetPassword,
    noindex: true,
    nofollow: true,
  });

  useEffect(() => {
    if (!oobCode) return;
    verifyPasswordResetCode(auth, oobCode)
      .then((verifiedEmail) => {
        if (verifiedEmail) setEmail(verifiedEmail);
        setStep('new-password');
      })
      .catch(() => {
        setStep('invalid-link');
      });
  }, [oobCode]);

  useEffect(() => {
    if (resendTimer <= 0) return undefined;
    const timer = window.setInterval(() => {
      setResendTimer((cur) => (cur <= 1 ? 0 : cur - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [resendTimer]);

  const sendResetOtp = async (targetEmail) => {
    const response = await fetch(getApiUrl('/send-otp'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: targetEmail, purpose: 'reset-password' }),
    });
    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.error || 'Failed to send verification code.');
    }
  };

  const handleSendOtp = async (event) => {
    event.preventDefault();
    const cleanEmail = email.trim();
    if (!cleanEmail) {
      setStatus({ type: 'error', message: 'Please enter your email address.' });
      return;
    }

    setBusy(true);
    setStatus({ type: '', message: '' });
    try {
      await sendResetOtp(cleanEmail);
      setEmail(cleanEmail);
      setResendTimer(120);
      setStep('otp');
    } catch (err) {
      setStatus({
        type: 'error',
        message: formatError(err, 'Could not send verification code right now.'),
      });
    } finally {
      setBusy(false);
    }
  };

  const handleVerifyOtp = (event) => {
    event.preventDefault();
    setStatus({ type: '', message: '' });
    if (enteredOtp.trim().length !== 6) {
      setStatus({ type: 'error', message: 'Please enter a valid 6-digit OTP code.' });
      return;
    }
    setStep('new-password');
  };

  const handleResendOtp = async () => {
    setBusy(true);
    setStatus({ type: '', message: '' });
    try {
      await sendResetOtp(email.trim());
      setResendTimer(120);
      setStatus({ type: 'success', message: 'A new verification code has been sent.' });
    } catch (err) {
      setStatus({
        type: 'error',
        message: formatError(err, 'Failed to resend verification code.'),
      });
    } finally {
      setBusy(false);
    }
  };

  const handleResetPassword = async (event) => {
    event.preventDefault();
    setStatus({ type: '', message: '' });

    if (newPassword.length < 6) {
      setStatus({ type: 'error', message: 'Password must be at least 6 characters long.' });
      return;
    }
    if (newPassword !== confirmPassword) {
      setStatus({ type: 'error', message: 'Passwords do not match.' });
      return;
    }

    setBusy(true);
    try {
      if (oobCode) {
        await confirmPasswordReset(auth, oobCode, newPassword);
      } else {
        const response = await fetch(getApiUrl('/api/reset-password'), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email: email.trim(),
            otp: enteredOtp.trim(),
            newPassword,
          }),
        });
        if (!response.ok) {
          const errorData = await response.json().catch(() => ({}));
          throw new Error(errorData.error || 'Failed to reset password.');
        }
      }
      setStatus({
        type: 'success',
        message: 'Password reset successfully. You can now sign in with your new password.',
      });
      setStep('done');
    } catch (err) {
      setStatus({
        type: 'error',
        message: formatError(err, 'Failed to reset password. Please try again.'),
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <RedesignShell>
      <div className="ef-container">
        <div className="ef-center-card" style={{ textAlign: 'left' }}>
          <span className="ef-pill ef-pill-neutral">Account Recovery</span>
          <h1>
            {step === 'otp'
              ? 'Verify your code'
              : step === 'new-password'
                ? 'Create a new password'
                : step === 'done'
                  ? 'Password updated'
                  : step === 'invalid-link'
                    ? 'Invalid or expired link'
                    : 'Reset your password'}
          </h1>

          {step === 'verify-link' && (
            <p>Verifying your password reset link...</p>
          )}

          {step === 'invalid-link' && (
            <p>
              This password reset link is invalid or has expired. You can request a new verification code below.
            </p>
          )}

          {step === 'email' && (
            <p>Enter the email linked to your ExamFobiya account to receive a 6-digit verification code.</p>
          )}

          {step === 'otp' && (
            <p>We sent a 6-digit verification code to <strong>{email}</strong>.</p>
          )}

          {step === 'new-password' && (
            <p>Choose a new password{email ? ` for ${email}` : ''} (minimum 6 characters).</p>
          )}

          {status.message && (
            <div
              className={`ef-alert ef-alert-${status.type || 'success'}`}
              role={status.type === 'error' ? 'alert' : 'status'}
              style={{ marginBottom: '1rem' }}
            >
              {status.message}
            </div>
          )}

          {step === 'invalid-link' && (
            <button
              type="button"
              className="ef-btn ef-btn-primary"
              style={{ width: '100%' }}
              onClick={() => {
                setStatus({ type: '', message: '' });
                setStep('email');
              }}
            >
              Request Verification Code
            </button>
          )}

          {step === 'email' && (
            <form className="ef-form-stack" onSubmit={handleSendOtp}>
              <div className="ef-field">
                <label htmlFor="ef-reset-email">Email Address</label>
                <input
                  id="ef-reset-email"
                  type="email"
                  className="ef-input"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="johndoe@example.com"
                />
              </div>

              <button type="submit" className="ef-btn ef-btn-primary" disabled={busy} style={{ width: '100%' }}>
                {busy ? 'Sending Code...' : 'Send Verification Code'}
              </button>
            </form>
          )}

          {step === 'otp' && (
            <form className="ef-form-stack" onSubmit={handleVerifyOtp}>
              <div className="ef-field">
                <label htmlFor="ef-reset-otp">6-Digit OTP Code</label>
                <input
                  id="ef-reset-otp"
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  className="ef-input"
                  required
                  autoComplete="one-time-code"
                  value={enteredOtp}
                  onChange={(e) => setEnteredOtp(e.target.value)}
                  placeholder="Enter 6-digit code"
                />
              </div>

              <button type="submit" className="ef-btn ef-btn-primary" disabled={busy} style={{ width: '100%' }}>
                Verify Code
              </button>

              <p className="ef-reset-step-hint">
                {resendTimer > 0
                  ? `Resend available in ${formatResendTimer(resendTimer)}`
                  : "Didn't receive the code?"}
              </p>

              <button
                type="button"
                className="ef-btn ef-btn-outline ef-btn-sm"
                onClick={handleResendOtp}
                disabled={busy || resendTimer > 0}
                style={{ alignSelf: 'center' }}
              >
                {busy && resendTimer === 0 ? 'Sending...' : 'Resend Code'}
              </button>
            </form>
          )}

          {step === 'new-password' && (
            <form className="ef-form-stack" onSubmit={handleResetPassword}>
              <div className="ef-field">
                <label htmlFor="ef-reset-new-password">New Password</label>
                <input
                  id="ef-reset-new-password"
                  type={showPassword ? 'text' : 'password'}
                  className="ef-input"
                  required
                  minLength={6}
                  autoComplete="new-password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                />
              </div>

              <div className="ef-field">
                <label htmlFor="ef-reset-confirm-password">Confirm Password</label>
                <input
                  id="ef-reset-confirm-password"
                  type={showPassword ? 'text' : 'password'}
                  className="ef-input"
                  required
                  minLength={6}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Repeat your new password"
                />
              </div>

              <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem', fontSize: '0.84rem', color: 'var(--ef-text-secondary)' }}>
                <input
                  type="checkbox"
                  checked={showPassword}
                  onChange={() => setShowPassword((v) => !v)}
                />
                <span>Show password</span>
              </label>

              <button type="submit" className="ef-btn ef-btn-primary" disabled={busy} style={{ width: '100%' }}>
                {busy ? 'Resetting Password...' : 'Reset Password'}
              </button>
            </form>
          )}

          <div style={{ marginTop: '1.25rem', display: 'flex', justifyContent: 'center', gap: '1rem', flexWrap: 'wrap' }}>
            {step === 'otp' && (
              <button
                type="button"
                className="ef-btn ef-btn-ghost ef-btn-sm"
                onClick={() => {
                  setStatus({ type: '', message: '' });
                  setStep('email');
                }}
              >
                Change Email
              </button>
            )}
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
