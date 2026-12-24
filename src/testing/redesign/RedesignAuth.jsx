import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import useSEO from '../../utils/useSEO';
import RedesignShell from './RedesignShell';
import { REDESIGN_ROUTES } from './redesignRoutes';
import './RedesignPages.css';

const RedesignAuth = ({ initialMode = 'login' }) => {
  const isRegister = initialMode === 'register';
  const navigate = useNavigate();
  const { user, login, register, loginWithGoogle, logout } = useAuth();

  const [email, setEmail] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useSEO({
    title: `${isRegister ? 'Register' : 'Sign In'} — ExamFobiya 3.0 Preview`,
    description: 'Testing Lab preview of the ExamFobiya 3.0 sign-in and registration experience.',
    path: isRegister ? REDESIGN_ROUTES.register : REDESIGN_ROUTES.login,
    noindex: true,
    nofollow: true,
  });

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      if (isRegister) {
        await register(email.trim(), password, username.trim());
      } else {
        await login(email.trim(), password);
      }
      navigate(REDESIGN_ROUTES.welcome);
    } catch (err) {
      setError(err?.message || 'Authentication failed. Please check your credentials.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogle = async () => {
    setError('');
    setSubmitting(true);
    try {
      await loginWithGoogle();
      navigate(REDESIGN_ROUTES.welcome);
    } catch (err) {
      setError(err?.message || 'Google sign-in failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <RedesignShell>
      <div className="ef-auth-page">
        <div className="ef-container">
          <div className="ef-auth-shell">
            <div className="ef-auth-aside">
              <div>
                <span className="ef-pill ef-pill-accent">ExamFobiya 3.0</span>
                <h1>{isRegister ? 'Create your study account.' : 'Welcome back to your study desk.'}</h1>
                <p>
                  Access previous year question papers, full syllabus indexes, copyable programming solutions, and university-organized solved PYQs across BCA, DCA, and PGDCA.
                </p>
              </div>

              <ul className="ef-clean-list" style={{ fontSize: '0.88rem' }}>
                <li>Organized across 7 light, dark, and reading themes</li>
                <li>Direct access to textbooks, PDFs, and solved answers</li>
                <li>Saved preferences and bookmarks synced cleanly</li>
              </ul>
            </div>

            <div className="ef-auth-form-pane">
              {user ? (
                <div>
                  <span className="ef-pill ef-pill-highlight">Active Session</span>
                  <h2 style={{ margin: '0.75rem 0 0.4rem', fontSize: '1.4rem' }}>
                    Signed in as {user.username || user.email}
                  </h2>
                  <p style={{ margin: '0 0 1.35rem', color: 'var(--ef-text-muted)', fontSize: '0.92rem' }}>
                    {user.email} ({user.role || 'user'})
                  </p>
                  <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
                    <Link to={REDESIGN_ROUTES.home} className="ef-btn ef-btn-primary">
                      Open 3.0 Home
                    </Link>
                    <Link to={REDESIGN_ROUTES.settings} className="ef-btn ef-btn-outline">
                      Account Settings
                    </Link>
                    <button
                      type="button"
                      className="ef-btn ef-btn-ghost"
                      onClick={() => logout()}
                    >
                      Sign out
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <div className="ef-auth-tabs" role="tablist">
                    <Link
                      to={REDESIGN_ROUTES.login}
                      className={`ef-auth-tab${!isRegister ? ' is-active' : ''}`}
                    >
                      Sign In
                    </Link>
                    <Link
                      to={REDESIGN_ROUTES.register}
                      className={`ef-auth-tab${isRegister ? ' is-active' : ''}`}
                    >
                      Create Account
                    </Link>
                  </div>

                  <form className="ef-form-stack" onSubmit={handleSubmit}>
                    {error && <div className="ef-alert ef-alert-error">{error}</div>}

                    {isRegister && (
                      <div className="ef-field">
                        <label htmlFor="ef-auth-username">Username</label>
                        <input
                          id="ef-auth-username"
                          className="ef-input"
                          type="text"
                          required
                          value={username}
                          onChange={(e) => setUsername(e.target.value)}
                          placeholder="e.g. ananya_bca"
                        />
                      </div>
                    )}

                    <div className="ef-field">
                      <label htmlFor="ef-auth-email">Email Address</label>
                      <input
                        id="ef-auth-email"
                        className="ef-input"
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@example.com"
                      />
                    </div>

                    <div className="ef-field">
                      <label htmlFor="ef-auth-password">Password</label>
                      <input
                        id="ef-auth-password"
                        className="ef-input"
                        type="password"
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Enter password"
                      />
                    </div>

                    {!isRegister && (
                      <div style={{ textAlign: 'right' }}>
                        <Link to={REDESIGN_ROUTES.resetPassword} className="ef-text-link" style={{ fontSize: '0.82rem' }}>
                          Forgot password?
                        </Link>
                      </div>
                    )}

                    <button type="submit" className="ef-btn ef-btn-primary" disabled={submitting}>
                      {submitting
                        ? 'Please wait...'
                        : isRegister
                          ? 'Create Account'
                          : 'Sign In'}
                    </button>
                  </form>

                  <div className="ef-divider-row">or continue with</div>

                  <button
                    type="button"
                    className="ef-btn ef-btn-outline"
                    onClick={handleGoogle}
                    disabled={submitting}
                    style={{ width: '100%' }}
                  >
                    Continue with Google
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </RedesignShell>
  );
};

export default RedesignAuth;
