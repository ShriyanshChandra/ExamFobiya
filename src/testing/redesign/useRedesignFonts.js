import { useEffect } from 'react';

const FONT_LINK_ID = 'ef-redesign-google-fonts';

/**
 * ExamFobiya 3.0 now reuses the ExamFobiya 2.0 font stack (Quicksand and
 * Noto Sans Devanagari loaded globally in index.html, plus self-hosted Henny Penny),
 * so no extra Google Fonts stylesheet is injected. Removes any stale link left by HMR.
 */
const useRedesignFonts = () => {
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const stale = document.getElementById(FONT_LINK_ID);
    if (stale && stale.parentNode) {
      stale.parentNode.removeChild(stale);
    }
  }, []);
};

export default useRedesignFonts;
