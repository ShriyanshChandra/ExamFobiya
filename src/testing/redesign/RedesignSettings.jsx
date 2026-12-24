import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { usePWAInstall } from '../../utils/usePWAInstall';
import useSEO from '../../utils/useSEO';
import RedesignShell from './RedesignShell';
import { markUsernameSeen } from './useRedesignBookmarks';
import { REDESIGN_ROUTES } from './redesignRoutes';
import './RedesignPages.css';

const RedesignSettings = () => {
  const { user, updateUsername, logout } = useAuth();
  const { hasNativePrompt, isInstalled, installApp } = usePWAInstall() || {};

  const [section, setSection] = useState('profile');
  const [draftName, setDraftName] = useState(user?.username || '');
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', message: '' });

  useEffect(() => {
    if (user?.uid && section === 'profile') {
      markUsernameSeen(user.uid);
    }
  }, [user?.uid, section]);

  useSEO({
    title: 'Settings — ExamFobiya 3.0 Preview',
    description: 'Testing Lab preview of the redesigned ExamFobiya Settings workspace.',
    path: REDESIGN_ROUTES.settings,
    noindex: true,
    nofollow: true,
  });

  const handleSaveName = async (event) => {
    event.preventDefault();
    if (!draftName.trim()) {
      setFeedback({ type: 'error', message: 'Username cannot be empty.' });
      return;
    }
    setSaving(true);
    setFeedback({ type: '', message: '' });
    try {
      await updateUsername(draftName.trim());
      setFeedback({ type: 'success', message: 'Username updated successfully.' });
    } catch (err) {
      setFeedback({ type: 'error', message: err?.message || 'Could not update username.' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <RedesignShell>
      <section className="ef-page-band">
        <div className="ef-container">
          <span className="ef-ws-kicker">Preferences</span>
          <h1 className="ef-ws-title">Account Settings</h1>
          <p className="ef-page-lead">
            Manage your profile, security options, and app installation preferences.
          </p>
        </div>
      </section>

      <div className="ef-container ef-settings-layout">
        <nav className="ef-settings-nav" aria-label="Settings sections">
          {[
            ['profile', 'Profile'],
            ['security', 'Security'],
            ['app', 'App & Install'],
          ].map(([key, label]) => (
            <button
              key={key}
              type="button"
              className={`ef-settings-nav-btn${section === key ? ' is-active' : ''}`}
              onClick={() => setSection(key)}
            >
              {label}
            </button>
          ))}
        </nav>

        <div>
          {section === 'profile' && (
            <div className="ef-settings-card">
              <h2>Profile Information</h2>
              <p>Update how your display name appears across ExamFobiya.</p>

              <div className="ef-kv-grid">
                <div className="ef-kv-box">
                  <span>Email Address</span>
                  <strong>{user?.email || 'Not available'}</strong>
                </div>
                <div className="ef-kv-box">
                  <span>Role</span>
                  <strong>{user?.role || 'user'}</strong>
                </div>
              </div>

              <form className="ef-form-stack" onSubmit={handleSaveName} style={{ maxWidth: '28rem' }}>
                {feedback.message && (
                  <div className={`ef-alert ef-alert-${feedback.type}`}>{feedback.message}</div>
                )}
                <div className="ef-field">
                  <label htmlFor="ef-settings-username">Username</label>
                  <input
                    id="ef-settings-username"
                    type="text"
                    className="ef-input"
                    value={draftName}
                    onChange={(e) => setDraftName(e.target.value)}
                  />
                </div>
                <button type="submit" className="ef-btn ef-btn-primary" style={{ alignSelf: 'flex-start' }} disabled={saving}>
                  {saving ? 'Saving...' : 'Save Changes'}
                </button>
              </form>
            </div>
          )}

          {section === 'security' && (
            <div className="ef-settings-card">
              <h2>Security &amp; Session</h2>
              <p>Reset your password or sign out from your active session.</p>
              <div style={{ display: 'flex', gap: '0.75rem' }}>
                <Link to={REDESIGN_ROUTES.resetPassword} className="ef-btn ef-btn-outline">
                  Reset Password
                </Link>
                <button type="button" className="ef-btn ef-btn-danger-outline" onClick={() => logout()}>
                  Sign Out
                </button>
              </div>
            </div>
          )}

          {section === 'app' && (
            <div className="ef-settings-card">
              <h2>Progressive Web App</h2>
              <p>Install ExamFobiya on your desktop for quick standalone access.</p>
              {isInstalled ? (
                <div className="ef-alert ef-alert-success">ExamFobiya is already installed on this device.</div>
              ) : hasNativePrompt ? (
                <button type="button" className="ef-btn ef-btn-primary" onClick={installApp}>
                  Install ExamFobiya App
                </button>
              ) : (
                <div className="ef-kv-box">
                  <span>Status</span>
                  <strong>Open in Chrome or Edge to install as a desktop app.</strong>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </RedesignShell>
  );
};

export default RedesignSettings;
