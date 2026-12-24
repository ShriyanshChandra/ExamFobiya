import React, { useEffect, useRef, useState } from 'react';
import { getEmbedUrl } from '../../components/PdfViewerModal';
import {
  PROTECTED_INTERACTION_HANDLERS,
  useTamperGuard,
  verifyMaskIntegrity,
} from '../../utils/contentProtection';

const escapeHtmlAttr = (value) =>
  String(value)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

/**
 * Inline, popup-free PDF preview component for ExamFobiya 3.0.
 * Preserves the exact Drive pop-out protection from PdfViewerModal:
 *   - No "Open in Drive" / pop-out button
 *   - Embed URL written dynamically into an inner sandbox frame (not exposed on outer iframe src)
 *   - Transparent top-bar mask covering the Drive pop-out button for non-admins
 *   - MutationObserver tamper guard throwing the user out of preview if the mask or DOM is altered
 */
const RedesignInlinePdfViewer = ({
  pdf,
  isAdmin = false,
  headerActions = null,
  onClose = null,
  onTamper = null,
  emptyTitle = 'Select a question paper',
  emptyMessage = 'Choose any paper from the list on the left to preview it right here.',
}) => {
  const shellRef = useRef(null);
  const bodyRef = useRef(null);
  const maskRef = useRef(null);
  const iframeRef = useRef(null);
  const [isTampered, setIsTampered] = useState(false);

  const pdfKey = pdf?.docPath || pdf?.id || pdf?.url || '';

  useEffect(() => {
    setIsTampered(false);
  }, [pdfKey, isAdmin]);

  const handleTamper = () => {
    if (typeof onTamper === 'function') {
      onTamper();
      return;
    }
    if (typeof onClose === 'function') {
      onClose();
      return;
    }
    setIsTampered(true);
  };

  const runIntegrityCheck = useTamperGuard({
    enabled: Boolean(pdf) && !isAdmin && !isTampered,
    observeRefs: [shellRef],
    resetKey: `${pdfKey}:${isAdmin}`,
    integrityChecks: [
      () =>
        verifyMaskIntegrity(bodyRef.current, maskRef.current, {
          expectedCoverage: 'top-bar',
          minTopBarHeight: 48,
        }),
    ],
    onTamper: handleTamper,
  });

  useEffect(() => {
    if (!pdf || isTampered || !iframeRef.current) return;

    try {
      const rawUrl = getEmbedUrl(pdf.url);
      const encoded = btoa(encodeURIComponent(rawUrl));
      const targetUrl = escapeHtmlAttr(decodeURIComponent(atob(encoded)));

      const doc = iframeRef.current.contentDocument || iframeRef.current.contentWindow?.document;
      if (doc) {
        doc.open();
        doc.write(`
          <!DOCTYPE html>
          <html>
            <head>
              <style>
                html, body { margin: 0; padding: 0; width: 100%; height: 100%; overflow: hidden; background: #f1f5f9; }
                iframe { width: 100%; height: 100%; border: none; }
              </style>
            </head>
            <body>
              <iframe src="${targetUrl}" allow="autoplay"></iframe>
            </body>
          </html>
        `);
        doc.close();
      }
    } catch (error) {
      console.error('Error loading inline PDF preview:', error);
    }
  }, [pdf, isTampered]);

  if (!pdf) {
    return (
      <div className="ef-inline-pdf-empty" role="status">
        <strong>{emptyTitle}</strong>
        <p>{emptyMessage}</p>
      </div>
    );
  }

  const sessionLabel = [pdf.month, pdf.year].filter(Boolean).join(' ');
  const nonAdminHandlers = !isAdmin
    ? {
        onContextMenu: PROTECTED_INTERACTION_HANDLERS.onContextMenu,
        onPointerDown: runIntegrityCheck,
      }
    : {};

  return (
    <div
      ref={shellRef}
      className="ef-inline-pdf-shell"
      aria-label={`PDF Preview: ${pdf.subject || 'Question Paper'}`}
      {...nonAdminHandlers}
    >
      <div className="ef-inline-pdf-header">
        <div className="ef-inline-pdf-meta">
          <div className="ef-code-list-meta">
            {pdf.course && <span className="ef-pill ef-pill-accent">{pdf.course}</span>}
            {sessionLabel && <span className="ef-pill ef-pill-neutral">{sessionLabel}</span>}
            {!isAdmin && <span className="ef-pill ef-pill-highlight">Protected Preview</span>}
          </div>
          <h2>{pdf.subject || 'Untitled Paper'}</h2>
          {pdf.label && <span className="ef-table-sub">{pdf.label}</span>}
        </div>

        {(headerActions || typeof onClose === 'function') && (
          <div className="ef-inline-pdf-actions">
            {headerActions}
            {typeof onClose === 'function' && (
              <button
                type="button"
                className="ef-btn ef-btn-ghost ef-btn-sm"
                onClick={onClose}
                aria-label="Close PDF preview"
              >
                Close
              </button>
            )}
          </div>
        )}
      </div>

      <div ref={bodyRef} className="ef-inline-pdf-body">
        {isTampered ? (
          <div className="ef-inline-pdf-empty" role="status">
            <strong>Preview hidden</strong>
            <p>
              The preview was hidden because page protection was modified. Refresh the page or select another paper to restore it.
            </p>
          </div>
        ) : (
          <>
            {!isAdmin && (
              <div
                ref={maskRef}
                className="ef-inline-pdf-mask"
                aria-hidden="true"
                onClick={(event) => event.stopPropagation()}
                {...PROTECTED_INTERACTION_HANDLERS}
              />
            )}
            <iframe
              key={pdfKey}
              ref={iframeRef}
              title={`PDF Preview — ${pdf.subject || 'Question Paper'}`}
              className="ef-inline-pdf-frame"
            />
          </>
        )}
      </div>
    </div>
  );
};

export default RedesignInlinePdfViewer;
