import { useEffect } from 'react';

const SITE_NAME = 'ExamFobiya';
const SITE_URL = 'https://www.examfobiya.com';
const DEFAULT_IMAGE = `${SITE_URL}/logo512.png`;
const DEFAULT_KEYWORDS = 'ExamFobiya, examfobiya, Examphobia, examphobia, Exam Phobia, exam phobia, Exam Fobiya, BCA books, DCA books, PGDCA books, previous year questions, programming solutions, computer science notes, university study materials';

/**
 * Returns true if the given route pathname belongs to the internal Testing Lab.
 *
 * @param {string} routePath - Route pathname to evaluate.
 * @returns {boolean}
 */
export const isTestingRoutePath = (routePath) => {
  if (!routePath || typeof routePath !== 'string') return false;
  const cleanPath = routePath.split('?')[0].split('#')[0];
  return cleanPath === '/testing' || cleanPath.startsWith('/testing/');
};

/**
 * Creates or updates a <meta> tag in document.head.
 */
const setMetaTag = (attribute, key, content) => {
  if (typeof document === 'undefined') return;
  let el = document.querySelector(`meta[${attribute}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attribute, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
};

/**
 * Sets the <meta name="robots"> indexing directive.
 *
 * @param {string} content - Robots directive (e.g. "index, follow" or "noindex, nofollow").
 */
export const setRobotsMetaTag = (content) => {
  setMetaTag('name', 'robots', content);
};

/**
 * Custom hook for per-page SEO metadata.
 *
 * Sets document title, meta description, canonical URL,
 * Open Graph tags, Twitter Card tags, and keyword tags.
 *
 * @param {Object} options
 * @param {string} options.title   - Page-specific title (combined with "ExamFobiya")
 * @param {string} options.description - Page meta description
 * @param {string} options.path    - Route path, e.g. "/books"
 * @param {string} [options.image] - OG/Twitter image URL (defaults to logo)
 * @param {string} [options.keywords] - Additional page-specific keywords
 * @param {boolean} [options.brandFirst=false] - Place site name before title (used on homepage)
 * @param {boolean} [options.noindex=false] - Whether to exclude page from search engine index (sets 'noindex, follow')
 * @param {boolean} [options.nofollow=false] - Whether to disallow search engines from following links
 * @param {string} [options.robots] - Explicit robots directive string override
 */
const useSEO = ({ title, description, path = '/', image, type = 'website', brandFirst = false, noindex = false, nofollow = false, robots, keywords }) => {
  useEffect(() => {
    // --- Document title ---
    const fullTitle = title
      ? (brandFirst ? `${SITE_NAME} - ${title}` : `${title} - ${SITE_NAME}`)
      : SITE_NAME;
    document.title = fullTitle;

    // --- Helper to create or update a <link> tag ---
    const setLink = (rel, href) => {
      let el = document.querySelector(`link[rel="${rel}"]`);
      if (!el) {
        el = document.createElement('link');
        el.setAttribute('rel', rel);
        document.head.appendChild(el);
      }
      el.setAttribute('href', href);
    };

    const currentPath = typeof window !== 'undefined' ? window.location.pathname : '';
    const isTestingRoute = isTestingRoutePath(path) || isTestingRoutePath(currentPath);
    const resolvedPath = isTestingRoute && currentPath ? currentPath : path;

    const pageUrl = `${SITE_URL}/${resolvedPath.replace(/^\//, '')}`;
    const pageImage = image || DEFAULT_IMAGE;
    const pageKeywords = keywords ? `${keywords}, ${DEFAULT_KEYWORDS}` : DEFAULT_KEYWORDS;

    // --- Robots indexing directive ---
    let robotsDirective = 'index, follow';
    if (isTestingRoute) {
      robotsDirective = 'noindex, nofollow';
    } else if (robots) {
      robotsDirective = robots;
    } else if (noindex) {
      robotsDirective = nofollow ? 'noindex, nofollow' : 'noindex, follow';
    } else if (nofollow) {
      robotsDirective = 'index, nofollow';
    }
    setRobotsMetaTag(robotsDirective);

    // --- Meta description ---
    setMetaTag('name', 'description', description);

    // --- Meta keywords ---
    setMetaTag('name', 'keywords', pageKeywords);

    // --- Canonical URL ---
    setLink('canonical', pageUrl);

    // --- Open Graph ---
    setMetaTag('property', 'og:title', fullTitle);
    setMetaTag('property', 'og:description', description);
    setMetaTag('property', 'og:url', pageUrl);
    setMetaTag('property', 'og:image', pageImage);
    setMetaTag('property', 'og:type', type);
    setMetaTag('property', 'og:site_name', SITE_NAME);

    // --- Twitter Card ---
    setMetaTag('name', 'twitter:card', 'summary_large_image');
    setMetaTag('name', 'twitter:title', fullTitle);
    setMetaTag('name', 'twitter:description', description);
    setMetaTag('name', 'twitter:image', pageImage);

    // Cleanup: reset title and robots meta tag when component unmounts
    return () => {
      document.title = `${SITE_NAME} - BCA, DCA & PGDCA Books & Study Materials`;
      const activePath = typeof window !== 'undefined' ? window.location.pathname : '';
      setRobotsMetaTag(isTestingRoutePath(activePath) ? 'noindex, nofollow' : 'index, follow');
    };
  }, [title, description, path, image, type, brandFirst, noindex, nofollow, robots, keywords]);
};

export default useSEO;
