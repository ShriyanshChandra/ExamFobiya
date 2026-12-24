import React, { useMemo, useState, useCallback, Suspense } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useBooks } from '../../context/BookContext';
import { useAuth } from '../../context/AuthContext';
import useSEO from '../../utils/useSEO';
import RedesignShell from './RedesignShell';
import RedesignBookCard from './RedesignBookCard';
import RedesignPreviewNoticeModal from './RedesignPreviewNoticeModal';
import { RedesignSharedBanner } from './redesignShare';
import { REDESIGN_ROUTES } from './redesignRoutes';
import './RedesignWorkspace.css';

const RemoveBookModal = React.lazy(() => import('../../components/RemoveBookModal'));

const CATEGORIES = ['All', 'BCA', 'DCA', 'PGDCA'];
const BCA_SEMESTERS = [
  'All',
  'BCA 1st Semester',
  'BCA 2nd Semester',
  'BCA 3rd Semester',
  'BCA 4th Semester',
  'BCA 5th Semester',
  'BCA 6th Semester',
  'BCA 7th Semester',
  'BCA 8th Semester',
];

const RedesignBooks = () => {
  const { books, loading } = useBooks();
  const { user, viewMode } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const isAdmin = user?.role === 'admin' && viewMode === 'admin';

  const [selectedCategory, setSelectedCategory] = useState(location.state?.category || 'All');
  const [selectedSemester, setSelectedSemester] = useState(location.state?.semester || 'All');
  const [searchTerm, setSearchTerm] = useState(location.state?.search || '');
  const [sortBy, setSortBy] = useState('title-asc');
  const [hasSolutionsOnly, setHasSolutionsOnly] = useState(false);
  const [bookToRemove, setBookToRemove] = useState(null);
  const [previewNoticeOpen, setPreviewNoticeOpen] = useState(false);

  const sharedBookId = useMemo(
    () => new URLSearchParams(location.search).get('book') || '',
    [location.search]
  );
  const isSharedView = Boolean(sharedBookId);

  const handleViewAllBooks = useCallback(() => {
    navigate(REDESIGN_ROUTES.books, { replace: true });
  }, [navigate]);

  useSEO({
    title: 'Books Catalog — ExamFobiya 3.0 Preview',
    description: 'Testing Lab preview of the redesigned ExamFobiya Books catalog.',
    path: REDESIGN_ROUTES.books,
    noindex: true,
    nofollow: true,
  });

  const filteredBooks = useMemo(() => {
    if (isSharedView) {
      return books.filter((book) => String(book.id) === String(sharedBookId));
    }

    const q = searchTerm.trim().toLowerCase();
    const list = books.filter((book) => {
      const matchesCat = selectedCategory === 'All' || book.category === selectedCategory;
      const matchesSem =
        selectedCategory !== 'BCA' ||
        selectedSemester === 'All' ||
        book.semester === selectedSemester;
      const matchesQuery =
        !q ||
        book.title?.toLowerCase().includes(q) ||
        book.category?.toLowerCase().includes(q);
      const hasSol = Boolean(
        book.hasProgrammingSolution ||
          (Array.isArray(book.programmingSolutions) && book.programmingSolutions.length > 0) ||
          (book.programmingSolution && Object.keys(book.programmingSolution).length > 0)
      );
      return matchesCat && matchesSem && matchesQuery && (!hasSolutionsOnly || hasSol);
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'title-desc') return (b.title || '').localeCompare(a.title || '');
      if (sortBy === 'category') {
        return (a.category || '').localeCompare(b.category || '') || (a.title || '').localeCompare(b.title || '');
      }
      return (a.title || '').localeCompare(b.title || '');
    });
  }, [books, isSharedView, sharedBookId, selectedCategory, selectedSemester, searchTerm, sortBy, hasSolutionsOnly]);

  const handleConfirmRemove = useCallback(() => {
    setBookToRemove(null);
    setPreviewNoticeOpen(true);
  }, []);

  const activeFilters =
    (selectedCategory !== 'All' ? 1 : 0) +
    (selectedSemester !== 'All' ? 1 : 0) +
    (hasSolutionsOnly ? 1 : 0);

  const resetFilters = () => {
    setSelectedCategory('All');
    setSelectedSemester('All');
    setHasSolutionsOnly(false);
    setSearchTerm('');
    setSortBy('title-asc');
  };

  return (
    <RedesignShell>
      <div className="ef-ws-page">
        <div className={`ef-container-wide${isSharedView ? '' : ' ef-ws-layout'}`}>
          {!isSharedView && (
          <aside className="ef-ws-sidebar" aria-label="Book filters">
            <div className="ef-ws-sidebar-card">
              <div className="ef-ws-sidebar-head">
                <h2>Filters</h2>
                {activeFilters > 0 && <span className="ef-pill ef-pill-accent">{activeFilters}</span>}
              </div>

              <div className="ef-ws-filter-stack">
                <div className="ef-ws-filter-group">
                  <span className="ef-ws-filter-label">Course</span>
                  <div className="ef-ws-chip-row">
                    {CATEGORIES.map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        className={`ef-ws-chip${selectedCategory === cat ? ' is-active' : ''}`}
                        onClick={() => {
                          setSelectedCategory(cat);
                          setSelectedSemester('All');
                        }}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>
                </div>

                {selectedCategory === 'BCA' && (
                  <div className="ef-ws-filter-group">
                    <label className="ef-ws-filter-label" htmlFor="ef-books-sem-select">Semester</label>
                    <select
                      id="ef-books-sem-select"
                      className="ef-ws-select"
                      value={selectedSemester}
                      onChange={(event) => setSelectedSemester(event.target.value)}
                    >
                      {BCA_SEMESTERS.map((sem) => (
                        <option key={sem} value={sem}>
                          {sem === 'All' ? 'All Semesters' : sem}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div className="ef-ws-filter-group">
                  <span className="ef-ws-filter-label">Availability</span>
                  <label className="ef-ws-check-row" htmlFor="ef-books-sol-only">
                    <input
                      id="ef-books-sol-only"
                      type="checkbox"
                      checked={hasSolutionsOnly}
                      onChange={(event) => setHasSolutionsOnly(event.target.checked)}
                    />
                    <span>Has programming solutions</span>
                  </label>
                </div>

                {(activeFilters > 0 || searchTerm.trim()) && (
                  <button type="button" className="ef-ws-reset-btn" onClick={resetFilters}>
                    Reset filters
                  </button>
                )}
              </div>
            </div>
          </aside>
          )}

          <section className="ef-ws-main">
            {isSharedView && (
              <RedesignSharedBanner
                label="Showing shared book"
                actionLabel="View All Books"
                onViewAll={handleViewAllBooks}
              />
            )}

            <header className="ef-ws-header">
              <div>
                <span className="ef-ws-kicker">{isSharedView ? 'Shared Book' : 'Library'}</span>
                <h1 className="ef-ws-title">
                  {isSharedView && filteredBooks[0]
                    ? filteredBooks[0].title
                    : 'BCA, DCA & PGDCA Textbooks'}
                </h1>
                {!isSharedView && (
                  <p className="ef-ws-subtitle">
                    {loading
                      ? 'Loading catalog...'
                      : `${filteredBooks.length} ${filteredBooks.length === 1 ? 'book' : 'books'} matching your selection`}
                  </p>
                )}
              </div>

              {isAdmin && !isSharedView && (
                <Link to={REDESIGN_ROUTES.addBook} className="ef-btn ef-btn-primary">
                  Add New Book
                </Link>
              )}
            </header>

            {!isSharedView && (
            <div className="ef-ws-toolbar">
              <div className="ef-ws-search-box">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <circle cx="11" cy="11" r="8" />
                  <line x1="21" y1="21" x2="16.65" y2="16.65" />
                </svg>
                <input
                  id="ef-books-search"
                  name="booksSearch"
                  type="search"
                  value={searchTerm}
                  onChange={(event) => setSearchTerm(event.target.value)}
                  placeholder="Search by title or category..."
                  aria-label="Search books"
                />
                {searchTerm && (
                  <button
                    type="button"
                    className="ef-ws-clear-x"
                    onClick={() => setSearchTerm('')}
                    aria-label="Clear search"
                  >
                    &times;
                  </button>
                )}
              </div>

              <label htmlFor="ef-books-sort">
                <span className="sr-only">Sort books</span>
                <select
                  id="ef-books-sort"
                  name="booksSort"
                  className="ef-ws-select ef-ws-sort-select"
                  value={sortBy}
                  onChange={(event) => setSortBy(event.target.value)}
                >
                  <option value="title-asc">Title A–Z</option>
                  <option value="title-desc">Title Z–A</option>
                  <option value="category">Course Category</option>
                </select>
              </label>
            </div>
            )}

            {loading ? (
              <div className="ef-books-grid" aria-busy="true">
                {[0, 1, 2, 3, 4, 5, 6, 7].map((idx) => (
                  <div className="ef-skeleton-card" key={idx}>
                    <div className="ef-skeleton-cover" />
                    <div className="ef-skeleton-lines">
                      <div className="ef-skeleton-line ef-skeleton-short" />
                      <div className="ef-skeleton-line" />
                      <div className="ef-skeleton-line ef-skeleton-btn" />
                    </div>
                  </div>
                ))}
              </div>
            ) : filteredBooks.length === 0 ? (
              <div className="ef-notice-card">
                <p>
                  {isSharedView
                    ? 'This shared book could not be found.'
                    : 'No books matched your current filters.'}
                </p>
                <button
                  type="button"
                  className="ef-btn ef-btn-outline ef-btn-sm"
                  onClick={isSharedView ? handleViewAllBooks : resetFilters}
                >
                  {isSharedView ? 'View All Books' : 'Reset filters'}
                </button>
              </div>
            ) : (
              <div className={isSharedView ? 'ef-shared-single-book' : 'ef-books-grid'}>
                {filteredBooks.map((book) => (
                  <div key={book.id} className="ef-book-grid-cell">
                    <RedesignBookCard book={book} />
                    {isAdmin && (
                      <div className="ef-book-admin-bar">
                        <Link
                          to={REDESIGN_ROUTES.editBook(book.id)}
                          state={{ book }}
                          className="ef-btn ef-btn-outline ef-btn-sm"
                        >
                          Edit
                        </Link>
                        <button
                          type="button"
                          className="ef-btn ef-btn-danger-outline ef-btn-sm"
                          onClick={() => setBookToRemove(book)}
                        >
                          Remove
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>

      {bookToRemove && (
        <Suspense fallback={null}>
          <RemoveBookModal
            book={bookToRemove}
            onClose={() => setBookToRemove(null)}
            onConfirm={handleConfirmRemove}
          />
        </Suspense>
      )}

      <RedesignPreviewNoticeModal
        isOpen={previewNoticeOpen}
        onClose={() => setPreviewNoticeOpen(false)}
        targetPath="/books"
      />
    </RedesignShell>
  );
};

export default RedesignBooks;
