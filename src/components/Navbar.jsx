import React, { useState, useEffect } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { useTheme } from "../context/ThemeContext";
import { useAuth } from "../context/AuthContext";
import { useQuestions } from "../context/QuestionContext";
import { useRoutePrefetch, prefetchPrimaryRoutes } from "../utils/routes";
import RoleViewToggle from "./RoleViewToggle";
import "./Navbar.css";

const NAVBAR_COLLAPSE_BREAKPOINT = 1200;

const Navbar = ({ setSearchQuery }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [localSearch, setLocalSearch] = useState("");
  const [showMobileSearch, setShowMobileSearch] = useState(false);
  const [showThemeMenu, setShowThemeMenu] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const { theme, setTheme } = useTheme();
  const { user, logout, isActualAdmin } = useAuth();
  const { ensureQuestionPdfsLoaded } = useQuestions() || {};
  const prefetchRoutePath = useRoutePrefetch(ensureQuestionPdfsLoaded);

  const handleLogout = async () => {
    try {
      await logout();
      setIsOpen(false);
      navigate("/");
    } catch (error) {
      console.error("Failed to log out:", error);
    }
  };

  useEffect(() => {
    let ticking = false;
    const handleScroll = () => {
      if (showMobileSearch && !ticking) {
        window.requestAnimationFrame(() => {
          setShowMobileSearch(false);
          ticking = false;
        });
        ticking = true;
      }
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, [showMobileSearch]);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (showMobileSearch && !event.target.closest('.search-container')) {
        setShowMobileSearch(false);
      }
      if (showThemeMenu && !event.target.closest('.theme-menu-scope')) {
        setShowThemeMenu(false);
      }
    };

    if (showMobileSearch || showThemeMenu) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [showMobileSearch, showThemeMenu]);

  // Lock background page scroll when mobile menu is open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden";
      document.documentElement.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
      document.documentElement.style.overflow = "";
    }

    return () => {
      document.body.style.overflow = "";
      document.documentElement.style.overflow = "";
    };
  }, [isOpen]);

  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth > NAVBAR_COLLAPSE_BREAKPOINT && isOpen) {
        setIsOpen(false);
      }
    };
    window.addEventListener("resize", handleResize, { passive: true });
    return () => window.removeEventListener("resize", handleResize);
  }, [isOpen]);

  const toggleMenu = () => {
    setIsOpen((prev) => {
      if (!prev) {
        prefetchPrimaryRoutes();
      }
      return !prev;
    });
    setShowMobileSearch(false);
    setShowThemeMenu(false);
  };

  const handleSearchSubmit = () => {
    const trimmed = localSearch.trim();
    if (setSearchQuery) setSearchQuery(trimmed);
    navigate(trimmed ? `/search?q=${encodeURIComponent(trimmed)}` : "/search");
    setIsOpen(false);
    setShowMobileSearch(false);
  };

  const handleSearchClick = (e) => {
    if (window.innerWidth <= NAVBAR_COLLAPSE_BREAKPOINT) {
      if (!showMobileSearch) {
        setShowMobileSearch(true);
        e.preventDefault();
        return;
      }
    }
    handleSearchSubmit();
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter") handleSearchSubmit();
  };

  const toggleThemeMenu = () => {
    setShowThemeMenu((current) => !current);
  };

  const handleNavMouseEnter = (e, path) => {
    prefetchRoutePath(path || e.currentTarget.getAttribute('href'));
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width > 0) {
      const xPercent = ((e.clientX - rect.left) / rect.width) * 100;
      e.currentTarget.style.setProperty('--hover-x', `${xPercent}%`);
    }
  };

  const handleNavMouseLeave = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width > 0) {
      const xPercent = ((e.clientX - rect.left) / rect.width) * 100;
      e.currentTarget.style.setProperty('--hover-x', `${xPercent}%`);
    }
  };

  const navLinkProps = (path) => ({
    onMouseEnter: (e) => handleNavMouseEnter(e, path),
    onMouseLeave: handleNavMouseLeave,
    onFocus: () => prefetchRoutePath(path),
    onTouchStart: () => prefetchRoutePath(path),
    onClick: () => setIsOpen(false),
  });

  return (
    <nav className="navbar">
      <div className="navbar-flow-bg" aria-hidden="true" />
      <div className="navbar-container">
        {/* Logo */}
        <Link to="/" className="logo-link" onClick={() => setIsOpen(false)}>
          <span className="brand-name">ExamFobiya</span>
        </Link>

        {/* Hamburger Icon */}
        <button
          type="button"
          className="menu-icon"
          onClick={toggleMenu}
          aria-label={isOpen ? "Close menu" : "Open menu"}
          aria-expanded={isOpen}
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="30"
            height="30"
            viewBox="0 0 24 24"
            fill="none"
            stroke="white"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            {isOpen ? (
              <>
                <line x1="18" y1="6" x2="6" y2="18"></line>
                <line x1="6" y1="6" x2="18" y2="18"></line>
              </>
            ) : (
              <>
                <line x1="3" y1="12" x2="21" y2="12"></line>
                <line x1="3" y1="6" x2="21" y2="6"></line>
                <line x1="3" y1="18" x2="21" y2="18"></line>
              </>
            )}
          </svg>
        </button>

        {/* Navigation Links */}
        <ul className={isOpen ? "nav-menu active" : "nav-menu"}>
          {/* Non-desktop: show the user's name at the top */}
          {user && (
            <li className="mobile-only-nav mobile-user-header">
              <span className="mobile-username">
                {user?.name || user?.fullName || user?.displayName || user?.username || user?.email || "Account"}
              </span>
            </li>
          )}

          {isActualAdmin && (
            <li className="mobile-only-nav mobile-role-toggle-item">
              <RoleViewToggle variant="mobile" />
            </li>
          )}

          <li><Link to="/" {...navLinkProps('/')}>Home</Link></li>
          <li><Link to="/books" {...navLinkProps('/books')}>Books</Link></li>
          <li><Link to="/questions" {...navLinkProps('/questions')}>Questions</Link></li>
          <li><Link to="/programming-solutions" {...navLinkProps('/programming-solutions')}>Programming Solutions</Link></li>
          <li className="nav-item-has-badge">
            <Link
              to="/solved-pyqs"
              className="nav-link-with-badge"
              {...navLinkProps('/solved-pyqs')}
            >
              <span className="nav-label-badge-anchor">
                <span>Solved PYQs</span>{' '}
                <span className="nav-new-badge" aria-label="New">NEW</span>
              </span>
            </Link>
          </li>
          <li><Link to="/about" {...navLinkProps('/about')}>About Us</Link></li>

          {user?.role === 'admin' && (
            <>
              <li className="nav-separator" aria-hidden="true">|</li>
              <li><Link to="/admin" {...navLinkProps('/admin')}>Dashboard</Link></li>
            </>
          )}

          {/* Non-desktop: Settings & Logout below Dashboard */}
          {user ? (
            <>
              {user?.role !== 'admin' && <li className="nav-separator mobile-only-nav" aria-hidden="true">|</li>}
              {isActualAdmin && (
                <li className="mobile-only-nav">
                  <Link to="/testing" {...navLinkProps('/testing')}>Testing Lab</Link>
                </li>
              )}
              <li className="mobile-only-nav">
                <Link to="/settings" {...navLinkProps('/settings')}>Settings</Link>
              </li>
              <li className="mobile-only-nav">
                <button
                  type="button"
                  className="mobile-logout-btn"
                  onClick={handleLogout}
                >
                  Logout
                </button>
              </li>
            </>
          ) : (
            <li className="mobile-only-nav mobile-only-login">
              <Link
                to="/login"
                state={{ resetCover: Date.now() }}
                onMouseEnter={() => prefetchRoutePath('/login')}
                onFocus={() => prefetchRoutePath('/login')}
                onTouchStart={() => prefetchRoutePath('/login')}
                onClick={() => {
                  setIsOpen(false);
                  if (location.pathname === '/login' || location.pathname === '/register') {
                    window.dispatchEvent(new CustomEvent('examfobiya:reset-login-cover'));
                  }
                }}
              >
                Login
              </Link>
            </li>
          )}
        </ul>

        {/* Action Group: Theme + Search */}
        <div className="navbar-actions">
          {/* Theme Dropdown */}
          <div className="theme-dropdown-container theme-menu-scope" style={{ position: 'relative' }}>
            <button className="theme-toggle" onClick={toggleThemeMenu} aria-label={`Toggle Theme (Current: ${theme})`} aria-expanded={showThemeMenu}>
              <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="feather feather-palette">
                <circle cx="13.5" cy="6.5" r=".5"></circle>
                <circle cx="17.5" cy="10.5" r=".5"></circle>
                <circle cx="8.5" cy="7.5" r=".5"></circle>
                <circle cx="6.5" cy="12.5" r=".5"></circle>
                <path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125a1.64 1.64 0 0 1 1.668-1.668h1.996c3.051 0 5.555-2.503 5.555-5.554C21.965 6.012 17.461 2 12 2z"></path>
              </svg>
            </button>
            {showThemeMenu && (
              <div className="account-dropdown theme-dropdown-menu" role="menu">
                <button type="button" className={`account-dropdown-item theme-option-card ${theme === 'light' ? 'active' : ''}`} onClick={() => { setTheme('light'); setShowThemeMenu(false); }}>
                  <div className="theme-card-colors">
                    <div style={{ background: '#2575fc' }}></div>
                    <div style={{ background: '#1e40af' }}></div>
                    <div style={{ background: '#ffd700' }}></div>
                    <div style={{ background: '#f4f7f6' }}></div>
                  </div>
                  <div className="theme-card-label">Light</div>
                </button>
                <button type="button" className={`account-dropdown-item theme-option-card ${theme === 'dark' ? 'active' : ''}`} onClick={() => { setTheme('dark'); setShowThemeMenu(false); }}>
                  <div className="theme-card-colors">
                    <div style={{ background: '#4b6cb7' }}></div>
                    <div style={{ background: '#182848' }}></div>
                    <div style={{ background: '#ffd700' }}></div>
                    <div style={{ background: '#121212' }}></div>
                  </div>
                  <div className="theme-card-label">Dark</div>
                </button>
                <button type="button" className={`account-dropdown-item theme-option-card ${theme === 'vintage' ? 'active' : ''}`} onClick={() => { setTheme('vintage'); setShowThemeMenu(false); }}>
                  <div className="theme-card-colors">
                    <div style={{ background: '#795548' }}></div>
                    <div style={{ background: '#3e2723' }}></div>
                    <div style={{ background: '#e65100' }}></div>
                    <div style={{ background: '#f4ebd8' }}></div>
                  </div>
                  <div className="theme-card-label">Vintage</div>
                </button>
                <button type="button" className={`account-dropdown-item theme-option-card ${theme === 'ocean' ? 'active' : ''}`} onClick={() => { setTheme('ocean'); setShowThemeMenu(false); }}>
                  <div className="theme-card-colors">
                    <div style={{ background: '#0891b2' }}></div>
                    <div style={{ background: '#164e63' }}></div>
                    <div style={{ background: '#ebd576' }}></div>
                    <div style={{ background: '#e7f5ff' }}></div>
                  </div>
                  <div className="theme-card-label">Ocean</div>
                </button>
                <button type="button" className={`account-dropdown-item theme-option-card ${theme === 'midnight' ? 'active' : ''}`} onClick={() => { setTheme('midnight'); setShowThemeMenu(false); }}>
                  <div className="theme-card-colors">
                    <div style={{ background: '#818cf8' }}></div>
                    <div style={{ background: '#0f0f1a' }}></div>
                    <div style={{ background: '#22d3ee' }}></div>
                    <div style={{ background: '#000000' }}></div>
                  </div>
                  <div className="theme-card-label">Midnight</div>
                </button>
                <button type="button" className={`account-dropdown-item theme-option-card ${theme === 'nord' ? 'active' : ''}`} onClick={() => { setTheme('nord'); setShowThemeMenu(false); }}>
                  <div className="theme-card-colors">
                    <div style={{ background: '#5e81ac' }}></div>
                    <div style={{ background: '#2e3440' }}></div>
                    <div style={{ background: '#88c0d0' }}></div>
                    <div style={{ background: '#eceff4' }}></div>
                  </div>
                  <div className="theme-card-label">Nord</div>
                </button>
                <button type="button" className={`account-dropdown-item theme-option-card ${theme === 'sunset' ? 'active' : ''}`} onClick={() => { setTheme('sunset'); setShowThemeMenu(false); }}>
                  <div className="theme-card-colors">
                    <div style={{ background: '#ff7e5f' }}></div>
                    <div style={{ background: '#6a3093' }}></div>
                    <div style={{ background: '#feb47b' }}></div>
                    <div style={{ background: '#4a2f4f' }}></div>
                  </div>
                  <div className="theme-card-label">Sunset</div>
                </button>
                <button type="button" className={`account-dropdown-item theme-option-card ${theme === 'espresso' ? 'active' : ''}`} onClick={() => { setTheme('espresso'); setShowThemeMenu(false); }}>
                  <div className="theme-card-colors">
                    <div style={{ background: '#e8b478' }}></div>
                    <div style={{ background: '#45362b' }}></div>
                    <div style={{ background: '#f6c95e' }}></div>
                    <div style={{ background: '#2b211a' }}></div>
                  </div>
                  <div className="theme-card-label">Espresso</div>
                </button>
              </div>
            )}
          </div>

          {/* Search Bar */}
          <div className={`search-container ${showMobileSearch ? "active" : ""}`}>
            <input
              id="site-search-input"
              name="search"
              type="text"
              placeholder="Search..."
              className="search-input"
              value={localSearch}
              onChange={(e) => setLocalSearch(e.target.value)}
              onFocus={() => prefetchRoutePath('/search')}
              onKeyDown={handleKeyDown}
            />
            <button className="search-btn" onClick={handleSearchClick} aria-label="Search">
              <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="11" cy="11" r="8"></circle>
                <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
              </svg>
            </button>
          </div>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
