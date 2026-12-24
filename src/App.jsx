import { BrowserRouter as Router, Routes, Route, useLocation, Navigate, useNavigate } from "react-router-dom";
import React, { useEffect, useRef, useState, Suspense } from "react";
import Navbar from "./components/Navbar";
import TopBar from "./components/TopBar";
import Footer from "./components/Footer";
import ProtectedRoute from "./components/ProtectedRoute";
import ErrorBoundary from "./components/ErrorBoundary";
import GlobalErrorMonitor from "./components/GlobalErrorMonitor";
import Home from "./pages/Home";
import { ThemeProvider } from "./context/ThemeContext";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { BookProvider } from "./context/BookContext";
import { QuestionProvider, useQuestions } from "./context/QuestionContext";
import { routeLoaders, prefetchPrimaryRoutes, prefetchRoute } from "./utils/routes";
import { isTestingRoutePath, setRobotsMetaTag } from "./utils/useSEO";
import { isAdminUser, preloadAdminDashboardData } from "./services/AnalyticsService";
import { subscribeToMaintenanceMode, fetchMaintenanceMode, getCachedMaintenanceMode } from "./services/SystemSettingsService";

import PWAInstallBanner from "./components/PWAInstallBanner";
import RedesignPromoBanner from "./components/RedesignPromoBanner";
import BackToTop from "./components/BackToTop";

import './App.css';

// Intercept Vite's CSS / JS chunk preload failures (fires when a <link rel="modulepreload">
// or dynamic-import chunk 404s after a new deployment flushes old hashes).
// We force a one-time hard reload so the browser fetches the fresh index.html + new chunks.
window.addEventListener('vite:preloadError', () => {
  const RELOAD_KEY = 'vite_preload_reload_ts';
  const COOLDOWN_MS = 15_000; // only reload once every 15 s to avoid infinite loops
  const last = Number(localStorage.getItem(RELOAD_KEY) || 0);
  if (Date.now() - last > COOLDOWN_MS) {
    localStorage.setItem(RELOAD_KEY, String(Date.now()));
    window.location.reload();
  }
});

// lazyWithRetry — JS dynamic-import guard (complements the vite:preloadError listener above).
// If a JS chunk import fails (e.g. stale service-worker cache), we do one reload per session.
const lazyWithRetry = (componentImport) =>
  React.lazy(async () => {
    const RETRY_KEY = 'chunk_retry_refreshed';
    const pageHasBeenRefreshed = sessionStorage.getItem(RETRY_KEY);
    try {
      const component = await componentImport();
      sessionStorage.removeItem(RETRY_KEY);
      return component;
    } catch (error) {
      if (!pageHasBeenRefreshed) {
        sessionStorage.setItem(RETRY_KEY, 'true');
        window.location.reload();
        return { default: () => null };
      }
      throw error;
    }
  });

