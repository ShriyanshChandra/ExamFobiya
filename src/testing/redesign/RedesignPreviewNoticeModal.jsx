import React, { useEffect } from 'react';
import ReactDOM from 'react-dom';
import { Link } from 'react-router-dom';
import './redesignTokens.css';
import './RedesignEditors.css';

const RedesignPreviewNoticeModal = ({
  isOpen,
  onClose,
  targetPath = '/',
  targetState = undefined,
}) => {
  useEffect(() => {
    if (!isOpen) return undefined;

    const prevBody = document.body.style.overflow;
    const prevHtml = document.documentElement.style.overflow;
    document.body.style.overflow = 'hidden';
    document.documentElement.style.overflow = 'hidden';

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevBody;
      document.documentElement.style.overflow = prevHtml;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return ReactDOM.createPortal(
    <div className="ef-redesign-root ef-modal-portal-host">
      <div
        className="ef-preview-notice-backdrop"
        role="dialog"
        aria-modal="true"
        aria-labelledby="ef-preview-notice-title"
        onClick={onClose}
      >
        <div
          className="ef-preview-notice-modal"
          onClick={(event) => event.stopPropagation()}
        >
          <div className="ef-preview-notice-head">
            <span className="ef-pill ef-pill-highlight">Preview Only</span>
            <button
              type="button"
              className="ef-preview-notice-close"
              onClick={onClose}
              aria-label="Close notice"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            </button>
          </div>

          <h2 id="ef-preview-notice-title" className="ef-preview-notice-title">
            Changes disabled in Examfobiya 3.0 preview
          </h2>

          <p className="ef-preview-notice-text">
            These functionalities are not live right now under Examfobiya 3.0. If you want to make changes, you can do it by going back to{' '}
            <Link
              to={targetPath}
              state={targetState}
              className="ef-preview-notice-link"
              onClick={onClose}
            >
              Examfobiya 2.0
            </Link>
            .
          </p>

          <div className="ef-preview-notice-actions">
            <button
              type="button"
              className="ef-btn ef-btn-outline ef-btn-sm"
              onClick={onClose}
            >
              Stay in Preview
            </button>
            <Link
              to={targetPath}
              state={targetState}
              className="ef-btn ef-btn-primary ef-btn-sm"
              onClick={onClose}
            >
              Go to Examfobiya 2.0
            </Link>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
};

export default RedesignPreviewNoticeModal;
