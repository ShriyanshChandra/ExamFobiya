import React, { useMemo, useRef, useState, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useBooks } from '../../context/BookContext';
import { useQuestions } from '../../context/QuestionContext';
import { createRoutePrefetchHandlers } from '../../utils/routes';
import useSEO from '../../utils/useSEO';
import RedesignShell from './RedesignShell';
import RedesignBookCard from './RedesignBookCard';
import RedesignHeroPattern from './RedesignHeroPattern';
import { REDESIGN_ROUTES } from './redesignRoutes';
import './RedesignHome.css';

const SPOTLIGHT_TABS = [
  { id: 'ALL', label: 'All Courses' },
  { id: 'BCA', label: 'BCA' },
  { id: 'DCA', label: 'DCA' },
  { id: 'PGDCA', label: 'PGDCA' },
];

const PROGRAMS = [
  {
    id: 'BCA',
    name: 'BCA',
    fullName: 'Bachelor of Computer Applications',
    description: 'Programming fundamentals, data structures, databases, and semester exam guides.',
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <polyline points="16 18 22 12 16 6" />
        <polyline points="8 6 2 12 8 18" />
      </svg>
    ),
  },
  {
    id: 'DCA',
    name: 'DCA',
    fullName: 'Diploma in Computer Applications',
    description: 'Focused textbooks covering office suites, fundamentals, C programming, and web basics.',
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect x="2" y="3" width="20" height="14" rx="2" ry="2" />
        <line x1="8" y1="21" x2="16" y2="21" />
        <line x1="12" y1="17" x2="12" y2="21" />
      </svg>
    ),
  },
  {
    id: 'PGDCA',
    name: 'PGDCA',
    fullName: 'Post Graduate Diploma',
    description: 'Advanced RDBMS, networking, accounting, and system analysis references with PYQs.',
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <ellipse cx="12" cy="5" rx="9" ry="3" />
        <path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3" />
        <path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5" />
      </svg>
    ),
  },
];

