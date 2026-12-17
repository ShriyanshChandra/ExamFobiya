import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';

/**
 * Event handlers attached to protected content regions for non-admin users
 * to block right-click menus, copying, cutting, and drag operations.
 */
export const PROTECTED_INTERACTION_HANDLERS = {
  onContextMenu: (event) => event.preventDefault(),
  onCopy: (event) => event.preventDefault(),
  onCut: (event) => event.preventDefault(),
  onDragStart: (event) => event.preventDefault()
};

const isEditableTarget = (target) =>
  target instanceof Element &&
  Boolean(target.closest('input, textarea, select, [contenteditable="true"]'));

/**
 * Shared geometry and visibility check for full-area or top-bar protection overlays
 * (transparent interaction masks and repeating forensic watermarks).
 */
const verifyOverlayElement = (
  containerEl,
  overlayEl,
  {
    expectedCoverage = 'full',
    minTopBarHeight = 48,
    requirePointerEventsAuto = true,
    minOpacity = 0,
    requireBackgroundImage = false,
    requireUserSelectNone = false
  } = {}
) => {
  if (!containerEl || !overlayEl || !containerEl.contains(overlayEl)) {
    return false;
  }

  const overlayStyle = window.getComputedStyle(overlayEl);
  if (
    overlayStyle.display === 'none' ||
    overlayStyle.visibility === 'hidden' ||
    (requirePointerEventsAuto && overlayStyle.pointerEvents !== 'auto')
  ) {
    return false;
  }

  if (minOpacity > 0) {
    const opacityValue = Number(overlayStyle.opacity);
    if (Number.isNaN(opacityValue) || opacityValue < minOpacity) {
      return false;
    }
  }

  if (
    requireBackgroundImage &&
    (!overlayStyle.backgroundImage || overlayStyle.backgroundImage === 'none')
  ) {
    return false;
  }

  const zIndexValue = Number(overlayStyle.zIndex);
  if (overlayStyle.zIndex === 'auto' || Number.isNaN(zIndexValue) || zIndexValue < 1) {
    return false;
  }

  if (requireUserSelectNone) {
    const containerStyle = window.getComputedStyle(containerEl);
    const hasStandard =
      typeof containerStyle.userSelect === 'string' && containerStyle.userSelect !== '';
    const hasWebkit =
      typeof containerStyle.webkitUserSelect === 'string' &&
      containerStyle.webkitUserSelect !== '';

    if (
      (hasStandard && containerStyle.userSelect !== 'none') ||
      (hasWebkit && containerStyle.webkitUserSelect !== 'none') ||
      (!hasStandard && !hasWebkit)
    ) {
      return false;
    }
  }

  const innerWidth = containerEl.clientWidth;
  const innerHeight = containerEl.clientHeight;
  if (innerWidth <= 4 || innerHeight <= 4) {
    return true;
  }

  const containerRect = containerEl.getBoundingClientRect();
  const overlayRect = overlayEl.getBoundingClientRect();
  const tolerance = 4;

  if (
    Math.abs(overlayRect.width - innerWidth) > tolerance ||
    overlayRect.left < containerRect.left - tolerance ||
    overlayRect.left > containerRect.left + tolerance ||
    overlayRect.top < containerRect.top - tolerance ||
    overlayRect.top > containerRect.top + tolerance
  ) {
    return false;
  }

  if (expectedCoverage === 'full') {
    return Math.abs(overlayRect.height - innerHeight) <= tolerance;
  }

  if (expectedCoverage === 'top-bar') {
    return overlayRect.height >= Math.min(minTopBarHeight, innerHeight);
  }

  return true;
};

/**
 * Verifies that a transparent overlay mask remains intact, visible to pointer
 * events, properly layered, and sized to its container (or top toolbar strip).
 */
export const verifyMaskIntegrity = (
  containerEl,
  maskEl,
  {
    expectedCoverage = 'full',
    minTopBarHeight = 48,
    requireUserSelectNone = false
  } = {}
) =>
  verifyOverlayElement(containerEl, maskEl, {
    expectedCoverage,
    minTopBarHeight,
    requirePointerEventsAuto: true,
    requireUserSelectNone
  });

/**
 * Verifies that a user-identifying watermark overlay remains attached, visible,
 * opaque enough to read, and covering the full protected container.
 */
export const verifyWatermarkIntegrity = (containerEl, watermarkEl) =>
  verifyOverlayElement(containerEl, watermarkEl, {
    expectedCoverage: 'full',
    requirePointerEventsAuto: false,
    minOpacity: 0.5,
    requireBackgroundImage: true
  });

/**
 * Monitors protected DOM subtrees for DevTools DOM/attribute/text edits and
 * periodically verifies mask/watermark geometry and computed CSS integrity.
 */
