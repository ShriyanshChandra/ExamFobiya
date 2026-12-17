import { useCallback } from 'react';

/**
 * Shared lazy route loaders and navigation prefetch utilities.
 * Keeps route chunk definitions in one place for App.jsx and nav/link prefetching.
 */
export const routeLoaders = {
  books: () => import('../pages/Books'),
  questions: () => import('../pages/Questions'),
  programmingSolutions: () => import('../pages/ProgrammingSolutions'),
  solvedPyqs: () => import('../pages/SolvedPyqs'),
  search: () => import('../pages/Search'),
  login: () => import('../pages/Login'),
  register: () => import('../pages/Register'),
  welcome: () => import('../pages/Welcome'),
  settings: () => import('../pages/Settings'),
  addProgrammingSolution: () => import('../pages/AddProgrammingSolution'),
  admin: () => import('../pages/AdminDashboard'),
  addBook: () => import('../pages/AddBook'),
  uploadQuestions: () => import('../pages/UploadQuestions'),
  editQuestionPdf: () => import('../pages/EditQuestionPdf'),
  about: () => import('../pages/About_us'),
  wellness: () => import('../pages/Wellness'),
  terms: () => import('../pages/TermsAndConditions'),
  privacy: () => import('../pages/PrivacyPolicy'),
  maintenance: () => import('../pages/Maintenance'),
  resetPassword: () => import('../pages/ResetPassword'),
  testing: () => import('../testing/TestingHub'),
  testingHome: () => import('../testing/TestHome'),
  testingSolvedPyqs: () => import('../testing/TestSolvedPyqs'),
};

const prefetchedLoaders = new Set();

const resolveLoaderKey = (path) => {
  if (!path || typeof path !== 'string') return null;
  const cleanPath = path.split('?')[0].split('#')[0];

  if (cleanPath === '/books') return 'books';
  if (cleanPath === '/questions') return 'questions';
  if (cleanPath === '/programming-solutions' || cleanPath.startsWith('/programming-solutions/')) {
    return 'programmingSolutions';
  }
  if (cleanPath === '/solved-pyqs') return 'solvedPyqs';
  if (cleanPath === '/search') return 'search';
  if (cleanPath === '/login') return 'login';
  if (cleanPath === '/register') return 'login';
  if (cleanPath === '/welcome') return 'welcome';
  if (cleanPath === '/settings') return 'settings';
  if (cleanPath === '/about') return 'about';
  if (cleanPath === '/wellness') return 'wellness';
  if (cleanPath === '/terms') return 'terms';
  if (cleanPath === '/privacy') return 'privacy';
  if (cleanPath === '/maintenance') return 'maintenance';
  if (cleanPath === '/reset-password') return 'resetPassword';
  if (cleanPath === '/admin') return 'admin';
  if (cleanPath === '/add-book' || cleanPath.startsWith('/edit-book/')) return 'addBook';
  if (cleanPath === '/upload-questions') return 'uploadQuestions';
  if (cleanPath === '/edit-question-pdf') return 'editQuestionPdf';
  if (cleanPath === '/add-programming-solution' || cleanPath.startsWith('/edit-programming-solution/')) {
    return 'addProgrammingSolution';
  }
  if (cleanPath === '/testing') return 'testing';
  if (cleanPath === '/testing/home') return 'testingHome';
  if (cleanPath === '/testing/solved-pyqs') return 'testingSolvedPyqs';
  return null;
};

/**
 * Triggers the dynamic chunk import for a route path at most once.
 *
 * @param {string} path - Target route pathname.
 */
export const prefetchRoute = (path) => {
  const key = resolveLoaderKey(path);
  if (!key || prefetchedLoaders.has(key)) return;
  const loader = routeLoaders[key];
  if (!loader) return;

  prefetchedLoaders.add(key);
  loader().catch(() => {
    // Allow retry if a transient network failure prevented prefetching
    prefetchedLoaders.delete(key);
  });
};

const isConstrainedNetwork = () => {
  if (typeof navigator === 'undefined') return false;
  const connection = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
  if (!connection) return false;
  if (connection.saveData) return true;
  return connection.effectiveType === '2g' || connection.effectiveType === 'slow-2g';
};

/**
 * Prefetches high-traffic public route chunks sequentially during idle time
 * so client-side navigation happens without a fallback loading flash.
 */
export const prefetchPrimaryRoutes = async () => {
  if (isConstrainedNetwork()) return;
  const primaryPaths = ['/books', '/questions', '/programming-solutions', '/solved-pyqs', '/about', '/login'];
  for (const path of primaryPaths) {
    prefetchRoute(path);
    await new Promise((resolve) => setTimeout(resolve, 120));
  }
};

/**
 * Returns hover/focus/touch handlers that warm the target route chunk before click.
 *
 * @param {string} path - Target route pathname.
 * @param {Function} [onWarm] - Optional callback (e.g. data cache prewarm).
 * @returns {{ onMouseEnter: Function, onFocus: Function, onTouchStart: Function }}
 */
export const createRoutePrefetchHandlers = (path, onWarm) => {
  const warm = () => {
    prefetchRoute(path);
    if (typeof onWarm === 'function') {
      onWarm();
    }
  };

  return {
    onMouseEnter: warm,
    onFocus: warm,
    onTouchStart: warm,
  };
};

/**
 * Hook returning a memoized callback for warming route chunks and question PDF cache.
 *
 * @param {Function} [ensureQuestionPdfsLoaded] - Context loader for /questions and /search.
 * @returns {(path: string) => void}
 */
export const useRoutePrefetch = (ensureQuestionPdfsLoaded) =>
  useCallback(
    (path) => {
      prefetchRoute(path);
      if ((path === '/questions' || path === '/search') && typeof ensureQuestionPdfsLoaded === 'function') {
        ensureQuestionPdfsLoaded();
      }
    },
    [ensureQuestionPdfsLoaded]
  );
