/**
 * Extracts a Google Drive file ID from common Drive share/thumbnail URLs.
 */
export const extractGoogleDriveFileId = (url) => {
  if (!url || typeof url !== 'string') return null;

  const pathMatch = url.match(/\/file\/d\/([-a-zA-Z0-9_]+)/) || url.match(/\/d\/([-a-zA-Z0-9_]+)/);
  if (pathMatch?.[1]) return pathMatch[1];

  const queryMatch = url.match(/[?&]id=([-a-zA-Z0-9_]+)/);
  if (queryMatch?.[1]) return queryMatch[1];

  return null;
};

/**
 * Returns true when an image URL is blank or a legacy external placeholder URL.
 */
export const isMissingImageUrl = (url) => {
  const trimmed = String(url ?? '').trim();
  if (!trimmed) return true;
  return /via\.placeholder\.com/i.test(trimmed);
};

/**
 * Rewrites Google Drive / Googleusercontent book cover URLs to direct WebP lh3 endpoints
 * to avoid drive.google.com 302 redirects and oversized image downloads.
 */
export const optimizeBookImageUrl = (url, width = 400) => {
  if (isMissingImageUrl(url)) return '';

  if (url.includes('lh3.googleusercontent.com')) {
    const suffix = `=w${width}-rw`;
    if (/=[ws]\d+(?:-rw)?/.test(url)) {
      return url.replace(/=[ws]\d+(?:-rw)?/, suffix);
    }
    return url.includes('?') ? `${url}&sz=w${width}-rw` : `${url}${suffix}`;
  }

  if (url.includes('drive.google.com')) {
    const fileId = extractGoogleDriveFileId(url);
    if (fileId) {
      return `https://lh3.googleusercontent.com/d/${fileId}=w${width}-rw`;
    }
  }

  return url;
};