// Lazy-loaded pages with auto-reload protection on stale chunks (definitions shared with prefetchers)
const Books = lazyWithRetry(routeLoaders.books);
const Login = lazyWithRetry(routeLoaders.login);
const Register = lazyWithRetry(routeLoaders.login);
const Questions = lazyWithRetry(routeLoaders.questions);
const Search = lazyWithRetry(routeLoaders.search);
const Welcome = lazyWithRetry(routeLoaders.welcome);
const AdminDashboard = lazyWithRetry(routeLoaders.admin);
const AddBook = lazyWithRetry(routeLoaders.addBook);
const UploadQuestions = lazyWithRetry(routeLoaders.uploadQuestions);
const EditQuestionPdf = lazyWithRetry(routeLoaders.editQuestionPdf);
const AboutUs = lazyWithRetry(routeLoaders.about);
const Wellness = lazyWithRetry(routeLoaders.wellness);
const TermsAndConditions = lazyWithRetry(routeLoaders.terms);
const PrivacyPolicy = lazyWithRetry(routeLoaders.privacy);
const Maintenance = lazyWithRetry(routeLoaders.maintenance);
const Settings = lazyWithRetry(routeLoaders.settings);
const ProgrammingSolutions = lazyWithRetry(routeLoaders.programmingSolutions);
const AddProgrammingSolution = lazyWithRetry(routeLoaders.addProgrammingSolution);
const SolvedPyqs = lazyWithRetry(routeLoaders.solvedPyqs);
const ResetPassword = lazyWithRetry(routeLoaders.resetPassword);
const TestingHub = lazyWithRetry(routeLoaders.testing);
const TestHome = lazyWithRetry(routeLoaders.testingHome);
const TestSolvedPyqs = lazyWithRetry(routeLoaders.testingSolvedPyqs);
const RedesignHome = lazyWithRetry(routeLoaders.testingRedesign);
const RedesignSolvedPyqs = lazyWithRetry(routeLoaders.testingRedesignSolvedPyqs);
const RedesignBooks = lazyWithRetry(routeLoaders.testingRedesignBooks);
const RedesignQuestions = lazyWithRetry(routeLoaders.testingRedesignQuestions);
const RedesignProgrammingSolutions = lazyWithRetry(routeLoaders.testingRedesignProgrammingSolutions);
const RedesignSearch = lazyWithRetry(routeLoaders.testingRedesignSearch);
const RedesignAbout = lazyWithRetry(routeLoaders.testingRedesignAbout);
const RedesignLegal = lazyWithRetry(routeLoaders.testingRedesignLegal);
const RedesignWellness = lazyWithRetry(routeLoaders.testingRedesignWellness);
const RedesignAuth = lazyWithRetry(routeLoaders.testingRedesignAuth);
const RedesignResetPassword = lazyWithRetry(routeLoaders.testingRedesignResetPassword);
const RedesignSettings = lazyWithRetry(routeLoaders.testingRedesignSettings);
const RedesignBookmarks = lazyWithRetry(routeLoaders.testingRedesignBookmarks);
const RedesignAdmin = lazyWithRetry(routeLoaders.testingRedesignAdmin);
const RedesignWelcome = lazyWithRetry(() => routeLoaders.testingRedesignUtility().then((m) => ({ default: m.RedesignWelcome })));
const RedesignMaintenance = lazyWithRetry(() => routeLoaders.testingRedesignUtility().then((m) => ({ default: m.RedesignMaintenance })));
const RedesignAddBook = lazyWithRetry(() => routeLoaders.testingRedesignAdminEditors().then((m) => ({ default: m.RedesignAddBook })));
const RedesignUploadQuestions = lazyWithRetry(() => routeLoaders.testingRedesignAdminEditors().then((m) => ({ default: m.RedesignUploadQuestions })));
const RedesignEditQuestionPdf = lazyWithRetry(() => routeLoaders.testingRedesignAdminEditors().then((m) => ({ default: m.RedesignEditQuestionPdf })));
const RedesignAddProgrammingSolution = lazyWithRetry(() => routeLoaders.testingRedesignAdminEditors().then((m) => ({ default: m.RedesignAddProgrammingSolution })));

// Lightweight CSS-only fallback (avoids importing DotLottie in the main bundle)
const SuspenseFallback = () => (
  <div style={{ display: "flex", justifyContent: "center", alignItems: "center", minHeight: "60vh" }}>
    <div style={{
      width: 40, height: 40, border: "3px solid rgba(100,100,100,0.2)",
      borderTop: "3px solid var(--primary-color, #2575fc)", borderRadius: "50%",
      animation: "suspense-spin 0.8s linear infinite"
    }} />
    <style>{`@keyframes suspense-spin { to { transform: rotate(360deg); } }`}</style>
  </div>
);

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [pathname]);
  return null;
}

