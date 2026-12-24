import React, { useMemo, useState, useEffect, useCallback, useRef } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useQuestions } from '../../context/QuestionContext';
import { getDownloadUrl } from '../../components/PdfViewerModal';
import ConfirmationModal from '../../components/ConfirmationModal';
import { isAdminUser } from '../../services/AnalyticsService';
import useSEO from '../../utils/useSEO';
import RedesignShell from './RedesignShell';
import RedesignInlinePdfViewer from './RedesignInlinePdfViewer';
import RedesignPreviewNoticeModal from './RedesignPreviewNoticeModal';
import useRedesignBookmarks from './useRedesignBookmarks';
import { RedesignShareButton, RedesignSharedBanner, getQuestionPdfShareUrl } from './redesignShare';
import { REDESIGN_ROUTES } from './redesignRoutes';
import './RedesignWorkspace.css';

const COURSE_TABS = ['ALL', 'BCA', 'DCA', 'PGDCA'];
const INITIAL_COUNT = 15;
const BATCH_SIZE = 15;

const getPdfKey = (pdf) => pdf?.docPath || pdf?.id || pdf?.url || '';

const RedesignQuestions = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, viewMode } = useAuth();
  const isRealAdmin = isAdminUser(user);
  const isAdmin = isRealAdmin && viewMode === 'admin';
  const { questionPdfs, loading } = useQuestions({ subscribePdfs: true });
  const { isBookmarked, toggleBookmark } = useRedesignBookmarks();

  const [courseFilter, setCourseFilter] = useState('BCA');
  const [yearFilter, setYearFilter] = useState('ALL');
  const [subjectFilter, setSubjectFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [visibleCount, setVisibleCount] = useState(INITIAL_COUNT);
  const [selectedPdfKey, setSelectedPdfKey] = useState('');
  const [previewDismissed, setPreviewDismissed] = useState(false);
  const [tamperDismissed, setTamperDismissed] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [previewNoticeOpen, setPreviewNoticeOpen] = useState(false);

  const listPaneRef = useRef(null);
  const sentinelRef = useRef(null);

  const sharedPdfKey = useMemo(
    () => new URLSearchParams(location.search).get('pdf') || '',
    [location.search]
  );
  const isSharedView = Boolean(sharedPdfKey);

  const handleViewAllQuestions = useCallback(() => {
    setPreviewDismissed(false);
    setTamperDismissed(false);
    setSelectedPdfKey('');
    navigate(REDESIGN_ROUTES.questions, { replace: true });
  }, [navigate]);

  useSEO({
    title: 'Question Papers — ExamFobiya 3.0 Preview',
    description: 'Testing Lab preview of the redesigned Question Papers page with inline protected PDF preview.',
    path: REDESIGN_ROUTES.questions,
    noindex: true,
    nofollow: true,
  });

  useEffect(() => {
    const incomingCourse = location.state?.categoryFilter;
    const incomingSearch = location.state?.subjectFilter || location.state?.initialSearch;
    const incomingKey = location.state?.selectedPdfKey;
    if (incomingCourse || incomingSearch || incomingKey) {
      if (incomingCourse) setCourseFilter(incomingCourse);
      else if (incomingSearch || incomingKey) setCourseFilter('ALL');
      if (incomingSearch) setSearchQuery(incomingSearch);
      if (incomingKey) {
        setSelectedPdfKey(incomingKey);
        setPreviewDismissed(false);
        setTamperDismissed(false);
      }
      window.history.replaceState({}, document.title);
    }
  }, [location.state]);

  useEffect(() => {
    if (!isSharedView) return;
    setPreviewDismissed(false);
    setTamperDismissed(false);
    setSelectedPdfKey(sharedPdfKey);
  }, [isSharedView, sharedPdfKey]);

  const yearOptions = useMemo(
    () =>
      [...new Set(questionPdfs.map((pdf) => String(pdf.year || '').trim()).filter(Boolean))].sort(
        (a, b) => b.localeCompare(a)
      ),
    [questionPdfs]
  );

  const subjectOptions = useMemo(
    () =>
      [...new Set(
        questionPdfs
          .filter((pdf) => courseFilter === 'ALL' || pdf.course === courseFilter)
          .map((pdf) => pdf.subject)
          .filter(Boolean)
      )].sort((a, b) => a.localeCompare(b)),
    [questionPdfs, courseFilter]
  );

  const filteredPdfs = useMemo(() => {
    if (isSharedView) {
      return questionPdfs.filter((pdf) => getPdfKey(pdf) === sharedPdfKey);
    }

    const q = searchQuery.trim().toLowerCase();
    return questionPdfs
      .filter((pdf) => {
        if (courseFilter !== 'ALL' && pdf.course !== courseFilter) return false;
        if (yearFilter !== 'ALL' && String(pdf.year) !== yearFilter) return false;
        if (subjectFilter !== 'ALL' && pdf.subject !== subjectFilter) return false;
        if (!q) return true;
        return [pdf.subject, pdf.course, pdf.label, pdf.month, pdf.year]
          .filter(Boolean)
          .join(' ')
          .toLowerCase()
          .includes(q);
      })
      .sort((a, b) => String(b.year || '').localeCompare(String(a.year || '')));
  }, [questionPdfs, isSharedView, sharedPdfKey, courseFilter, yearFilter, subjectFilter, searchQuery]);

  const visiblePdfs = filteredPdfs.slice(0, visibleCount);
  const hasMorePdfs = visibleCount < filteredPdfs.length;

  useEffect(() => {
    setVisibleCount(INITIAL_COUNT);
    if (listPaneRef.current) {
      listPaneRef.current.scrollTop = 0;
    }
  }, [courseFilter, yearFilter, subjectFilter, searchQuery]);

  useEffect(() => {
    if (!hasMorePdfs) return undefined;
    const sentinel = sentinelRef.current;
    const root = listPaneRef.current;
    if (!sentinel) return undefined;

    if (typeof IntersectionObserver === 'undefined') {
      setVisibleCount(filteredPdfs.length);
      return undefined;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisibleCount((current) => Math.min(current + BATCH_SIZE, filteredPdfs.length));
        }
      },
      { root, rootMargin: '120px' }
    );

    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [hasMorePdfs, filteredPdfs.length, visibleCount]);

  const activePdf = useMemo(() => {
    if (previewDismissed || filteredPdfs.length === 0) return null;
    return filteredPdfs.find((pdf) => getPdfKey(pdf) === selectedPdfKey) || filteredPdfs[0];
  }, [filteredPdfs, selectedPdfKey, previewDismissed]);

  useEffect(() => {
    if (!selectedPdfKey) return;
    const idx = filteredPdfs.findIndex((pdf) => getPdfKey(pdf) === selectedPdfKey);
    if (idx !== -1 && idx >= visibleCount) {
      setVisibleCount(Math.min(idx + BATCH_SIZE, filteredPdfs.length));
    }
  }, [selectedPdfKey, filteredPdfs, visibleCount]);

  const handleClosePreview = useCallback(() => {
    setSelectedPdfKey('');
    setPreviewDismissed(true);
    setTamperDismissed(false);
  }, []);

  const handleTamperClose = useCallback(() => {
    setSelectedPdfKey('');
    setPreviewDismissed(true);
    setTamperDismissed(true);
  }, []);

  const handleDeleteConfirm = () => {
    setDeleteTarget(null);
    setPreviewNoticeOpen(true);
  };

  const hasActiveFilters =
    courseFilter !== 'ALL' ||
    yearFilter !== 'ALL' ||
    subjectFilter !== 'ALL' ||
    Boolean(searchQuery.trim());

  const resetFilters = () => {
    setCourseFilter('ALL');
    setYearFilter('ALL');
    setSubjectFilter('ALL');
    setSearchQuery('');
  };

  const activePdfKey = activePdf ? getPdfKey(activePdf) : '';
  const isActiveSaved = Boolean(activePdfKey && isBookmarked('questions', activePdfKey));

  const previewActions = activePdf ? (
    <>
      <RedesignShareButton
        url={getQuestionPdfShareUrl(activePdfKey)}
        shareKey={`pdf-head:${activePdfKey}`}
        label="Share"
        ariaLabel={`Share link to ${activePdf.subject || 'question paper'}`}
        className="ef-btn ef-btn-outline ef-btn-sm ef-share-btn"
      />
      <button
        type="button"
        className={`ef-btn ${isActiveSaved ? 'ef-btn-primary' : 'ef-btn-outline'} ef-btn-sm`}
        onClick={() => toggleBookmark('questions', activePdfKey)}
        aria-pressed={isActiveSaved}
      >
        {isActiveSaved ? 'Saved' : 'Bookmark'}
      </button>
      <a
        href={user ? getDownloadUrl(activePdf.url) : '#'}
        target={user ? '_blank' : undefined}
        rel={user ? 'noopener noreferrer' : undefined}
        className="ef-btn ef-btn-primary ef-btn-sm"
        onClick={(event) => {
          if (!user) {
            event.preventDefault();
            navigate(REDESIGN_ROUTES.login);
          }
        }}
      >
        Download
      </a>
      {isAdmin && (
        <>
          <Link
            to={REDESIGN_ROUTES.editQuestionPdf}
            state={{ pdf: activePdf }}
            className="ef-btn ef-btn-outline ef-btn-sm"
          >
            Edit
          </Link>
          <button
            type="button"
            className="ef-btn ef-btn-danger-outline ef-btn-sm"
            onClick={() => setDeleteTarget(activePdf)}
          >
            Delete
          </button>
        </>
      )}
    </>
  ) : null;

  return (
    <RedesignShell>
      <div className="ef-ws-page">
        <div className="ef-container-wide">
          {isSharedView && (
            <RedesignSharedBanner
              label="Showing shared question paper"
              actionLabel="View All Question Papers"
              onViewAll={handleViewAllQuestions}
            />
          )}

          <header className="ef-ws-header">
            <div>
              <span className="ef-ws-kicker">{isSharedView ? 'Shared Paper' : 'Question Bank'}</span>
              <h1 className="ef-ws-title">
                {isSharedView && filteredPdfs[0]
                  ? filteredPdfs[0].subject || 'Question Paper'
                  : 'Previous Year Question Papers'}
              </h1>
              {!isSharedView && (
                <p className="ef-ws-subtitle">
                  {loading
                    ? 'Loading question papers...'
                    : `${filteredPdfs.length} ${filteredPdfs.length === 1 ? 'paper' : 'papers'} — click any paper on the left to preview inline`}
                </p>
              )}
            </div>

            {isAdmin && !isSharedView && (
              <Link to={REDESIGN_ROUTES.uploadQuestions} className="ef-btn ef-btn-primary">
                Upload Question PDF
              </Link>
            )}
          </header>

          {!isSharedView && (
          <div className="ef-pdf-filter-bar">
            <div className="ef-ws-chip-row" role="tablist" aria-label="Filter by course">
              {COURSE_TABS.map((course) => (
                <button
                  key={course}
                  type="button"
                  role="tab"
                  aria-selected={courseFilter === course}
                  className={`ef-ws-chip${courseFilter === course ? ' is-active' : ''}`}
                  onClick={() => {
                    setCourseFilter(course);
                    setSubjectFilter('ALL');
                  }}
                >
                  {course === 'ALL' ? 'All' : course}
                </button>
              ))}
            </div>

            <div className="ef-ws-search-box ef-pdf-search-input">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <circle cx="11" cy="11" r="8" />
                <line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
              <input
                id="ef-questions-search"
                name="questionsSearch"
                type="search"
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                placeholder="Search subject, label, month, or year..."
                aria-label="Search question papers"
              />
              {searchQuery && (
                <button type="button" className="ef-ws-clear-x" onClick={() => setSearchQuery('')} aria-label="Clear search">
                  &times;
                </button>
              )}
            </div>

            <label htmlFor="ef-q-subject">
              <span className="sr-only">Subject</span>
              <select
                id="ef-q-subject"
                className="ef-ws-select ef-pdf-filter-select"
                value={subjectFilter}
                onChange={(event) => setSubjectFilter(event.target.value)}
              >
                <option value="ALL">All Subjects</option>
                {subjectOptions.map((subj) => (
                  <option key={subj} value={subj}>{subj}</option>
                ))}
              </select>
            </label>

            <label htmlFor="ef-q-year">
              <span className="sr-only">Year</span>
              <select
                id="ef-q-year"
                className="ef-ws-select ef-pdf-year-select"
                value={yearFilter}
                onChange={(event) => setYearFilter(event.target.value)}
              >
                <option value="ALL">All Years</option>
                {yearOptions.map((yr) => (
                  <option key={yr} value={yr}>{yr}</option>
                ))}
              </select>
            </label>

            {hasActiveFilters && (
              <button type="button" className="ef-btn ef-btn-ghost ef-btn-sm" onClick={resetFilters}>
                Reset
              </button>
            )}
          </div>
          )}

          {loading ? (
            <div className="ef-notice-card">Loading question papers...</div>
          ) : filteredPdfs.length === 0 ? (
            <div className="ef-notice-card">
              <p>
                {isSharedView
                  ? 'This shared question paper could not be found.'
                  : 'No question papers matched your current filters.'}
              </p>
              <button
                type="button"
                className="ef-btn ef-btn-outline ef-btn-sm"
                onClick={isSharedView ? handleViewAllQuestions : resetFilters}
              >
                {isSharedView ? 'View All Question Papers' : 'Reset filters'}
              </button>
            </div>
          ) : isSharedView ? (
            <div className="ef-shared-pdf-viewer">
              <RedesignInlinePdfViewer
                pdf={activePdf}
                isAdmin={isAdmin}
                headerActions={previewActions}
                onClose={handleViewAllQuestions}
                onTamper={handleTamperClose}
                emptyTitle={tamperDismissed ? 'Preview closed' : 'Question paper unavailable'}
                emptyMessage={
                  tamperDismissed
                    ? 'You were returned from the preview because page protection was modified.'
                    : 'This shared question paper could not be loaded.'
                }
              />
            </div>
          ) : (
            <div className="ef-pdf-split">
              {/* Left scrollable paper list */}
              <div
                ref={listPaneRef}
                className="ef-pdf-list-pane"
                role="listbox"
                aria-label="Question papers list"
              >
                {visiblePdfs.map((pdf) => {
                  const key = getPdfKey(pdf);
                  const isActive = getPdfKey(activePdf) === key;
                  const sessionLabel = [pdf.month, pdf.year].filter(Boolean).join(' ') || 'Session N/A';

                  return (
                    <div
                      key={key}
                      className={`ef-code-list-item ef-code-list-row${isActive ? ' is-active' : ''}`}
                    >
                      <button
                        type="button"
                        role="option"
                        aria-selected={isActive}
                        className="ef-code-list-select"
                        onClick={() => {
                          setPreviewDismissed(false);
                          setTamperDismissed(false);
                          setSelectedPdfKey(key);
                        }}
                      >
                        <div className="ef-code-list-meta">
                          <span className="ef-pill ef-pill-accent">{pdf.course || 'General'}</span>
                          <span className="ef-pill ef-pill-neutral">{sessionLabel}</span>
                        </div>
                        <div className="ef-code-list-title">{pdf.subject || 'Untitled Paper'}</div>
                        {pdf.label && <div className="ef-code-list-book">{pdf.label}</div>}
                      </button>
                      <RedesignShareButton
                        url={getQuestionPdfShareUrl(key)}
                        shareKey={`pdf-row:${key}`}
                        ariaLabel={`Share link to ${pdf.subject || 'question paper'}`}
                        iconOnly
                        className="ef-list-share-btn"
                      />
                    </div>
                  );
                })}

                {hasMorePdfs && (
                  <div
                    ref={sentinelRef}
                    aria-hidden="true"
                    style={{ height: '1px', flexShrink: 0 }}
                  />
                )}
              </div>

              {/* Right sticky inline protected PDF preview (no popup modal) */}
              <div className="ef-pdf-preview-pane">
                <RedesignInlinePdfViewer
                  pdf={activePdf}
                  isAdmin={isAdmin}
                  headerActions={previewActions}
                  onClose={handleClosePreview}
                  onTamper={handleTamperClose}
                  emptyTitle={tamperDismissed ? 'Preview closed' : 'Select a question paper'}
                  emptyMessage={
                    tamperDismissed
                      ? 'You were returned from the preview because page protection was modified. Select a paper from the list to open it again.'
                      : 'Choose any paper from the list on the left to preview it right here.'
                  }
                />
              </div>
            </div>
          )}
        </div>
      </div>

      {deleteTarget && (
        <ConfirmationModal
          isOpen={Boolean(deleteTarget)}
          title="Delete Question Paper"
          message={`Are you sure you want to delete "${deleteTarget.subject}"?`}
          confirmLabel="Delete"
          onConfirm={handleDeleteConfirm}
          onClose={() => setDeleteTarget(null)}
        />
      )}

      <RedesignPreviewNoticeModal
        isOpen={previewNoticeOpen}
        onClose={() => setPreviewNoticeOpen(false)}
        targetPath="/questions"
      />
    </RedesignShell>
  );
};

export default RedesignQuestions;
