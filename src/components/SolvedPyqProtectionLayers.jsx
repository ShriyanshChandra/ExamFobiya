import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useTheme } from '../context/ThemeContext';
import {
  PROTECTED_INTERACTION_HANDLERS,
  useTamperGuard,
  verifyMaskIntegrity,
  verifyWatermarkIntegrity
} from '../utils/contentProtection';

const DARK_THEMES = new Set(['dark', 'midnight', 'sunset']);

const escapeXml = (value) =>
  String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');

const buildWatermarkSvgUri = (watermarkText, isDarkTheme) => {
  const safeLabel = escapeXml(watermarkText || 'ExamFobiya Protected');
  const fill = isDarkTheme ? 'rgba(255,255,255,0.09)' : 'rgba(15,23,42,0.075)';
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="420" height="220" viewBox="0 0 420 220"><text x="210" y="110" text-anchor="middle" dominant-baseline="middle" transform="rotate(-24 210 110)" font-family="Quicksand, sans-serif" font-size="12" font-weight="700" fill="${fill}">${safeLabel}</text></svg>`;
  return `url("data:image/svg+xml;utf8,${encodeURIComponent(svg)}")`;
};

/**
 * Shared tamper-guarded container for Solved PYQs content.
 * Provides copy/selection blocking, a transparent interaction mask,
 * a user-identifying tiled watermark, and an automatic blackout privacy curtain.
 */
const SolvedPyqProtectedContainer = ({
  isAdmin = false,
  isObscured = false,
  obscureReason = 'inactive',
  watermarkText = '',
  resetKey = '',
  className = '',
  children
}) => {
  const { theme } = useTheme();
  const [isTampered, setIsTampered] = useState(false);
  const containerRef = useRef(null);
  const maskRef = useRef(null);
  const watermarkRef = useRef(null);

  useEffect(() => {
    if (isAdmin) {
      setIsTampered(false);
    }
  }, [isAdmin]);

  const isProtected = !isAdmin && !isTampered;
  const isDarkTheme = DARK_THEMES.has(theme);
  const watermarkStyle = useMemo(
    () => ({
      backgroundImage: buildWatermarkSvgUri(watermarkText, isDarkTheme)
    }),
    [watermarkText, isDarkTheme]
  );

  const runIntegrityCheck = useTamperGuard({
    enabled: isProtected && !isObscured,
    observeRefs: [containerRef],
    resetKey: `${resetKey}:${theme}:${watermarkText}`,
    integrityChecks: [
      () =>
        verifyMaskIntegrity(containerRef.current, maskRef.current, {
          expectedCoverage: 'full',
          requireUserSelectNone: true
        }),
      () => verifyWatermarkIntegrity(containerRef.current, watermarkRef.current)
    ],
    onTamper: () => setIsTampered(true)
  });

  if (isAdmin) {
    return <div className={className}>{children}</div>;
  }

  if (isTampered) {
    return (
      <div className="solved-pyq-tamper-notice" role="status">
        Content hidden due to inspection or page modification. Refresh the page to restore view.
      </div>
    );
  }

  const interactionHandlers = {
    ...PROTECTED_INTERACTION_HANDLERS,
    onPointerDown: runIntegrityCheck
  };

  return (
    <div
      className={`solved-pyq-protected-shell${isObscured ? ' is-obscured' : ''}${
        className ? ` ${className}` : ''
      }`}
    >
      <div
        ref={containerRef}
        className="solved-pyq-protected-area"
        {...interactionHandlers}
      >
        {children}
        <div
          ref={watermarkRef}
          className="solved-pyq-watermark"
          style={watermarkStyle}
          aria-hidden="true"
        />
        <div
          ref={maskRef}
          className="solved-pyq-content-mask"
          aria-hidden="true"
          {...interactionHandlers}
        />
      </div>

      {isObscured && (
        <div className="solved-pyq-privacy-curtain" role="status" aria-live="polite">
          <div className="solved-pyq-privacy-curtain-inner">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="28"
              height="28"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>
              <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
            </svg>
            <strong>Protected View Active</strong>
            <span>
              {obscureReason === 'capture-shortcut'
                ? 'Screenshots, printing, and copying are disabled for Solved PYQs.'
                : 'Content is hidden while switching apps or when the screen is inactive. Return to this tab to continue reading.'}
            </span>
          </div>
        </div>
      )}
    </div>
  );
};

export default SolvedPyqProtectedContainer;
