import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../../firebase';
import { useAuth } from '../../context/AuthContext';
import useSEO from '../../utils/useSEO';
import RedesignShell from './RedesignShell';
import RedesignBrandLogo from './RedesignBrandLogo';
import { REDESIGN_ROUTES } from './redesignRoutes';
import './RedesignPages.css';
import './RedesignAuth.css';

const AUTH_ERROR_MAP = {
  'auth/invalid-credential': 'Incorrect email or password. Please try again.',
  'auth/wrong-password': 'Incorrect email or password. Please try again.',
  'auth/user-not-found': 'No account was found for this email address.',
  'auth/invalid-email': 'Please enter a valid email address.',
  'auth/email-already-in-use': 'An account already exists with this email. Try signing in instead.',
  'auth/weak-password': 'Password must be at least 6 characters long.',
  'auth/too-many-requests': 'Too many attempts. Please wait a moment and try again.',
  'auth/network-request-failed': 'Network error. Check your connection and try again.',
};

const formatAuthError = (err, fallback) => {
  if (err?.code && AUTH_ERROR_MAP[err.code]) {
    return AUTH_ERROR_MAP[err.code];
  }
  const raw = err?.message;
  if (!raw || typeof raw !== 'string') return fallback;
  return raw.replace(/^Firebase:\s*/i, '').trim() || fallback;
};

const GoogleMark = () => (
  <svg viewBox="0 0 48 48" width="18" height="18" aria-hidden="true">
    <path
      fill="#FFC107"
      d="M43.611 20.083H42V20H24v8h11.303c-1.649 4.657-6.08 8-11.303 8-6.627 0-12-5.373-12-12s5.373-12 12-12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.046 6.053 29.268 4 24 4 12.955 4 4 12.955 4 24s8.955 20 20 20 20-8.955 20-20c0-1.341-.138-2.65-.389-3.917z"
    />
    <path
      fill="#FF3D00"
      d="M6.306 14.691l6.571 4.819C14.655 15.108 18.961 12 24 12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.046 6.053 29.268 4 24 4 16.318 4 9.656 8.337 6.306 14.691z"
    />
    <path
      fill="#4CAF50"
      d="M24 44c5.166 0 9.86-1.977 13.409-5.192l-6.19-5.238A11.91 11.91 0 0 1 24 36c-5.202 0-9.619-3.317-11.283-7.946l-6.522 5.025C9.505 39.556 16.227 44 24 44z"
    />
    <path
      fill="#1976D2"
      d="M43.611 20.083H42V20H24v8h11.303a12.04 12.04 0 0 1-4.087 5.571l.003-.002 6.19 5.238C36.971 39.205 44 34 44 24c0-1.341-.138-2.65-.389-3.917z"
    />
  </svg>
);

const EyeIcon = ({ off = false }) => (
  <svg
    width="17"
    height="17"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    {off ? (
      <>
        <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
        <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
        <line x1="1" y1="1" x2="23" y2="23" />
      </>
    ) : (
      <>
        <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
        <circle cx="12" cy="12" r="3" />
      </>
    )}
  </svg>
);

const FEATURES = [
  {
    title: 'Curated Textbooks & Syllabus',
    desc: 'Browse organized BCA, DCA, and PGDCA textbooks with full searchable topic indexes.',
    icon: (
      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
        <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
      </svg>
    ),
  },
  {
    title: 'Question Papers & Solved PYQs',
    desc: 'Read university exam papers inline and review structured previous-year Q&A answers.',
    icon: (
      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
        <polyline points="14 2 14 8 20 8" />
        <polyline points="9 15 11 17 15 13" />
      </svg>
    ),
  },
  {
    title: 'Code Solutions & Bookmarks',
    desc: 'Copy verified C, C++, C#, Java, and Python solutions and keep everything bookmarked.',
    icon: (
      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <polyline points="16 18 22 12 16 6" />
        <polyline points="8 6 2 12 8 18" />
      </svg>
    ),
  },
];