function MainContent({ searchQuery }) {
  const { pathname } = useLocation();
  const isHomePage = pathname === '/' || pathname === '/testing/home';
  const isRedesignRoute = pathname === '/testing/redesign' || pathname.startsWith('/testing/redesign/');

  // Ensure every page under the Testing Lab stays excluded from indexing even without useSEO
  useEffect(() => {
    if (isTestingRoutePath(pathname)) {
      setRobotsMetaTag('noindex, nofollow');
    }
  }, [pathname]);
  const { ensureQuestionPdfsLoaded } = useQuestions();
  const { user, loading: authLoading } = useAuth();
  const adminStartupCheckedRef = useRef(false);

  // Warm primary route chunks and question PDF cache in idle time after initial load
  useEffect(() => {
    let cancelled = false;
    let idleId = null;
    let timerId = null;

    const warmInIdle = () => {
      if (cancelled) return;
      prefetchPrimaryRoutes();
      ensureQuestionPdfsLoaded();
    };

    if (typeof window !== 'undefined' && typeof window.requestIdleCallback === 'function') {
      idleId = window.requestIdleCallback(warmInIdle, { timeout: 1800 });
    } else {
      timerId = window.setTimeout(warmInIdle, 1000);
    }

    return () => {
      cancelled = true;
      if (idleId !== null && typeof window.cancelIdleCallback === 'function') {
        window.cancelIdleCallback(idleId);
      }
      if (timerId !== null) {
        window.clearTimeout(timerId);
      }
    };
  }, [ensureQuestionPdfsLoaded]);

  // Evaluate once when auth settles at startup: only pre-warm & parallel-load Admin Dashboard
  // if the visitor is already authenticated as an admin. Guests, regular users, and sessions
  // that log into admin later skip this startup preload.
  useEffect(() => {
    if (authLoading || adminStartupCheckedRef.current) return;
    adminStartupCheckedRef.current = true;

    if (!isAdminUser(user)) return;

    let cancelled = false;
    let idleId = null;
    let timerId = null;

    const warmAdmin = () => {
      if (cancelled) return;
      prefetchRoute('/admin');
      preloadAdminDashboardData(user);
    };

    if (typeof window !== 'undefined' && typeof window.requestIdleCallback === 'function') {
      idleId = window.requestIdleCallback(warmAdmin, { timeout: 1200 });
    } else {
      timerId = window.setTimeout(warmAdmin, 300);
    }

    return () => {
      cancelled = true;
      if (idleId !== null && typeof window.cancelIdleCallback === 'function') {
        window.cancelIdleCallback(idleId);
      }
      if (timerId !== null) {
        window.clearTimeout(timerId);
      }
    };
  }, [authLoading, user]);

  return (
    <main
      className={isRedesignRoute ? 'redesign-main' : `p-6 ${isHomePage ? 'home-main' : 'page-main'}`}
      style={isRedesignRoute ? { paddingTop: 0 } : { paddingTop: "5rem" }}
    >
      <ErrorBoundary>
        <Suspense fallback={<SuspenseFallback />}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/books" element={<Books searchQuery={searchQuery} />} />
            <Route path="/questions" element={<Questions />} />
            <Route path="/search" element={<Search searchQuery={searchQuery} />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Login initialMode="register" />} />
            <Route path="/welcome" element={<ProtectedRoute><Welcome /></ProtectedRoute>} />
            <Route path="/settings" element={<ProtectedRoute><Settings /></ProtectedRoute>} />
            <Route path="/programming-solutions" element={<ProgrammingSolutions />} />
            <Route path="/programming-solutions/:id" element={<ProgrammingSolutions />} />
            <Route path="/solved-pyqs" element={<SolvedPyqs />} />
            <Route path="/add-programming-solution" element={<ProtectedRoute requiredRole="admin"><AddProgrammingSolution /></ProtectedRoute>} />
            <Route path="/edit-programming-solution/:bookId/:solutionId" element={<ProtectedRoute requiredRole="admin"><AddProgrammingSolution /></ProtectedRoute>} />
            <Route path="/admin" element={<ProtectedRoute requiredRole="admin"><AdminDashboard /></ProtectedRoute>} />
            <Route path="/add-book" element={<ProtectedRoute requiredRole="admin"><AddBook /></ProtectedRoute>} />
            <Route path="/edit-book/:id" element={<ProtectedRoute requiredRole="admin"><AddBook /></ProtectedRoute>} />
            <Route path="/upload-questions" element={<ProtectedRoute requiredRole="admin"><UploadQuestions /></ProtectedRoute>} />
            <Route path="/edit-question-pdf" element={<ProtectedRoute requiredRole="admin"><EditQuestionPdf /></ProtectedRoute>} />
            <Route path="/about" element={<AboutUs />} />
            <Route path="/terms" element={<TermsAndConditions />} />
            <Route path="/privacy" element={<PrivacyPolicy />} />
            <Route path="/maintenance" element={<Maintenance />} />
            <Route path="/reset-password" element={<ResetPassword />} />
            <Route path="/wellness" element={<Wellness />} />
            <Route path="/testing" element={<ProtectedRoute requireRealAdmin><TestingHub /></ProtectedRoute>} />
            <Route path="/testing/home" element={<ProtectedRoute requireRealAdmin><TestHome /></ProtectedRoute>} />
            <Route path="/testing/solved-pyqs" element={<ProtectedRoute requireRealAdmin><TestSolvedPyqs /></ProtectedRoute>} />
            <Route path="/testing/redesign" element={<ProtectedRoute requireRealAdmin><RedesignHome /></ProtectedRoute>} />
            <Route path="/testing/redesign/books" element={<ProtectedRoute requireRealAdmin><RedesignBooks /></ProtectedRoute>} />
            <Route path="/testing/redesign/questions" element={<ProtectedRoute requireRealAdmin><RedesignQuestions /></ProtectedRoute>} />
            <Route path="/testing/redesign/programming-solutions" element={<ProtectedRoute requireRealAdmin><RedesignProgrammingSolutions /></ProtectedRoute>} />
            <Route path="/testing/redesign/programming-solutions/:id" element={<ProtectedRoute requireRealAdmin><RedesignProgrammingSolutions /></ProtectedRoute>} />
            <Route path="/testing/redesign/solved-pyqs" element={<ProtectedRoute requireRealAdmin><RedesignSolvedPyqs /></ProtectedRoute>} />
            <Route path="/testing/redesign/search" element={<ProtectedRoute requireRealAdmin><RedesignSearch /></ProtectedRoute>} />
            <Route path="/testing/redesign/about" element={<ProtectedRoute requireRealAdmin><RedesignAbout /></ProtectedRoute>} />
            <Route path="/testing/redesign/wellness" element={<ProtectedRoute requireRealAdmin><RedesignWellness /></ProtectedRoute>} />
            <Route path="/testing/redesign/terms" element={<ProtectedRoute requireRealAdmin><RedesignLegal mode="terms" /></ProtectedRoute>} />
            <Route path="/testing/redesign/privacy" element={<ProtectedRoute requireRealAdmin><RedesignLegal mode="privacy" /></ProtectedRoute>} />
            <Route path="/testing/redesign/login" element={<ProtectedRoute requireRealAdmin><RedesignAuth initialMode="login" /></ProtectedRoute>} />
            <Route path="/testing/redesign/register" element={<ProtectedRoute requireRealAdmin><RedesignAuth initialMode="register" /></ProtectedRoute>} />
            <Route path="/testing/redesign/reset-password" element={<ProtectedRoute requireRealAdmin><RedesignResetPassword /></ProtectedRoute>} />
            <Route path="/testing/redesign/settings" element={<ProtectedRoute requireRealAdmin><RedesignSettings /></ProtectedRoute>} />
            <Route path="/testing/redesign/bookmarks" element={<ProtectedRoute requireRealAdmin><RedesignBookmarks /></ProtectedRoute>} />
            <Route path="/testing/redesign/admin" element={<ProtectedRoute requireRealAdmin><RedesignAdmin /></ProtectedRoute>} />
            <Route path="/testing/redesign/welcome" element={<ProtectedRoute requireRealAdmin><RedesignWelcome /></ProtectedRoute>} />
            <Route path="/testing/redesign/maintenance" element={<ProtectedRoute requireRealAdmin><RedesignMaintenance /></ProtectedRoute>} />
            <Route path="/testing/redesign/add-book" element={<ProtectedRoute requireRealAdmin><RedesignAddBook /></ProtectedRoute>} />
            <Route path="/testing/redesign/edit-book/:id" element={<ProtectedRoute requireRealAdmin><RedesignAddBook /></ProtectedRoute>} />
            <Route path="/testing/redesign/upload-questions" element={<ProtectedRoute requireRealAdmin><RedesignUploadQuestions /></ProtectedRoute>} />
            <Route path="/testing/redesign/edit-question-pdf" element={<ProtectedRoute requireRealAdmin><RedesignEditQuestionPdf /></ProtectedRoute>} />
            <Route path="/testing/redesign/add-programming-solution" element={<ProtectedRoute requireRealAdmin><RedesignAddProgrammingSolution /></ProtectedRoute>} />
            <Route path="/testing/redesign/edit-programming-solution/:bookId/:solutionId" element={<ProtectedRoute requireRealAdmin><RedesignAddProgrammingSolution /></ProtectedRoute>} />
          </Routes>
        </Suspense>
      </ErrorBoundary>
    </main>
  );
}