export const useTamperGuard = ({
  enabled,
  observeRefs = [],
  integrityChecks = [],
  onTamper,
  resetKey = ''
}) => {
  const onTamperRef = useRef(onTamper);
  const observeRefsRef = useRef(observeRefs);
  const integrityChecksRef = useRef(integrityChecks);

  onTamperRef.current = onTamper;
  observeRefsRef.current = observeRefs;
  integrityChecksRef.current = integrityChecks;

  const runIntegrityChecks = useCallback(() => {
    if (!enabled) return true;
    for (const check of integrityChecksRef.current) {
      if (typeof check === 'function' && !check()) {
        onTamperRef.current?.();
        return false;
      }
    }
    return true;
  }, [enabled]);

  useLayoutEffect(() => {
    if (!enabled) return undefined;

    let active = true;
    const triggerTamper = () => {
      if (!active) return;
      active = false;
      onTamperRef.current?.();
    };

    const observers = [];
    for (const ref of observeRefsRef.current) {
      const target = ref?.current;
      if (!target) continue;

      const observer = new MutationObserver((mutations) => {
        for (const mutation of mutations) {
          if (
            mutation.type === 'attributes' ||
            mutation.type === 'childList' ||
            mutation.type === 'characterData'
          ) {
            triggerTamper();
            break;
          }
        }
      });

      observer.observe(target, {
        attributes: true,
        childList: true,
        characterData: true,
        subtree: true
      });
      observers.push(observer);
    }

    const resizeObserver =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => {
            if (active) runIntegrityChecks();
          })
        : null;

    if (resizeObserver) {
      for (const ref of observeRefsRef.current) {
        if (ref?.current) resizeObserver.observe(ref.current);
      }
    }

    const rafId = window.requestAnimationFrame(() => {
      if (active) runIntegrityChecks();
    });
    const intervalId = window.setInterval(() => {
      if (active) runIntegrityChecks();
    }, 900);

    return () => {
      active = false;
      window.cancelAnimationFrame(rafId);
      window.clearInterval(intervalId);
      resizeObserver?.disconnect();
      for (const observer of observers) {
        observer.takeRecords();
        observer.disconnect();
      }
    };
  }, [enabled, resetKey, runIntegrityChecks]);

  return runIntegrityChecks;
};

/**
 * Prevents document-level copy, cut, and selection-start when a user attempts
 * to copy or select across protected elements, while keeping form inputs usable.
 */
export const useProtectedCopyBlock = (
  enabled,
  protectedSelector = '.solved-pyq-protected-area'
) => {
  useEffect(() => {
    if (!enabled || typeof document === 'undefined') return undefined;

    const selectionTouchesProtected = () => {
      const selection = window.getSelection?.();
      if (!selection || selection.isCollapsed) return false;

      const protectedElements = document.querySelectorAll(protectedSelector);
      for (const element of protectedElements) {
        if (selection.containsNode(element, true)) {
          return true;
        }
      }
      return false;
    };

    const handleCopyOrCut = (event) => {
      if (isEditableTarget(event.target)) return;
      const targetInProtected =
        event.target instanceof Element && Boolean(event.target.closest(protectedSelector));

      if (targetInProtected || selectionTouchesProtected()) {
        event.preventDefault();
      }
    };

    const handleSelectStart = (event) => {
      if (isEditableTarget(event.target)) return;
      if (event.target instanceof Element && event.target.closest(protectedSelector)) {
        event.preventDefault();
      }
    };

    document.addEventListener('copy', handleCopyOrCut);
    document.addEventListener('cut', handleCopyOrCut);
    document.addEventListener('selectstart', handleSelectStart);

    return () => {
      document.removeEventListener('copy', handleCopyOrCut);
      document.removeEventListener('cut', handleCopyOrCut);
      document.removeEventListener('selectstart', handleSelectStart);
    };
  }, [enabled, protectedSelector]);
};

/**
 * Best-effort browser and mobile-web screen-capture deterrent suite:
 * - Obscures protected content behind a blackout curtain on visibility loss,
 *   window blur (app switcher / notification shade / capture tools), and pagehide.
 * - Blocks screenshot, print, save, view-source, copy, and DevTools shortcuts.
 * - Toggles print-protection body class so @media print hides protected Q&As.
 * - Produces a user-identifying watermark string for forensic deterrence.
 */
