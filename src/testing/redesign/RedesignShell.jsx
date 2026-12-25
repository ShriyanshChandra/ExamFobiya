import React, { useState, useEffect, useRef } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/AuthContext';
import RoleViewToggle from '../../components/RoleViewToggle';
import BackToTop from '../../components/BackToTop';
import { createRoutePrefetchHandlers } from '../../utils/routes';
import useRedesignFonts from './useRedesignFonts';
import RedesignBrandLogo from './RedesignBrandLogo';
import RedesignThemeIcon from './RedesignThemeIcon';
import { hasSeenBookmarks, hasSeenUsername } from './useRedesignBookmarks';
import { REDESIGN_ROUTES } from './redesignRoutes';
import './redesignTokens.css';
import './RedesignShell.css';

const THEME_OPTIONS = [
  { id: 'light', label: 'Light', swatches: ['#f8fafc', '#0f172a', '#2563eb', '#f59e0b'] },
  { id: 'dark', label: 'Dark', swatches: ['#0b1120', '#111827', '#818cf8', '#fbbf24'] },
  { id: 'midnight', label: 'Midnight', swatches: ['#000000', '#0a0a14', '#818cf8', '#22d3ee'] },
  { id: 'vintage', label: 'Vintage', swatches: ['#efe2ca', '#7c2d12', '#b45309', '#f9f0e0'] },
  { id: 'ocean', label: 'Ocean', swatches: ['#dcf0f7', '#0e7490', '#0f766e', '#f1f9fc'] },
  { id: 'nord', label: 'Nord', swatches: ['#cfd8e6', '#455880', '#43648e', '#e4eaf2'] },
  { id: 'sunset', label: 'Sunset', swatches: ['#2d1b36', '#392344', '#ff9a7b', '#feb47b'] },
  { id: 'espresso', label: 'Espresso', swatches: ['#2b211a', '#382b22', '#e8b478', '#f6c95e'] },
];

const NAV_LINKS = [
  { label: 'Home', to: REDESIGN_ROUTES.home },
  { label: 'Books', to: REDESIGN_ROUTES.books },
  { label: 'Questions', to: REDESIGN_ROUTES.questions },
  { label: 'Code Solutions', to: REDESIGN_ROUTES.programmingSolutions },
  { label: 'Solved PYQs', to: REDESIGN_ROUTES.solvedPyqs, badge: 'New' },
  { label: 'About', to: REDESIGN_ROUTES.about },
];

const getOriginalRoutePath = (pathname) => {
  const prefix = '/testing/redesign';
  if (!pathname || pathname === prefix || pathname === `${prefix}/`) return '/';
  if (pathname.startsWith(`${prefix}/`)) {
    const rest = pathname.slice(prefix.length);
    if (rest === '/bookmarks' || rest.startsWith('/bookmarks/')) return '/';
    return rest || '/';
  }
  return '/';
};