function MaintenanceGuard({ children }) {
  const { user, loading, isActualAdmin } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [isMaintenance, setIsMaintenance] = useState(getCachedMaintenanceMode);

  useEffect(() => {
    let pollInterval = null;

    // Real-time Firestore listener (backed by persistent cache) with fallback polling only on error
    const unsubscribe = subscribeToMaintenanceMode(
      (active) => {
        setIsMaintenance(!!active);
      },
      () => {
        if (!pollInterval) {
          pollInterval = setInterval(() => {
            fetchMaintenanceMode().then(active => setIsMaintenance(!!active)).catch(() => {});
          }, 30000);
        }
      }
    );

    return () => {
      unsubscribe();
      if (pollInterval) clearInterval(pollInterval);
    };
  }, []);

  useEffect(() => {
    if (loading) return;

    const isAdmin = user?.role === 'admin';
    const currentPath = location.pathname;
    const isTestingRoute = currentPath === '/testing' || currentPath.startsWith('/testing/');

    if (isMaintenance && !isAdmin && !(isActualAdmin && isTestingRoute)) {
      if (currentPath !== '/maintenance' && currentPath !== '/login' && currentPath !== '/admin') {
        console.log('[MaintenanceGuard] Maintenance is ON. Redirecting user to /maintenance');
        navigate('/maintenance', { replace: true });
      }
    } else if (!isMaintenance) {
      if (currentPath === '/maintenance') {
        console.log('[MaintenanceGuard] Maintenance is OFF. Restoring navigation to home');
        navigate('/', { replace: true });
      }
    }
  }, [isMaintenance, user, isActualAdmin, loading, location.pathname, navigate]);

  const isAdmin = user?.role === 'admin';

  return (
    <>
      {isMaintenance && isAdmin && (
        <div style={{
          background: 'linear-gradient(90deg, #f59e0b, #d97706)',
          color: '#ffffff',
          padding: '0.5rem 1rem',
          textAlign: 'center',
          fontWeight: '700',
          fontSize: '0.875rem',
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          zIndex: 99999,
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          gap: '0.75rem',
          boxShadow: '0 4px 12px rgba(245, 158, 11, 0.3)'
        }}>
          <span>System Maintenance Mode is currently ACTIVE for standard users.</span>
          <a href="/admin" style={{ color: '#ffffff', textDecoration: 'underline', fontWeight: '800' }}>
            Manage in Dashboard
          </a>
        </div>
      )}
      {children}
    </>
  );
}