export const useScreenCaptureDeterrent = ({ enabled, user }) => {
  const [visibilityObscured, setVisibilityObscured] = useState(() =>
    typeof document !== 'undefined' ? document.visibilityState !== 'visible' : false
  );
  const [captureLockActive, setCaptureLockActive] = useState(false);
  const lockTimerRef = useRef(null);

  const watermarkText = useMemo(() => {
    const identity =
      user?.email || user?.username || user?.displayName || user?.uid || 'Protected Reader';
    return `${String(identity).trim().slice(0, 48)} | ExamFobiya`;
  }, [user?.email, user?.username, user?.displayName, user?.uid]);

  useEffect(() => {
    if (!enabled || typeof document === 'undefined' || typeof window === 'undefined') {
      setVisibilityObscured(false);
      setCaptureLockActive(false);
      if (typeof document !== 'undefined') {
        document.body.classList.remove('solved-pyq-print-protected');
      }
      return undefined;
    }

    document.body.classList.add('solved-pyq-print-protected');

    const triggerCaptureLock = () => {
      setCaptureLockActive(true);
      if (lockTimerRef.current) {
        window.clearTimeout(lockTimerRef.current);
      }
      lockTimerRef.current = window.setTimeout(() => {
        setCaptureLockActive(false);
        lockTimerRef.current = null;
      }, 2500);
    };

    const syncVisibility = () => {
      const hidden = document.hidden || document.visibilityState !== 'visible';
      setVisibilityObscured(hidden);
    };

    const handleWindowBlur = () => {
      setVisibilityObscured(true);
    };

    const handleWindowRestore = () => {
      if (!document.hidden && document.visibilityState === 'visible') {
        setVisibilityObscured(false);
      }
    };

    const handleKeyGuard = (event) => {
      const key = String(event.key || '').toLowerCase();
      const code = String(event.code || '').toLowerCase();
      const mod = event.ctrlKey || event.metaKey;
      const inEditable = isEditableTarget(event.target);

      const isPrintScreen =
        key === 'printscreen' || code === 'printscreen' || event.keyCode === 44;
      const isPrintShortcut = mod && key === 'p';
      const isSaveShortcut = mod && key === 's' && !event.shiftKey;
      const isBrowserCapture =
        (mod && event.shiftKey && (key === 's' || key === '3' || key === '4' || key === '5')) ||
        (event.metaKey && event.shiftKey && (key === '3' || key === '4' || key === '5'));
      const isViewSourceOrInspect =
        key === 'f12' ||
        (mod && key === 'u') ||
        (mod && event.shiftKey && (key === 'i' || key === 'j' || key === 'c'));
      const isBlockedCopyShortcut =
        !inEditable && mod && !event.shiftKey && (key === 'c' || key === 'x' || key === 'a');

      if (isPrintScreen || isBrowserCapture || isPrintShortcut) {
        event.preventDefault();
        event.stopPropagation();
        triggerCaptureLock();
        if (isPrintScreen && navigator.clipboard?.writeText) {
          navigator.clipboard.writeText('').catch(() => {});
        }
        return;
      }

      if (isSaveShortcut || isViewSourceOrInspect || isBlockedCopyShortcut) {
        event.preventDefault();
        event.stopPropagation();
      }
    };

    const handleBeforePrint = () => {
      triggerCaptureLock();
    };

    document.addEventListener('visibilitychange', syncVisibility);
    document.addEventListener('freeze', handleWindowBlur);
    window.addEventListener('pagehide', handleWindowBlur);
    window.addEventListener('pageshow', handleWindowRestore);
    window.addEventListener('blur', handleWindowBlur);
    window.addEventListener('focus', handleWindowRestore);
    window.addEventListener('pointerdown', handleWindowRestore, { passive: true });
    window.addEventListener('touchstart', handleWindowRestore, { passive: true });
    window.addEventListener('beforeprint', handleBeforePrint);
    window.addEventListener('keydown', handleKeyGuard, { capture: true });
    window.addEventListener('keyup', handleKeyGuard, { capture: true });

    return () => {
      document.body.classList.remove('solved-pyq-print-protected');
      if (lockTimerRef.current) {
        window.clearTimeout(lockTimerRef.current);
        lockTimerRef.current = null;
      }
      document.removeEventListener('visibilitychange', syncVisibility);
      document.removeEventListener('freeze', handleWindowBlur);
      window.removeEventListener('pagehide', handleWindowBlur);
      window.removeEventListener('pageshow', handleWindowRestore);
      window.removeEventListener('blur', handleWindowBlur);
      window.removeEventListener('focus', handleWindowRestore);
      window.removeEventListener('pointerdown', handleWindowRestore);
      window.removeEventListener('touchstart', handleWindowRestore);
      window.removeEventListener('beforeprint', handleBeforePrint);
      window.removeEventListener('keydown', handleKeyGuard, { capture: true });
      window.removeEventListener('keyup', handleKeyGuard, { capture: true });
    };
  }, [enabled]);

  const isObscured = enabled && (visibilityObscured || captureLockActive);
  const obscureReason = captureLockActive ? 'capture-shortcut' : 'inactive';

  return { isObscured, obscureReason, watermarkText };
};
