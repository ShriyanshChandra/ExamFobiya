import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import './RedesignPromoBanner.css';

const DISMISS_KEY = 'ef_v3_promo_dismissed';
const AUTO_DISMISS_MS = 7000;

const IconClose = () => (
  <svg
    width="15"
    height="15"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.4"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <line x1="18" y1="6" x2="6" y2="18" />
    <line x1="6" y1="6" x2="18" y2="18" />
  </svg>
);

const IconArrowRight = () => (
  <svg
    width="14"
    height="14"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.4"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <line x1="5" y1="12" x2="19" y2="12" />
    <polyline points="12 5 19 12 12 19" />
  </svg>
);

export function RedesignPromoBanner() {
  const { isActualAdmin, loading } = useAuth();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (loading || !isActualAdmin) {
      setVisible(false);
      return undefined;
    }

    try {
      if (window.sessionStorage.getItem(DISMISS_KEY) === 'true') {
        return undefined;
      }
    } catch {
      // Ignore storage access errors
    }

    setVisible(true);
    const timer = window.setTimeout(() => {
      setVisible(false);
    }, AUTO_DISMISS_MS);

    return () => window.clearTimeout(timer);
  }, [loading, isActualAdmin]);

  const handleDismiss = () => {
    setVisible(false);
    try {
      window.sessionStorage.setItem(DISMISS_KEY, 'true');
    } catch {
      // Ignore storage access errors
    }
  };

  if (loading || !isActualAdmin || !visible) return null;

  return (
    <div className="ef-v3-promo-toast" role="status" aria-live="polite">
      <div className="ef-v3-promo-inner">
        <span className="ef-v3-promo-badge">New</span>
        <span className="ef-v3-promo-text">Try new Examfobiya 3.0</span>
        <Link
          to="/testing/redesign"
          className="ef-v3-promo-cta"
          onClick={handleDismiss}
        >
          <span>Try 3.0</span>
          <IconArrowRight />
        </Link>
        <button
          type="button"
          className="ef-v3-promo-close"
          onClick={handleDismiss}
          aria-label="Close Examfobiya 3.0 notification"
          title="Close"
        >
          <IconClose />
        </button>
      </div>
      <div className="ef-v3-promo-progress" aria-hidden="true" />
    </div>
  );
}

export default RedesignPromoBanner;