function AppShell({ searchQuery, setSearchQuery }) {
  const { pathname } = useLocation();
  const isRedesignRoute = pathname === '/testing/redesign' || pathname.startsWith('/testing/redesign/');
  const isTestingRoute = isTestingRoutePath(pathname);

  return (
    <>
      <ScrollToTop />
      {!isRedesignRoute && !isTestingRoute && <RedesignPromoBanner />}
      {!isRedesignRoute && <TopBar />}
      {!isRedesignRoute && <Navbar setSearchQuery={setSearchQuery} />}
      <MainContent searchQuery={searchQuery} />
      {!isRedesignRoute && <Footer />}
      {!isRedesignRoute && <BackToTop />}
      {!isRedesignRoute && <PWAInstallBanner />}
    </>
  );
}

function App() {
  const [searchQuery, setSearchQuery] = useState("");

  return (
    <GlobalErrorMonitor>
      <ThemeProvider>
        <AuthProvider>
          <BookProvider>
            <QuestionProvider>
              <Router future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
                <MaintenanceGuard>
                  <AppShell searchQuery={searchQuery} setSearchQuery={setSearchQuery} />
                </MaintenanceGuard>
              </Router>
            </QuestionProvider>
          </BookProvider>
        </AuthProvider>
      </ThemeProvider>
    </GlobalErrorMonitor>
  );
}

export default App;
