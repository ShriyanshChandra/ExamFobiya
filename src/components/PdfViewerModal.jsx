import React, { useEffect, useRef } from 'react';
import {
  PROTECTED_INTERACTION_HANDLERS,
  useTamperGuard,
  verifyMaskIntegrity
} from '../utils/contentProtection';

export const getEmbedUrl = (url) => {
  if (!url) return '';
  if (url.includes('drive.google.com')) {
    return url.replace(/\/view.*$/, '/preview');
  }
  return url;
};

export const getDownloadUrl = (url) => {
  if (!url) return '';
  // Extract file ID from typical Drive URLs (file/d/ID or open?id=ID)
  const match = url.match(/\/d\/([a-zA-Z0-9_-]+)/) || url.match(/id=([a-zA-Z0-9_-]+)/);
  if (match && match[1]) {
    return `https://drive.google.com/uc?export=download&id=${match[1]}`;
  }
  return url;
};

const escapeHtmlAttr = (value) =>
  String(value)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

const PdfViewerModal = ({ pdf, isAdmin = false, onClose }) => {
  const pdfModalRef = useRef(null);
  const pdfBodyRef = useRef(null);
  const maskRef = useRef(null);
  const iframeRef = useRef(null);

  // Lock background scrolling while the PDF viewer modal is open
  useEffect(() => {
    if (!pdf) return undefined;

    document.body.style.overflow = 'hidden';
    document.documentElement.style.overflow = 'hidden';

    return () => {
      document.body.style.overflow = '';
      document.documentElement.style.overflow = '';
    };
  }, [pdf]);

  // Close modal on Escape key
  useEffect(() => {
    if (!pdf) return undefined;

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [pdf, onClose]);

  // Anti-tamper guard for non-admin users: closes viewer if modal DOM or toolbar mask is altered
  const runIntegrityCheck = useTamperGuard({
    enabled: Boolean(pdf) && !isAdmin,
    observeRefs: [pdfModalRef],
    integrityChecks: [
      () =>
        verifyMaskIntegrity(pdfBodyRef.current, maskRef.current, {
          expectedCoverage: 'top-bar',
          minTopBarHeight: 48
        })
    ],
    onTamper: onClose
  });

  // Dynamic iframe loader: stream embed URL without placing plain-text src directly on outer iframe
  useEffect(() => {
    if (!pdf || !iframeRef.current) return;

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
                html, body { margin: 0; padding: 0; width: 100%; height: 100%; overflow: hidden; background: #f0f0f0; }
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
      console.error('Error setting PDF preview content:', error);
    }
  }, [pdf]);

  if (!pdf) return null;

  const nonAdminModalHandlers = !isAdmin
    ? {
        onContextMenu: PROTECTED_INTERACTION_HANDLERS.onContextMenu,
        onPointerDown: runIntegrityCheck
      }
    : {};

  return (
    <div className="pdf-viewer-modal-overlay" onClick={onClose}>
      <div
        ref={pdfModalRef}
        className="pdf-viewer-modal-content"
        role="dialog"
        aria-modal="true"
        aria-label="PDF Preview"
        onClick={(event) => event.stopPropagation()}
        {...nonAdminModalHandlers}
      >
        <div className="pdf-viewer-header">
          <h3>PDF Preview</h3>
          <button
            type="button"
            className="pdf-viewer-close-btn"
            onClick={onClose}
            aria-label="Close PDF preview"
          >
            &times;
          </button>
        </div>
        <div ref={pdfBodyRef} className="pdf-viewer-body">
          {!isAdmin && (
            <div
              ref={maskRef}
              className="pdf-iframe-popout-mask"
              aria-hidden="true"
              onClick={(event) => event.stopPropagation()}
              {...PROTECTED_INTERACTION_HANDLERS}
            />
          )}
          <iframe
            ref={iframeRef}
            title="PDF Viewer"
            className="pdf-iframe"
          />
        </div>
      </div>
    </div>
  );
};

export default PdfViewerModal;
