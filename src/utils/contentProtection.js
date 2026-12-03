import { useCallback, useEffect, useLayoutEffect, useRef } from 'react';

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
) => {
  if (!containerEl || !maskEl || !containerEl.contains(maskEl)) {
    return false;
  }

  const maskStyle = window.getComputedStyle(maskEl);
  if (
    maskStyle.display === 'none' ||
    maskStyle.visibility === 'hidden' ||
    maskStyle.pointerEvents !== 'auto'
  ) {
    return false;
  }

  const zIndexValue = Number(maskStyle.zIndex);
  if (maskStyle.zIndex === 'auto' || Number.isNaN(zIndexValue) || zIndexValue < 1) {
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
  const maskRect = maskEl.getBoundingClientRect();
  const tolerance = 4;

  if (
    Math.abs(maskRect.width - innerWidth) > tolerance ||
    maskRect.left < containerRect.left - tolerance ||
    maskRect.left > containerRect.left + tolerance ||
    maskRect.top < containerRect.top - tolerance ||
    maskRect.top > containerRect.top + tolerance
  ) {
    return false;
  }

  if (expectedCoverage === 'full') {
    return Math.abs(maskRect.height - innerHeight) <= tolerance;
  }

  if (expectedCoverage === 'top-bar') {
    return maskRect.height >= Math.min(minTopBarHeight, innerHeight);
  }

  return true;
};

/**
 * Monitors protected DOM subtrees for DevTools DOM/attribute/text edits and
 * periodically verifies mask geometry/computed CSS integrity.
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

    const isEditableTarget = (target) =>
      target instanceof Element &&
      Boolean(target.closest('input, textarea, select, [contenteditable="true"]'));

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