const RedesignShell = ({ children, onSearchTrigger }) => {
  useRedesignFonts();

  const { theme, setTheme } = useTheme();
  const { user, logout, isActualAdmin } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const [menuOpen, setMenuOpen] = useState(false);
  const [themeOpen, setThemeOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [labBarExpanded, setLabBarExpanded] = useState(true);
  const [showTopStrip, setShowTopStrip] = useState(true);
  const [stripHeight, setStripHeight] = useState(44);
  const [bookmarksSeen, setBookmarksSeen] = useState(() => hasSeenBookmarks(user?.uid));
  const [usernameSeen, setUsernameSeen] = useState(() => hasSeenUsername(user?.uid));

  const stripRef = useRef(null);
  const lastScrollYRef = useRef(0);
  const showTopStripRef = useRef(true);

  useEffect(() => {
    const syncSeen = () => {
      setBookmarksSeen(hasSeenBookmarks(user?.uid));
      setUsernameSeen(hasSeenUsername(user?.uid));
    };
    syncSeen();
    window.addEventListener('storage', syncSeen);
    window.addEventListener('ef-redesign-bookmarks-change', syncSeen);
    return () => {
      window.removeEventListener('storage', syncSeen);
      window.removeEventListener('ef-redesign-bookmarks-change', syncSeen);
    };
  }, [user?.uid]);

  const showBookmarksDot = Boolean(user?.uid && !bookmarksSeen);
  const showUsernameDot = Boolean(user?.uid && !usernameSeen);
  const showAccountDot = showBookmarksDot || showUsernameDot;

  const themeRef = useRef(null);
  const accountRef = useRef(null);

  useEffect(() => {
    setMenuOpen(false);
    setAccountOpen(false);
    setShowTopStrip(true);
    showTopStripRef.current = true;
    lastScrollYRef.current = 0;
  }, [location.pathname]);

  useEffect(() => {
    const el = stripRef.current;
    if (!el) return undefined;

    const measure = () => {
      const next = Math.ceil(el.getBoundingClientRect().height);
      if (next > 0) {
        setStripHeight((prev) => (prev === next ? prev : next));
      }
    };

    measure();
    if (typeof ResizeObserver !== 'undefined') {
      const observer = new ResizeObserver(measure);
      observer.observe(el);
      return () => observer.disconnect();
    }

    let rafId = null;
    const onResize = () => {
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = null;
        measure();
      });
    };
    window.addEventListener('resize', onResize, { passive: true });
    return () => {
      window.removeEventListener('resize', onResize);
      if (rafId !== null) window.cancelAnimationFrame(rafId);
    };
  }, [labBarExpanded]);

  useEffect(() => {
    let rafId = null;
    lastScrollYRef.current = typeof window !== 'undefined' ? window.scrollY : 0;

    const updateOnScroll = () => {
      rafId = null;
      const y = window.scrollY;
      const delta = y - lastScrollYRef.current;

      if (y <= 40) {
        if (!showTopStripRef.current) {
          showTopStripRef.current = true;
          setShowTopStrip(true);
        }
        lastScrollYRef.current = y;
        return;
      }

      if (delta > 6 && showTopStripRef.current) {
        showTopStripRef.current = false;
        setShowTopStrip(false);
        lastScrollYRef.current = y;
      } else if (delta < -6 && !showTopStripRef.current) {
        showTopStripRef.current = true;
        setShowTopStrip(true);
        lastScrollYRef.current = y;
      } else if (Math.abs(delta) > 6) {
        lastScrollYRef.current = y;
      }
    };

    const handleScroll = () => {
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(updateOnScroll);
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', handleScroll);
      if (rafId !== null) window.cancelAnimationFrame(rafId);
    };
  }, []);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (themeRef.current && !themeRef.current.contains(event.target)) {
        setThemeOpen(false);
      }
      if (accountRef.current && !accountRef.current.contains(event.target)) {
        setAccountOpen(false);
      }
    };
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setThemeOpen(false);
        setAccountOpen(false);
        setMenuOpen(false);
      }
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        if (typeof onSearchTrigger === 'function') {
          onSearchTrigger();
        } else {
          navigate(REDESIGN_ROUTES.search);
        }
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [navigate, onSearchTrigger]);

  useEffect(() => {
    if (!menuOpen) return undefined;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onResize = () => {
      if (window.innerWidth > 1080) setMenuOpen(false);
    };
    window.addEventListener('resize', onResize, { passive: true });
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('resize', onResize);
    };
  }, [menuOpen]);

  const handleLogout = async () => {
    try {
      await logout();
      setAccountOpen(false);
      navigate(REDESIGN_ROUTES.login);
    } catch (error) {
      console.error('Logout failed:', error);
    }
  };

  const userName =
    user?.name || user?.fullName || user?.displayName || user?.username || user?.email || 'Account';
  const userInitial = String(userName).trim().charAt(0).toUpperCase() || 'A';

  const isNavActive = (to) => {
    if (to === REDESIGN_ROUTES.home) return location.pathname === REDESIGN_ROUTES.home;
    return location.pathname === to || location.pathname.startsWith(`${to}/`);
  };

  const handleSearchClick = () => {
    if (typeof onSearchTrigger === 'function') {
      onSearchTrigger();
    } else {
      navigate(REDESIGN_ROUTES.search);
    }
  };

  const aboutPrefetch = createRoutePrefetchHandlers(REDESIGN_ROUTES.about);
  const wellnessPrefetch = createRoutePrefetchHandlers(REDESIGN_ROUTES.wellness);
  const termsPrefetch = createRoutePrefetchHandlers(REDESIGN_ROUTES.terms);
  const privacyPrefetch = createRoutePrefetchHandlers(REDESIGN_ROUTES.privacy);
  const originalRoutePath = getOriginalRoutePath(location.pathname);

  const isStripRevealed = showTopStrip || menuOpen || themeOpen || accountOpen;

  return (
    <div className="ef-redesign-root">
      <div
        className={`ef-top-chrome${isStripRevealed ? '' : ' is-strip-hidden'}`}
        style={{ '--ef-strip-h': `${stripHeight}px` }}
      >
        {/* Unobtrusive top bar + dev notice (slides back in whenever scrolling up) */}
        <div ref={stripRef} className="ef-lab-strip" aria-label="Testing Lab preview controls">
        <div className="ef-container-wide ef-lab-strip-inner">
          <div className={`ef-lab-dock${labBarExpanded ? '' : ' is-collapsed'}`}>
            {labBarExpanded ? (
              <>
                <Link to="/testing" className="ef-lab-dock-link ef-lab-dock-back">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <polyline points="15 18 9 12 15 6" />
                  </svg>
                  <span>Lab</span>
                </Link>
                <span className="ef-lab-dock-sep" aria-hidden="true" />
                <Link
                  to={REDESIGN_ROUTES.home}
                  className={`ef-lab-dock-link${location.pathname === REDESIGN_ROUTES.home ? ' is-active' : ''}`}
                >
                  3.0 Home
                </Link>
                <Link
                  to={REDESIGN_ROUTES.books}
                  className={`ef-lab-dock-link${location.pathname.startsWith(REDESIGN_ROUTES.books) ? ' is-active' : ''}`}
                >
                  Books
                </Link>
                <Link
                  to={REDESIGN_ROUTES.questions}
                  className={`ef-lab-dock-link${location.pathname.startsWith(REDESIGN_ROUTES.questions) ? ' is-active' : ''}`}
                >
                  Questions
                </Link>
                <Link
                  to={REDESIGN_ROUTES.programmingSolutions}
                  className={`ef-lab-dock-link${location.pathname.startsWith(REDESIGN_ROUTES.programmingSolutions) ? ' is-active' : ''}`}
                >
                  Code
                </Link>
                <Link
                  to={REDESIGN_ROUTES.solvedPyqs}
                  className={`ef-lab-dock-link${location.pathname.startsWith(REDESIGN_ROUTES.solvedPyqs) ? ' is-active' : ''}`}
                >
                  PYQs
                </Link>
                <Link
                  to={REDESIGN_ROUTES.admin}
                  className={`ef-lab-dock-link${location.pathname.startsWith(REDESIGN_ROUTES.admin) ? ' is-active' : ''}`}
                >
                  Admin
                </Link>
                {isActualAdmin && (
                  <div className="ef-lab-dock-toggle">
                    <RoleViewToggle variant="topbar" />
                  </div>
                )}
                <button
                  type="button"
                  className="ef-lab-dock-hide"
                  onClick={() => setLabBarExpanded(false)}
                  aria-label="Collapse preview bar"
                  title="Collapse"
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <line x1="18" y1="6" x2="6" y2="18" />
                    <line x1="6" y1="6" x2="18" y2="18" />
                  </svg>
                </button>
              </>
            ) : (
              <button
                type="button"
                className="ef-lab-dock-reopen"
                onClick={() => setLabBarExpanded(true)}
                aria-label="Show Testing Lab preview bar"
              >
                Preview Controls
              </button>
            )}
          </div>

          <div className="ef-dev-notice" role="status" aria-label="ExamFobiya 3.0 development status">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <circle cx="12" cy="12" r="10" />
              <line x1="12" y1="8" x2="12" y2="12" />
              <line x1="12" y1="16" x2="12.01" y2="16" />
            </svg>
            <span>This update is under development and is currently supported on PC browsers only.</span>
          </div>
        </div>
      </div>

      <header className="ef-nav-header">
        <div className="ef-container-wide ef-nav-inner">
          <div className="ef-nav-left">
            <button
              type="button"
              className="ef-icon-btn ef-nav-menu-btn"
              onClick={() => setMenuOpen((v) => !v)}
              aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={menuOpen}
            >
              {menuOpen ? (
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              ) : (
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <line x1="4" y1="7" x2="20" y2="7" />
                  <line x1="4" y1="12" x2="20" y2="12" />
                  <line x1="4" y1="17" x2="20" y2="17" />
                </svg>
              )}
            </button>

            <Link to="/testing/redesign" className="ef-brand-link" aria-label="ExamFobiya redesign home">
              <RedesignBrandLogo size={34} />
              <span className="ef-brand-wordmark">ExamFobiya</span>
            </Link>
          </div>

          <nav className="ef-nav-links" aria-label="Primary navigation">
            {NAV_LINKS.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className={`ef-nav-link${isNavActive(item.to) ? ' is-active' : ''}`}
              >
                <span>{item.label}</span>
                {item.badge && <span className="ef-nav-new-badge">{item.badge}</span>}
              </Link>
            ))}
          </nav>

          <div className="ef-nav-actions">
            <Link
              to={originalRoutePath}
              className="ef-back-original-btn"
              aria-label="Back to original Examfobiya 2.0"
              title="Back to original Examfobiya 2.0"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <line x1="19" y1="12" x2="5" y2="12" />
                <polyline points="12 19 5 12 12 5" />
              </svg>
              <span className="ef-back-original-label">Back to 2.0</span>
            </Link>

            <div className="ef-popover-scope" ref={themeRef}>
              <button
                type="button"
                className="ef-icon-btn"
                onClick={() => {
                  setThemeOpen((v) => !v);
                  setAccountOpen(false);
                }}
                aria-label={`Change theme (current: ${theme})`}
                aria-expanded={themeOpen}
                title={`Theme: ${THEME_OPTIONS.find((opt) => opt.id === theme)?.label || theme}`}
              >
                <RedesignThemeIcon theme={theme} size={18} />
              </button>

              {themeOpen && (
                <div className="ef-popover ef-theme-popover" role="menu" aria-label="Theme selector">
                  <div className="ef-popover-title">Appearance</div>
                  <div className="ef-theme-grid">
                    {THEME_OPTIONS.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        role="menuitem"
                        className={`ef-theme-tile${theme === opt.id ? ' is-active' : ''}`}
                        onClick={() => {
                          setTheme(opt.id);
                          setThemeOpen(false);
                        }}
                      >
                        <span className="ef-theme-swatches" aria-hidden="true">
                          {opt.swatches.map((hex) => (
                            <span key={hex} style={{ backgroundColor: hex }} />
                          ))}
                        </span>
                        <span className="ef-theme-label">
                          <RedesignThemeIcon theme={opt.id} size={14} className="ef-theme-tile-icon" />
                          <span>{opt.label}</span>
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <button
              type="button"
              className="ef-search-trigger"
              onClick={handleSearchClick}
              aria-label="Search books, questions, and PYQs"
            >
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <circle cx="11" cy="11" r="8" />
                <line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
              <span className="ef-search-trigger-label">Search...</span>
              <kbd className="ef-search-kbd">Ctrl K</kbd>
            </button>

            {user ? (
              <div className="ef-popover-scope" ref={accountRef}>
                <button
                  type="button"
                  className="ef-avatar-btn"
                  onClick={() => {
                    setAccountOpen((v) => !v);
                    setThemeOpen(false);
                  }}
                  aria-label="Account menu"
                  aria-expanded={accountOpen}
                >
                  <span className="ef-avatar-circle">{userInitial}</span>
                  <span className="ef-avatar-name">{userName}</span>
                  {showAccountDot && <span className="ef-avatar-dot" aria-label="New feature inside" />}
                </button>

                {accountOpen && (
                  <div className="ef-popover ef-account-popover" role="menu">
                    <div className="ef-account-head">
                      <strong>{userName}</strong>
                      <span>{user?.email || (isActualAdmin ? 'Admin' : 'Member')}</span>
                    </div>
                    {isActualAdmin && (
                      <Link to="/testing" className="ef-menu-item" role="menuitem">
                        Testing Lab
                      </Link>
                    )}
                    {user?.role === 'admin' && (
                      <Link to={REDESIGN_ROUTES.admin} className="ef-menu-item" role="menuitem">
                        Admin Dashboard
                      </Link>
                    )}
                    <Link to={REDESIGN_ROUTES.bookmarks} className="ef-menu-item" role="menuitem">
                      <span>Bookmarks</span>
                      {showBookmarksDot && <span className="ef-nav-dot" aria-label="New" />}
                    </Link>
                    <Link to={REDESIGN_ROUTES.settings} className="ef-menu-item" role="menuitem">
                      <span>Settings</span>
                      {showUsernameDot && <span className="ef-nav-dot" aria-label="New" />}
                    </Link>
                    <Link to={originalRoutePath} className="ef-menu-item" role="menuitem">
                      Back to Examfobiya 2.0
                    </Link>
                    <button
                      type="button"
                      className="ef-menu-item ef-menu-item-danger"
                      role="menuitem"
                      onClick={handleLogout}
                    >
                      Sign out
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <Link to={REDESIGN_ROUTES.login} className="ef-btn ef-btn-outline ef-btn-sm">
                Sign in
              </Link>
            )}
          </div>
        </div>

        {menuOpen && (
          <div className="ef-mobile-drawer" role="dialog" aria-label="Mobile navigation">
            <div className="ef-mobile-drawer-links">
              {NAV_LINKS.map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`ef-mobile-nav-link${isNavActive(item.to) ? ' is-active' : ''}`}
                  onClick={() => setMenuOpen(false)}
                >
                  <span>{item.label}</span>
                  {item.badge && <span className="ef-pill ef-pill-highlight">{item.badge}</span>}
                </Link>
              ))}
            </div>

            <div className="ef-mobile-drawer-footer">
              {isActualAdmin && (
                <div className="ef-mobile-role-row">
                  <RoleViewToggle variant="mobile" />
                </div>
              )}
              <Link to={originalRoutePath} className="ef-btn ef-btn-outline" onClick={() => setMenuOpen(false)}>
                Back to Examfobiya 2.0
              </Link>
              {isActualAdmin && (
                <Link to="/testing" className="ef-btn ef-btn-ghost" onClick={() => setMenuOpen(false)}>
                  Back to Testing Lab
                </Link>
              )}
              {user ? (
                <>
                  <Link to={REDESIGN_ROUTES.bookmarks} className="ef-btn ef-btn-ghost" onClick={() => setMenuOpen(false)}>
                    <span>Bookmarks</span>
                    {showBookmarksDot && <span className="ef-pill ef-pill-highlight">New</span>}
                  </Link>
                  <Link to={REDESIGN_ROUTES.settings} className="ef-btn ef-btn-ghost" onClick={() => setMenuOpen(false)}>
                    <span>Settings</span>
                    {showUsernameDot && <span className="ef-pill ef-pill-highlight">New</span>}
                  </Link>
                  <button type="button" className="ef-btn ef-btn-outline" onClick={handleLogout}>
                    Sign out
                  </button>
                </>
              ) : (
                <Link to={REDESIGN_ROUTES.login} className="ef-btn ef-btn-primary" onClick={() => setMenuOpen(false)}>
                  Sign in
                </Link>
              )}
            </div>
          </div>
        )}
      </header>
      </div>

      <main className="ef-main">{children}</main>

      <footer className="ef-footer">
        <div className="ef-container ef-footer-grid">
          <div className="ef-footer-brand">
            <Link to="/testing/redesign" className="ef-brand-link">
              <RedesignBrandLogo size={36} />
              <span className="ef-brand-wordmark">ExamFobiya</span>
            </Link>
            <p>
              Curated textbooks, syllabus indexes, previous year question papers, and programming solutions for BCA, DCA, and PGDCA students.
            </p>
          </div>

          <div className="ef-footer-col">
            <h4>Resources</h4>
            <ul>
              <li><Link to={REDESIGN_ROUTES.books}>Book Library</Link></li>
              <li><Link to={REDESIGN_ROUTES.questions}>Question Papers</Link></li>
              <li><Link to={REDESIGN_ROUTES.programmingSolutions}>Programming Solutions</Link></li>
              <li><Link to={REDESIGN_ROUTES.solvedPyqs}>Solved PYQs</Link></li>
            </ul>
          </div>

          <div className="ef-footer-col">
            <h4>Platform</h4>
            <ul>
              <li><Link to={REDESIGN_ROUTES.about} {...aboutPrefetch}>About Us</Link></li>
              <li><Link to={REDESIGN_ROUTES.wellness} {...wellnessPrefetch}>Wellness &amp; Health</Link></li>
              <li><Link to={REDESIGN_ROUTES.terms} {...termsPrefetch}>Terms &amp; Conditions</Link></li>
              <li><Link to={REDESIGN_ROUTES.privacy} {...privacyPrefetch}>Privacy Policy</Link></li>
            </ul>
          </div>

          <div className="ef-footer-col">
            <h4>Connect</h4>
            <ul>
              <li><a href="mailto:examfobiya@gmail.com">examfobiya@gmail.com</a></li>
              <li>
                <a href="https://instagram.com/examfobiya" target="_blank" rel="noopener noreferrer">
                  Instagram (@examfobiya)
                </a>
              </li>
              <li>
                <a href="https://forms.gle/3iqKFx2hFwBuoPsE7" target="_blank" rel="noopener noreferrer">
                  Share Feedback
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="ef-container ef-footer-bottom">
          <span>&copy; {new Date().getFullYear()} ExamFobiya. All rights reserved.</span>
          <span className="ef-footer-preview-tag">ExamFobiya 3.0 · Under Development (PC Browsers Only)</span>
        </div>
      </footer>

      <BackToTop />
    </div>
  );
};

export default RedesignShell;
