import { useEffect } from 'react';

const FONT_LINK_ID = 'ef-redesign-google-fonts';
const FONT_HREF =
  'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600&family=Plus+Jakarta+Sans:wght@600;700;800&display=swap';

/**
 * Loads the editorial font stack only while the Testing Lab redesign routes are mounted,
 * leaving live production pages untouched.
 */
const useRedesignFonts = () => {
  useEffect(() => {
    if (typeof document === 'undefined') return undefined;

    let existing = document.getElementById(FONT_LINK_ID);
    const created = !existing;
    if (!existing) {
      existing = document.createElement('link');
      existing.id = FONT_LINK_ID;
      existing.rel = 'stylesheet';
      existing.href = FONT_HREF;
      document.head.appendChild(existing);
    }

    return () => {
      // Keep cached stylesheet if switching between /testing/redesign and /testing/redesign/solved-pyqs;
      // remove only once leaving the redesign subtree.
      const stillInRedesign =
        typeof window !== 'undefined' &&
        window.location.pathname.startsWith('/testing/redesign');
      if (created && !stillInRedesign && existing.parentNode) {
        existing.parentNode.removeChild(existing);
      }
    };
  }, []);
};

export default useRedesignFonts;