const BookShelfRow = ({ id, index, kicker, title, books, loading, viewAllTo, viewAllState, viewAllLabel }) => {
  const railRef = useRef(null);

  const scrollRail = (dir) => {
    const el = railRef.current;
    if (!el) return;
    const distance = Math.max(el.clientWidth * 0.78, 280);
    el.scrollBy({ left: dir * distance, behavior: 'smooth' });
  };

  return (
    <section className="ef-section" aria-labelledby={`${id}-heading`}>
      <div className="ef-container">
        <div className="ef-section-head">
          <div>
            <span className="ef-section-kicker">
              {index && <span className="ef-section-index">{index}</span>}
              <span>{kicker}</span>
            </span>
            <h2 id={`${id}-heading`} className="ef-section-title">{title}</h2>
          </div>

          <div className="ef-section-controls">
            {books.length > 5 && (
              <div className="ef-arrow-group" aria-label={`Scroll ${title}`}>
                <button
                  type="button"
                  className="ef-arrow-btn"
                  onClick={() => scrollRail(-1)}
                  aria-label={`Previous ${title}`}
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <polyline points="15 18 9 12 15 6" />
                  </svg>
                </button>
                <button
                  type="button"
                  className="ef-arrow-btn"
                  onClick={() => scrollRail(1)}
                  aria-label={`Next ${title}`}
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <polyline points="9 18 15 12 9 6" />
                  </svg>
                </button>
              </div>
            )}

            <Link to={viewAllTo} state={viewAllState} className="ef-text-link">
              <span>{viewAllLabel}</span>
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <line x1="5" y1="12" x2="19" y2="12" />
                <polyline points="12 5 19 12 12 19" />
              </svg>
            </Link>
          </div>
        </div>

        {loading ? (
          <div className="ef-skeleton-grid" aria-busy="true" aria-label={`Loading ${title}`}>
            {[0, 1, 2, 3, 4].map((slot) => (
              <div className="ef-skeleton-card" key={slot}>
                <div className="ef-skeleton-cover" />
                <div className="ef-skeleton-lines">
                  <div className="ef-skeleton-line ef-skeleton-short" />
                  <div className="ef-skeleton-line" />
                  <div className="ef-skeleton-line ef-skeleton-btn" />
                </div>
              </div>
            ))}
          </div>
        ) : books.length === 0 ? (
          <div className="ef-empty-banner">
            <p>Books for {title} will appear here once cataloged.</p>
            <Link to={REDESIGN_ROUTES.books} className="ef-btn ef-btn-outline ef-btn-sm">
              Browse full catalog
            </Link>
          </div>
        ) : (
          <div ref={railRef} className={`ef-shelf-track${books.length <= 5 ? ' is-grid' : ''}`}>
            {books.map((book) => (
              <div className="ef-shelf-item" key={book.id}>
                <RedesignBookCard book={book} />
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
};

const NetworkIllustration = () => (
  <svg
    className="ef-mock-svg"
    viewBox="0 0 160 88"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
  >
    <path
      d="M34 26L80 44M126 24L80 44M40 66L80 44M122 65L80 44M34 26L126 24"
      stroke="var(--ef-border-strong)"
      strokeWidth="1.6"
      strokeDasharray="3 3"
    />
    <path
      d="M34 26L80 44L122 65"
      stroke="var(--ef-accent)"
      strokeWidth="1.8"
      strokeOpacity="0.65"
    />
    <circle cx="80" cy="44" r="15" fill="var(--ef-accent-soft)" stroke="var(--ef-accent)" strokeWidth="1.8" />
    <rect x="72" y="38" width="16" height="12" rx="2.5" fill="var(--ef-bg-surface)" stroke="var(--ef-accent)" strokeWidth="1.6" />
    <line x1="76" y1="42" x2="84" y2="42" stroke="var(--ef-accent)" strokeWidth="1.5" strokeLinecap="round" />
    <line x1="76" y1="46" x2="81" y2="46" stroke="var(--ef-accent)" strokeWidth="1.5" strokeLinecap="round" />
    <circle cx="34" cy="26" r="8.5" fill="var(--ef-bg-surface)" stroke="var(--ef-border-strong)" strokeWidth="1.6" />
    <circle cx="34" cy="26" r="3.2" fill="var(--ef-accent)" />
    <circle cx="126" cy="24" r="8.5" fill="var(--ef-bg-surface)" stroke="var(--ef-border-strong)" strokeWidth="1.6" />
    <circle cx="126" cy="24" r="3.2" fill="var(--ef-text-muted)" />
    <circle cx="40" cy="66" r="8.5" fill="var(--ef-bg-surface)" stroke="var(--ef-border-strong)" strokeWidth="1.6" />
    <circle cx="40" cy="66" r="3.2" fill="var(--ef-text-muted)" />
    <circle cx="122" cy="65" r="8.5" fill="var(--ef-bg-surface)" stroke="var(--ef-accent)" strokeWidth="1.6" />
    <circle cx="122" cy="65" r="3.2" fill="var(--ef-accent)" />
  </svg>
);

const DatabaseIllustration = () => (
  <svg
    className="ef-mock-svg"
    viewBox="0 0 160 88"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
  >
    {/* Stacked database cylinder */}
    <path
      d="M24 27v34c0 5.5 11.6 10 26 10s26-4.5 26-10V27"
      fill="var(--ef-bg-surface)"
      stroke="var(--ef-border-strong)"
      strokeWidth="1.6"
    />
    <path
      d="M24 38.5c0 5.5 11.6 10 26 10s26-4.5 26-10"
      stroke="var(--ef-accent)"
      strokeWidth="1.6"
      strokeOpacity="0.65"
    />
    <path
      d="M24 50c0 5.5 11.6 10 26 10s26-4.5 26-10"
      stroke="var(--ef-border-strong)"
      strokeWidth="1.6"
    />
    <ellipse cx="50" cy="27" rx="26" ry="9.5" fill="var(--ef-accent-soft)" stroke="var(--ef-accent)" strokeWidth="1.7" />
    {/* Connector line */}
    <path d="M76 44H90" stroke="var(--ef-accent)" strokeWidth="1.6" strokeDasharray="3 2.5" />
    {/* Mini relational table */}
    <rect x="90" y="21" width="48" height="46" rx="5" fill="var(--ef-bg-surface)" stroke="var(--ef-border-strong)" strokeWidth="1.6" />
    <path d="M90 33h48" stroke="var(--ef-border-strong)" strokeWidth="1.5" />
    <path d="M90 26a5 5 0 0 1 5-5h38a5 5 0 0 1 5 5v7H90v-7z" fill="var(--ef-accent-soft)" />
    <line x1="108" y1="33" x2="108" y2="67" stroke="var(--ef-border-strong)" strokeWidth="1.4" />
    <line x1="90" y1="44.5" x2="138" y2="44.5" stroke="var(--ef-border-strong)" strokeWidth="1.2" />
    <line x1="90" y1="56" x2="138" y2="56" stroke="var(--ef-border-strong)" strokeWidth="1.2" />
    <rect x="95" y="37" width="8" height="4" rx="1.5" fill="var(--ef-accent)" fillOpacity="0.8" />
    <rect x="113" y="37" width="19" height="4" rx="1.5" fill="var(--ef-text-muted)" fillOpacity="0.35" />
    <rect x="95" y="48.5" width="8" height="4" rx="1.5" fill="var(--ef-text-muted)" fillOpacity="0.45" />
    <rect x="113" y="48.5" width="15" height="4" rx="1.5" fill="var(--ef-text-muted)" fillOpacity="0.3" />
    <rect x="95" y="59.5" width="8" height="4" rx="1.5" fill="var(--ef-text-muted)" fillOpacity="0.45" />
    <rect x="113" y="59.5" width="20" height="4" rx="1.5" fill="var(--ef-accent)" fillOpacity="0.45" />
  </svg>
);

const TreeIllustration = () => (
  <svg
    className="ef-mock-svg"
    viewBox="0 0 160 88"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
  >
    {/* BST edges */}
    <path
      d="M80 20L46 46M80 20L114 46M46 46L26 70M46 46L66 70M114 46L96 70M114 46L134 70"
      stroke="var(--ef-border-strong)"
      strokeWidth="1.8"
      strokeLinecap="round"
    />
    {/* Highlighted BST search path */}
    <path
      d="M80 20L46 46L66 70"
      stroke="var(--ef-accent)"
      strokeWidth="2"
      strokeLinecap="round"
    />
    {/* Root */}
    <circle cx="80" cy="20" r="10.5" fill="var(--ef-accent)" stroke="var(--ef-bg-surface)" strokeWidth="2" />
    <circle cx="80" cy="20" r="3.2" fill="var(--ef-on-accent)" />
    {/* Level 2 */}
    <circle cx="46" cy="46" r="9" fill="var(--ef-accent-soft)" stroke="var(--ef-accent)" strokeWidth="1.8" />
    <circle cx="114" cy="46" r="9" fill="var(--ef-bg-surface)" stroke="var(--ef-border-strong)" strokeWidth="1.6" />
    {/* Leaves */}
    <circle cx="26" cy="70" r="7" fill="var(--ef-bg-surface)" stroke="var(--ef-border-strong)" strokeWidth="1.6" />
    <circle cx="66" cy="70" r="7.5" fill="var(--ef-highlight-soft)" stroke="var(--ef-highlight)" strokeWidth="1.8" />
    <circle cx="96" cy="70" r="7" fill="var(--ef-bg-surface)" stroke="var(--ef-border-strong)" strokeWidth="1.6" />
    <circle cx="134" cy="70" r="7" fill="var(--ef-bg-surface)" stroke="var(--ef-border-strong)" strokeWidth="1.6" />
  </svg>
);

const RedesignHome = () => {
  const navigate = useNavigate();
  const { books, getBooksBySection, loading } = useBooks();
  const { solvedPyqs } = useQuestions() || {};
  const [heroQuery, setHeroQuery] = useState('');
  const [spotlightTab, setSpotlightTab] = useState('ALL');
  const heroInputRef = useRef(null);

  const booksPrefetch = useMemo(() => createRoutePrefetchHandlers(REDESIGN_ROUTES.books), []);

  useSEO({
    title: 'Editorial Redesign Preview',
    description: 'Testing Lab preview of the modernized ExamFobiya editorial homepage and design system.',
    path: '/testing/redesign',
    noindex: true,
    nofollow: true,
  });

  const handleSearchTrigger = useCallback(() => {
    if (heroInputRef.current) {
      heroInputRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
      heroInputRef.current.focus();
    } else {
      navigate(REDESIGN_ROUTES.search);
    }
  }, [navigate]);

  const handleHeroSearchSubmit = (event) => {
    event.preventDefault();
    const trimmed = heroQuery.trim();
    navigate(trimmed ? `${REDESIGN_ROUTES.search}?q=${encodeURIComponent(trimmed)}` : REDESIGN_ROUTES.search);
  };

  const newArrivals = useMemo(() => getBooksBySection('New Arrivals').slice(0, 8), [getBooksBySection]);
  const bestSellers = useMemo(() => getBooksBySection('Best Seller').slice(0, 8), [getBooksBySection]);

  const bcaBooks = useMemo(
    () => getBooksBySection('BCA Books').filter((b) => b.category === 'BCA'),
    [getBooksBySection]
  );
  const dcaBooks = useMemo(
    () => getBooksBySection('DCA Books').filter((b) => b.category === 'DCA'),
    [getBooksBySection]
  );
  const pgdcaBooks = useMemo(
    () => getBooksBySection('PGDCA Books').filter((b) => b.category === 'PGDCA'),
    [getBooksBySection]
  );

  const spotlightBooks = useMemo(() => {
    if (spotlightTab === 'BCA') return bcaBooks.slice(0, 8);
    if (spotlightTab === 'DCA') return dcaBooks.slice(0, 8);
    if (spotlightTab === 'PGDCA') return pgdcaBooks.slice(0, 8);

    const unique = new Map();
    [...bcaBooks, ...dcaBooks, ...pgdcaBooks].forEach((b) => {
      if (!unique.has(b.id)) unique.set(b.id, b);
    });
    return Array.from(unique.values()).slice(0, 8);
  }, [spotlightTab, bcaBooks, dcaBooks, pgdcaBooks]);

  const countByCourse = useMemo(() => {
    const counts = { BCA: 0, DCA: 0, PGDCA: 0 };
    books.forEach((b) => {
      if (counts[b.category] !== undefined) counts[b.category] += 1;
    });
    return counts;
  }, [books]);

  const totalSolutionsCount = useMemo(
    () =>
      books.reduce((acc, b) => {
        if (Array.isArray(b.programmingSolutions) && b.programmingSolutions.length > 0) {
          return acc + b.programmingSolutions.length;
        }
        return acc + (b.hasProgrammingSolution ? 1 : 0);
      }, 0),
    [books]
  );

  return (
    <RedesignShell onSearchTrigger={handleSearchTrigger}>
      {/* Hero Section */}
      <section className="ef-hero">
        <RedesignHeroPattern />
        <div className="ef-container ef-hero-grid">
          <div className="ef-hero-copy">
            <span className="ef-pill ef-pill-accent ef-hero-eyebrow">BCA · DCA · PGDCA</span>
            <h1 className="ef-hero-title">
              Study smarter, ace every semester.
            </h1>
            <p className="ef-hero-subtitle">
              Curated semester textbooks, detailed syllabus indexes, solved previous year question papers, and verified code solutions built for university exams.
            </p>

            <form className="ef-hero-search" onSubmit={handleHeroSearchSubmit} role="search">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <circle cx="11" cy="11" r="8" />
                <line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
              <input
                ref={heroInputRef}
                id="ef-hero-search-input"
                name="heroSearch"
                type="search"
                value={heroQuery}
                onChange={(event) => setHeroQuery(event.target.value)}
                placeholder="Search books, subjects, or PYQs..."
                aria-label="Search books, subjects, or PYQs"
              />
              <button type="submit" className="ef-hero-search-btn" aria-label="Submit search">
                Search
              </button>
            </form>

            <div className="ef-hero-ctas">
              <Link to={REDESIGN_ROUTES.books} className="ef-btn ef-btn-outline" {...booksPrefetch}>
                Explore Books
              </Link>
              <Link to={REDESIGN_ROUTES.solvedPyqs} className="ef-btn ef-btn-outline">
                Solved PYQs
              </Link>
              <Link to={REDESIGN_ROUTES.programmingSolutions} className="ef-btn ef-btn-outline">
                Code Solutions
              </Link>
            </div>
          </div>

          <div className="ef-hero-visual" aria-hidden="true">
            <div className="ef-hero-bundle">
              <div className="ef-hero-mock-book ef-mock-back-left">
                <span className="ef-mock-label">Computer Networks</span>
                <div className="ef-mock-diagram">
                  <NetworkIllustration />
                </div>
                <span className="ef-mock-meta">Semester 5 · BCA</span>
              </div>

              <div className="ef-hero-mock-book ef-mock-back-right">
                <span className="ef-mock-label">Database Management</span>
                <div className="ef-mock-diagram">
                  <DatabaseIllustration />
                </div>
                <span className="ef-mock-meta">RDBMS · PGDCA</span>
              </div>

              <div className="ef-hero-mock-book ef-mock-front">
                <span className="ef-mock-label">Data Structures in C</span>
                <div className="ef-mock-diagram">
                  <TreeIllustration />
                </div>
                <span className="ef-mock-meta">Semester 3 · BCA</span>
              </div>

              <div className="ef-hero-code-card">
                <div className="ef-code-card-head">
                  <span className="ef-pill ef-pill-highlight">Solved PYQ</span>
                  <span className="ef-code-card-lang">C · BST</span>
                </div>
                <pre className="ef-code-card-pre">
                  <code>{`Node* insert(Node* r, int k) {\n  if (!r) return node(k);\n  if (k < r->key)\n    r->left = insert(r->left, k);\n  return r;\n}`}</code>
                </pre>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Compact Value / Live Stats Strip */}
      <section className="ef-stats-strip" aria-label="Library overview">
        <div className="ef-container ef-stats-grid">
          <Link to={REDESIGN_ROUTES.books} className="ef-stat-cell">
            <strong>{books.length > 0 ? books.length : '—'}</strong>
            <span>Curated Textbooks</span>
          </Link>
          <Link to={REDESIGN_ROUTES.programmingSolutions} className="ef-stat-cell">
            <strong>{totalSolutionsCount > 0 ? totalSolutionsCount : '—'}</strong>
            <span>Code Solutions</span>
          </Link>
          <Link to={REDESIGN_ROUTES.solvedPyqs} className="ef-stat-cell">
            <strong>{Array.isArray(solvedPyqs) && solvedPyqs.length > 0 ? solvedPyqs.length : 'Live'}</strong>
            <span>Solved PYQ Answers</span>
          </Link>
          <Link to={REDESIGN_ROUTES.questions} className="ef-stat-cell">
            <strong>3 Courses</strong>
            <span>BCA, DCA &amp; PGDCA</span>
          </Link>
        </div>
      </section>

      {/* Shelves on clean canvas (no box-in-a-box nesting) */}
      <BookShelfRow
        id="new-arrivals"
        index="01"
        kicker="Fresh for this semester"
        title="New Arrivals"
        books={newArrivals}
        loading={loading}
        viewAllTo={REDESIGN_ROUTES.books}
        viewAllLabel="View all"
      />

      <BookShelfRow
        id="best-sellers"
        index="02"
        kicker="Most referenced"
        title="Best Sellers"
        books={bestSellers}
        loading={loading}
        viewAllTo={REDESIGN_ROUTES.books}
        viewAllLabel="Full library"
      />

      {/* Explore by Program Bento Grid */}
      <section className="ef-section" aria-labelledby="programs-heading">
        <div className="ef-container">
          <div className="ef-section-head">
            <div>
              <span className="ef-section-kicker">
                <span className="ef-section-index">03</span>
                <span>Browse by course</span>
              </span>
              <h2 id="programs-heading" className="ef-section-title">Explore by Program</h2>
            </div>
            <Link to={REDESIGN_ROUTES.books} className="ef-text-link" {...booksPrefetch}>
              <span>Open full library</span>
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <line x1="5" y1="12" x2="19" y2="12" />
                <polyline points="12 5 19 12 12 19" />
              </svg>
            </Link>
          </div>

          <div className="ef-programs-grid">
            {PROGRAMS.map((program) => (
              <Link
                key={program.id}
                to={REDESIGN_ROUTES.books}
                state={{ category: program.id }}
                className="ef-program-card"
                {...booksPrefetch}
              >
                <div className="ef-program-top">
                  <span className="ef-program-icon">{program.icon}</span>
                  <span className="ef-pill ef-pill-neutral">
                    {countByCourse[program.id] > 0
                      ? `${countByCourse[program.id]} Books`
                      : 'Browse'}
                  </span>
                </div>
                <h3>{program.name}</h3>
                <span className="ef-program-sub">{program.fullName}</span>
                <p>{program.description}</p>
                <span className="ef-program-cta">
                  Browse {program.name}
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <line x1="5" y1="12" x2="19" y2="12" />
                    <polyline points="12 5 19 12 12 19" />
                  </svg>
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Unified Spotlight Section with clean segmented pill bar */}
      <section className="ef-section ef-section-last" aria-labelledby="spotlight-heading">
        <div className="ef-container">
          <div className="ef-section-head ef-spotlight-head">
            <div>
              <span className="ef-section-kicker">
                <span className="ef-section-index">04</span>
                <span>Course spotlight</span>
              </span>
              <h2 id="spotlight-heading" className="ef-section-title">Spotlight Releases</h2>
            </div>

            <div className="ef-segmented-bar" role="tablist" aria-label="Filter spotlight by course">
              {SPOTLIGHT_TABS.map((tab) => {
                const active = spotlightTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    className={`ef-segmented-btn${active ? ' is-active' : ''}`}
                    onClick={() => setSpotlightTab(tab.id)}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>

          {loading ? (
            <div className="ef-skeleton-grid" aria-busy="true">
              {[0, 1, 2, 3, 4].map((slot) => (
                <div className="ef-skeleton-card" key={slot}>
                  <div className="ef-skeleton-cover" />
                  <div className="ef-skeleton-lines">
                    <div className="ef-skeleton-line ef-skeleton-short" />
                    <div className="ef-skeleton-line" />
                    <div className="ef-skeleton-line ef-skeleton-btn" />
                  </div>
                </div>
              ))}
            </div>
          ) : spotlightBooks.length === 0 ? (
            <div className="ef-empty-banner">
              <p>No spotlight books tagged for {spotlightTab} yet.</p>
              <Link to={REDESIGN_ROUTES.books} className="ef-btn ef-btn-outline ef-btn-sm">
                View all books
              </Link>
            </div>
          ) : (
            <div className="ef-shelf-track is-grid">
              {spotlightBooks.slice(0, 5).map((book) => (
                <div className="ef-shelf-item" key={`${spotlightTab}-${book.id}`}>
                  <RedesignBookCard book={book} />
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </RedesignShell>
  );
};

export default RedesignHome;