const RedesignAuth = ({ initialMode = 'login' }) => {
  const isRegister = initialMode === 'register';
  const navigate = useNavigate();
  const { user, isActualAdmin, login, register, loginWithGoogle, logout } = useAuth();

  const [email, setEmail] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [googleSubmitting, setGoogleSubmitting] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [previewForm, setPreviewForm] = useState(false);
  const [error, setError] = useState('');
  const [previewNotice, setPreviewNotice] = useState('');

  useEffect(() => {
    setError('');
    setPreviewNotice('');
    setPassword('');
    setConfirmPassword('');
    setShowPassword(false);
  }, [isRegister]);

  useSEO({
    title: `${isRegister ? 'Create Account' : 'Sign In'} — ExamFobiya 3.0 Preview`,
    description: 'Testing Lab preview of the redesigned ExamFobiya 3.0 sign-in and registration experience.',
    path: isRegister ? REDESIGN_ROUTES.register : REDESIGN_ROUTES.login,
    noindex: true,
    nofollow: true,
  });

  const navigateByRole = async (uid) => {
    try {
      const userDoc = await getDoc(doc(db, 'users', uid));
      if (userDoc.exists() && userDoc.data()?.role === 'admin') {
        navigate(REDESIGN_ROUTES.admin);
        return;
      }
    } catch {
      // Fall back to welcome screen if role lookup fails
    }
    navigate(REDESIGN_ROUTES.welcome);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setPreviewNotice('');

    if (showAdminPreviewToggle && previewForm) {
      setPreviewNotice('Preview mode: form submission is disabled while your active admin session is open.');
      return;
    }

    const cleanEmail = email.trim();
    if (!cleanEmail) {
      setError('Please enter your email address.');
      return;
    }

    if (isRegister) {
      if (password.length < 6) {
        setError('Password must be at least 6 characters long.');
        return;
      }
      if (password !== confirmPassword) {
        setError('Passwords do not match.');
        return;
      }
    }

    setSubmitting(true);
    try {
      if (isRegister) {
        const displayName = username.trim() || cleanEmail.split('@')[0] || 'Student';
        await register(cleanEmail, password, 'user', displayName);
        navigate(REDESIGN_ROUTES.welcome);
      } else {
        const cred = await login(cleanEmail, password);
        await navigateByRole(cred.user.uid);
      }
    } catch (err) {
      setError(formatAuthError(err, 'Authentication failed. Please check your credentials.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogle = async () => {
    setError('');
    setPreviewNotice('');

    if (showAdminPreviewToggle && previewForm) {
      setPreviewNotice('Preview mode: Google sign-in is disabled while your active admin session is open.');
      return;
    }

    setGoogleSubmitting(true);
    try {
      const cred = await loginWithGoogle();
      await navigateByRole(cred.user.uid);
    } catch (err) {
      setError(formatAuthError(err, 'Google sign-in failed.'));
    } finally {
      setGoogleSubmitting(false);
    }
  };

  const handleSignOut = async () => {
    setError('');
    setSigningOut(true);
    try {
      await logout();
    } catch (err) {
      setError(formatAuthError(err, 'Could not sign out right now. Please try again.'));
    } finally {
      setSigningOut(false);
    }
  };

  const sessionName = user?.username || user?.displayName || user?.email || 'Account';
  const sessionInitial = String(sessionName).trim().charAt(0).toUpperCase() || 'A';
  const busy = submitting || googleSubmitting;
  const showAdminPreviewToggle = Boolean(user && isActualAdmin);
  const showActiveSession = Boolean(user && !(isActualAdmin && previewForm));

  return (
    <RedesignShell>
      <section className="ef-auth-stage">
        <div className="ef-container-wide">
          <div className="ef-auth-card">
            {/* Left Academic Showcase */}
            <aside className="ef-auth-showcase">
              <div>
                <Link to={REDESIGN_ROUTES.home} className="ef-auth-brand" aria-label="ExamFobiya 3.0 Home">
                  <RedesignBrandLogo size={38} />
                  <span className="ef-brand-wordmark">ExamFobiya</span>
                </Link>

                <div>
                  <span className="ef-pill ef-pill-accent">ExamFobiya 3.0</span>
                  <h1>
                    {isRegister
                      ? 'Create your study desk.'
                      : 'Welcome back to your study desk.'}
                  </h1>
                  <p className="ef-auth-lead">
                    Sign in to unlock previous year question papers, full syllabus indexes, copyable code solutions, and university-organized solved PYQs built for exam clarity.
                  </p>
                </div>

                <div className="ef-auth-features">
                  {FEATURES.map((item) => (
                    <div key={item.title} className="ef-auth-feature">
                      <span className="ef-auth-feature-icon">{item.icon}</span>
                      <div className="ef-auth-feature-copy">
                        <strong>{item.title}</strong>
                        <span>{item.desc}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="ef-auth-meta-row">
                <span className="ef-pill ef-pill-neutral">BCA</span>
                <span className="ef-pill ef-pill-neutral">DCA</span>
                <span className="ef-pill ef-pill-neutral">PGDCA</span>
                <span className="ef-pill ef-pill-highlight">8 Reading Themes</span>
              </div>
            </aside>

            {/* Right Active Session or Auth Form */}
            <div className="ef-auth-pane">
              {showAdminPreviewToggle && (
                <div className="ef-auth-admin-preview">
                  <span className="ef-auth-admin-preview-label">Admin Preview</span>
                  <div className="ef-auth-admin-toggle" role="group" aria-label="Preview login or logged-out view">
                    <button
                      type="button"
                      aria-pressed={!previewForm}
                      className={`ef-auth-admin-toggle-btn${!previewForm ? ' is-active' : ''}`}
                      onClick={() => {
                        setError('');
                        setPreviewNotice('');
                        setPreviewForm(false);
                      }}
                    >
                      Logged-in View
                    </button>
                    <button
                      type="button"
                      aria-pressed={previewForm}
                      className={`ef-auth-admin-toggle-btn${previewForm ? ' is-active' : ''}`}
                      onClick={() => {
                        setError('');
                        setPreviewNotice('');
                        setPreviewForm(true);
                      }}
                    >
                      Logged-out View
                    </button>
                  </div>
                </div>
              )}

              {showActiveSession ? (
                <div className="ef-auth-session-card">
                  <span className="ef-pill ef-pill-highlight" style={{ alignSelf: 'flex-start' }}>
                    Active Session
                  </span>
                  <div className="ef-auth-pane-head" style={{ marginBottom: 0 }}>
                    <h2>You are already signed in</h2>
                    <p>Continue studying or manage your account preferences below.</p>
                  </div>

                  {error && (
                    <div className="ef-alert ef-alert-error" role="alert">
                      {error}
                    </div>
                  )}

                  <div className="ef-auth-session-profile">
                    <span className="ef-auth-session-avatar" aria-hidden="true">
                      {sessionInitial}
                    </span>
                    <div className="ef-auth-session-info">
                      <strong>{sessionName}</strong>
                      <span className="ef-auth-session-email">{user.email}</span>
                      <span className="ef-pill ef-pill-neutral ef-auth-session-role">
                        {user.role === 'admin' ? 'Administrator' : 'Member'}
                      </span>
                    </div>
                  </div>

                  <div className="ef-auth-session-actions">
                    <Link to={REDESIGN_ROUTES.home} className="ef-btn ef-btn-primary ef-btn-sm">
                      Open 3.0 Home
                    </Link>
                    <Link to={REDESIGN_ROUTES.bookmarks} className="ef-btn ef-btn-outline ef-btn-sm">
                      Bookmarks
                    </Link>
                    <Link to={REDESIGN_ROUTES.settings} className="ef-btn ef-btn-outline ef-btn-sm">
                      Settings
                    </Link>
                    <button
                      type="button"
                      className="ef-btn ef-btn-danger-outline ef-btn-sm"
                      onClick={handleSignOut}
                      disabled={signingOut}
                    >
                      {signingOut ? 'Signing Out...' : 'Sign Out'}
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  {showAdminPreviewToggle && previewForm && (
                    <div className="ef-auth-preview-bar" role="status">
                      <span>Previewing logged-out view while signed in</span>
                    </div>
                  )}

                  <div className="ef-auth-pane-head">
                    <h2>{isRegister ? 'Create an account' : 'Sign in to continue'}</h2>
                    <p>
                      {isRegister
                        ? 'Register as a student to access solved PYQs and bookmarks.'
                        : 'Enter your email and password or continue with Google.'}
                    </p>
                  </div>

                  <nav className="ef-auth-switch" aria-label="Authentication mode">
                    <Link
                      to={REDESIGN_ROUTES.login}
                      aria-current={!isRegister ? 'page' : undefined}
                      className={`ef-auth-switch-btn${!isRegister ? ' is-active' : ''}`}
                    >
                      Sign In
                    </Link>
                    <Link
                      to={REDESIGN_ROUTES.register}
                      aria-current={isRegister ? 'page' : undefined}
                      className={`ef-auth-switch-btn${isRegister ? ' is-active' : ''}`}
                    >
                      Create Account
                    </Link>
                  </nav>

                  <form className="ef-form-stack" onSubmit={handleSubmit}>
                    {previewNotice && (
                      <div className="ef-alert ef-alert-success" role="status">
                        {previewNotice}
                      </div>
                    )}

                    {error && (
                      <div className="ef-alert ef-alert-error" role="alert">
                        {error}
                      </div>
                    )}

                    {isRegister && (
                      <div className="ef-field">
                        <label htmlFor="ef-auth-username">Username</label>
                        <input
                          id="ef-auth-username"
                          name="username"
                          className="ef-input"
                          type="text"
                          autoComplete="username"
                          value={username}
                          onChange={(e) => setUsername(e.target.value)}
                          placeholder="e.g. John Doe"
                        />
                      </div>
                    )}

                    <div className="ef-field">
                      <label htmlFor="ef-auth-email">Email Address</label>
                      <input
                        id="ef-auth-email"
                        name="email"
                        className="ef-input"
                        type="email"
                        required
                        autoComplete="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="johndoe@example.com"
                      />
                    </div>

                    <div className="ef-field">
                      <div className="ef-auth-row-between">
                        <label htmlFor="ef-auth-password">Password</label>
                        {!isRegister && (
                          <Link
                            to={REDESIGN_ROUTES.resetPassword}
                            className="ef-text-link"
                            style={{ fontSize: '0.8rem' }}
                          >
                            Forgot password?
                          </Link>
                        )}
                      </div>
                      <div className="ef-auth-input-wrap">
                        <input
                          id="ef-auth-password"
                          name="password"
                          className="ef-input"
                          type={showPassword ? 'text' : 'password'}
                          required
                          minLength={isRegister ? 6 : undefined}
                          autoComplete={isRegister ? 'new-password' : 'current-password'}
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder={isRegister ? 'Minimum 6 characters' : 'Enter your password'}
                        />
                        <button
                          type="button"
                          className="ef-auth-eye-btn"
                          onClick={() => setShowPassword((v) => !v)}
                          aria-label={showPassword ? 'Hide password' : 'Show password'}
                        >
                          <EyeIcon off={showPassword} />
                        </button>
                      </div>
                    </div>

                    {isRegister && (
                      <div className="ef-field">
                        <label htmlFor="ef-auth-confirm-password">Confirm Password</label>
                        <input
                          id="ef-auth-confirm-password"
                          name="confirmPassword"
                          className="ef-input"
                          type={showPassword ? 'text' : 'password'}
                          required
                          minLength={6}
                          autoComplete="new-password"
                          value={confirmPassword}
                          onChange={(e) => setConfirmPassword(e.target.value)}
                          placeholder="Repeat your password"
                        />
                      </div>
                    )}

                    <button
                      type="submit"
                      className="ef-btn ef-btn-primary"
                      disabled={busy}
                      style={{ width: '100%', marginTop: '0.2rem' }}
                    >
                      {submitting
                        ? isRegister
                          ? 'Creating Account...'
                          : 'Signing In...'
                        : isRegister
                          ? 'Create Account'
                          : 'Sign In'}
                    </button>
                  </form>

                  <div className="ef-divider-row">or continue with</div>

                  <button
                    type="button"
                    className="ef-auth-google-btn"
                    onClick={handleGoogle}
                    disabled={busy}
                  >
                    {googleSubmitting ? <span className="ef-auth-spinner" /> : <GoogleMark />}
                    <span>{googleSubmitting ? 'Connecting to Google...' : 'Continue with Google'}</span>
                  </button>

                  <p className="ef-auth-foot-note">
                    {isRegister ? (
                      <>
                        Already have an account?{' '}
                        <Link to={REDESIGN_ROUTES.login} className="ef-text-link">
                          Sign in
                        </Link>
                      </>
                    ) : (
                      <>
                        New to ExamFobiya?{' '}
                        <Link to={REDESIGN_ROUTES.register} className="ef-text-link">
                          Create an account
                        </Link>
                      </>
                    )}
                  </p>
                </>
              )}
            </div>
          </div>
        </div>
      </section>
    </RedesignShell>
  );
};

export default RedesignAuth;
