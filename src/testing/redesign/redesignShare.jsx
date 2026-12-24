import React, { useCallback, useEffect, useRef, useState } from 'react';
import { REDESIGN_ROUTES } from './redesignRoutes';

export const ShareIcon = ({ size = 15 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <circle cx="18" cy="5" r="3" />
    <circle cx="6" cy="12" r="3" />
    <circle cx="18" cy="19" r="3" />
    <line x1="8.59" y1="13.51" x2="15.42" y2="17.49" />
    <line x1="15.41" y1="6.51" x2="8.59" y2="10.49" />
  </svg>
);

export const CheckIcon = ({ size = 15 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.4"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <polyline points="20 6 9 17 4 12" />
  </svg>
);

const getOrigin = () => (typeof window !== 'undefined' ? window.location.origin : '');

export const getBookShareUrl = (bookId) =>
  `${getOrigin()}${REDESIGN_ROUTES.books}?book=${encodeURIComponent(String(bookId || ''))}`;

export const getQuestionPdfShareUrl = (pdfKey) =>
  `${getOrigin()}${REDESIGN_ROUTES.questions}?pdf=${encodeURIComponent(String(pdfKey || ''))}`;

export const getSolutionShareUrl = (bookId, solutionId) =>
  `${getOrigin()}${REDESIGN_ROUTES.programmingSolutions}?book=${encodeURIComponent(
    String(bookId || '')
  )}&solution=${encodeURIComponent(String(solutionId || ''))}`;

export const getSolvedPyqShareUrl = (pyqId) =>
  `${getOrigin()}${REDESIGN_ROUTES.solvedPyqs}?item=${encodeURIComponent(String(pyqId || ''))}`;

export const copyTextToClipboard = async (text) => {
  if (!text) return false;
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall through to legacy textarea copy
  }

  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.top = '-9999px';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
};

export const useShareLink = (timeoutMs = 1800) => {
  const [copiedKey, setCopiedKey] = useState('');
  const timerRef = useRef(null);

  useEffect(
    () => () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    },
    []
  );

  const shareUrl = useCallback(
    async (url, key = url) => {
      const ok = await copyTextToClipboard(url);
      if (ok) {
        setCopiedKey(key);
        if (timerRef.current) window.clearTimeout(timerRef.current);
        timerRef.current = window.setTimeout(() => {
          setCopiedKey((current) => (current === key ? '' : current));
        }, timeoutMs);
      }
      return ok;
    },
    [timeoutMs]
  );

  return { copiedKey, shareUrl };
};

export const RedesignShareButton = ({
  url,
  shareKey,
  label = 'Share',
  ariaLabel = 'Copy share link',
  iconOnly = false,
  className = '',
  iconSize = 15,
  onShare,
  copied: controlledCopied,
}) => {
  const { copiedKey, shareUrl } = useShareLink();
  const isCopied =
    typeof controlledCopied === 'boolean'
      ? controlledCopied
      : Boolean(url && copiedKey === (shareKey || url));

  const handleClick = async (event) => {
    event.stopPropagation();
    event.preventDefault();
    if (typeof onShare === 'function') {
      await onShare(url, shareKey || url);
    } else if (url) {
      await shareUrl(url, shareKey || url);
    }
  };

  return (
    <button
      type="button"
      className={`${className}${iconOnly ? ' ef-share-icon-only' : ''}${isCopied ? ' is-copied' : ''}`.trim()}
      onClick={handleClick}
      onKeyDown={(event) => event.stopPropagation()}
      aria-label={isCopied ? 'Link copied to clipboard' : ariaLabel}
      title={isCopied ? 'Link copied' : ariaLabel}
    >
      {isCopied ? <CheckIcon size={iconSize} /> : <ShareIcon size={iconSize} />}
      {!iconOnly && <span>{isCopied ? 'Link copied' : label}</span>}
      {iconOnly && isCopied && (
        <span className="ef-share-copied-pill" role="status" aria-live="polite">
          Link copied
        </span>
      )}
    </button>
  );
};

export const RedesignSharedBanner = ({ label, actionLabel, onViewAll }) => (
  <div className="ef-shared-banner" role="region" aria-label="Shared item view">
    <div className="ef-shared-banner-copy">
      <ShareIcon size={15} />
      <span>{label}</span>
    </div>
    <button type="button" className="ef-btn ef-btn-outline ef-btn-sm" onClick={onViewAll}>
      {actionLabel}
    </button>
  </div>
);
