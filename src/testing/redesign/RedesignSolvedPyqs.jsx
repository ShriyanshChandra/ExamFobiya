import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useQuestions } from '../../context/QuestionContext';
import SolvedPyqContent, { stripSolvedPyqImageTags } from '../../components/SolvedPyqContent';
import SolvedPyqProtectedContainer from '../../components/SolvedPyqProtectionLayers';
import { isAdminUser } from '../../services/AnalyticsService';
import {
  useProtectedCopyBlock,
  useScreenCaptureDeterrent,
} from '../../utils/contentProtection';
import {
  EMPTY_SUBJECT_QA_MESSAGE,
  SOLVED_PYQ_COURSES,
  SOLVED_PYQ_UNIVERSITIES,
  extractSolvedPyqYears,
  getSubjectsForCourseAndUniversity,
  isSolvedPyqCourseEnabled,
  normalizeTextKey,
  normalizeUniversityName,
  sortYearsDescending,
} from '../../utils/solvedPyqUtils';
import useSEO from '../../utils/useSEO';
import RedesignShell from './RedesignShell';
import RedesignPreviewNoticeModal from './RedesignPreviewNoticeModal';
import useRedesignBookmarks from './useRedesignBookmarks';
import { RedesignShareButton, RedesignSharedBanner, getSolvedPyqShareUrl } from './redesignShare';
import { REDESIGN_ROUTES } from './redesignRoutes';
import './RedesignSolvedPyqs.css';

const INITIAL_COUNT = 8;
const BATCH_SIZE = 10;

const getLatestYearNum = (pyq) => {
  const years = sortYearsDescending(extractSolvedPyqYears(pyq));
  const num = Number(years[0]);
  return Number.isFinite(num) ? num : -1;
};

const RedesignSolvedPyqs = () => {
  const { user, loading: authLoading, viewMode } = useAuth();
  const isRealAdmin = isAdminUser(user);
  const isAdmin = isRealAdmin && viewMode === 'admin';
  const protectionEnabled = Boolean(user) && !isAdmin;

  useProtectedCopyBlock(protectionEnabled);
  const { isObscured, obscureReason } = useScreenCaptureDeterrent({
    enabled: protectionEnabled,
    user,
  });

  const { solvedPyqs, solvedPyqsLoading } = useQuestions({ subscribePdfs: false });

  // Restrict to enabled courses (PGDCA & DCA) with an assigned university so legacy
  // university-less C/C++ records inside courses/solved_pyqs/items never crowd the top.
  const universitySolvedPyqs = useMemo(
    () =>
      (solvedPyqs || []).filter(
        (item) =>
          isSolvedPyqCourseEnabled(item?.course) &&
          Boolean(normalizeUniversityName(item?.university))
      ),
    [solvedPyqs]
  );

  const searchInputRef = useRef(null);
  const location = useLocation();
  const navigate = useNavigate();

  const [courseFilter, setCourseFilter] = useState('ALL');
  const [universityFilter, setUniversityFilter] = useState('ALL');
  const [subjectFilter, setSubjectFilter] = useState('ALL');
  const [yearFilter, setYearFilter] = useState('ALL');
  const [onlyBookmarked, setOnlyBookmarked] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [visibleCount, setVisibleCount] = useState(INITIAL_COUNT);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [mediaRevision, setMediaRevision] = useState(0);

  const sharedItemId = useMemo(
    () => new URLSearchParams(location.search).get('item') || '',
    [location.search]
  );
  const isSharedView = Boolean(sharedItemId);

  const handleViewAllPyqs = useCallback(() => {
    navigate(REDESIGN_ROUTES.solvedPyqs, { replace: true });
  }, [navigate]);
  const [previewNoticeOpen, setPreviewNoticeOpen] = useState(false);
  const { bookmarks: allBookmarks, toggleBookmark: toggleAnyBookmark } = useRedesignBookmarks();
  const bookmarks = allBookmarks.pyqs;

  useSEO({
    title: 'Solved PYQs Redesign Preview',
    description: 'Testing Lab editorial two-column redesign preview for Solved Previous Year Questions.',
    path: '/testing/redesign/solved-pyqs',
    noindex: true,
    nofollow: true,
  });

  const handleSearchTrigger = useCallback(() => {
    if (searchInputRef.current) {
      searchInputRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
      searchInputRef.current.focus();
    }
  }, []);

  const handleMediaChange = useCallback(() => {
    setMediaRevision((rev) => rev + 1);
  }, []);

  const toggleBookmark = useCallback((id) => {
    toggleAnyBookmark('pyqs', id);
  }, [toggleAnyBookmark]);

  const universityOptions = useMemo(() => {
    const list = [...SOLVED_PYQ_UNIVERSITIES];
    const seen = new Set(list.map(normalizeTextKey));
    universitySolvedPyqs.forEach((item) => {
      if (courseFilter !== 'ALL' && String(item?.course || '').trim() !== courseFilter) return;
      const uni = normalizeUniversityName(item?.university);
      if (uni && !seen.has(normalizeTextKey(uni))) {
        seen.add(normalizeTextKey(uni));
        list.push(uni);
      }
    });
    return list;
  }, [universitySolvedPyqs, courseFilter]);

  const subjectOptions = useMemo(() => {
    if (courseFilter !== 'ALL' && universityFilter !== 'ALL') {
      return getSubjectsForCourseAndUniversity(courseFilter, universityFilter, universitySolvedPyqs);
    }
    const seen = new Map();
    universitySolvedPyqs.forEach((item) => {
      if (courseFilter !== 'ALL' && String(item?.course || '').trim() !== courseFilter) return;
      if (
        universityFilter !== 'ALL' &&
        normalizeTextKey(normalizeUniversityName(item?.university)) !== normalizeTextKey(universityFilter)
      ) {
        return;
      }
      const subject = String(item?.subject || '').trim().replace(/\s+/g, ' ');
      const key = normalizeTextKey(subject);
      if (key && !seen.has(key)) seen.set(key, subject);
    });
    return Array.from(seen.values()).sort((a, b) => a.localeCompare(b));
  }, [universitySolvedPyqs, courseFilter, universityFilter]);

  const yearOptions = useMemo(() => {
    const allYears = [];
    universitySolvedPyqs.forEach((item) => {
      extractSolvedPyqYears(item).forEach((y) => allYears.push(y));
    });
    return sortYearsDescending(allYears).slice(0, 8);
  }, [universitySolvedPyqs]);

  useEffect(() => {
    setVisibleCount(INITIAL_COUNT);
  }, [courseFilter, universityFilter, subjectFilter, yearFilter, onlyBookmarked, searchQuery]);

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (courseFilter !== 'ALL') count += 1;
    if (universityFilter !== 'ALL') count += 1;
    if (subjectFilter !== 'ALL') count += 1;
    if (yearFilter !== 'ALL') count += 1;
    if (onlyBookmarked) count += 1;
    return count;
  }, [courseFilter, universityFilter, subjectFilter, yearFilter, onlyBookmarked]);

  const resetFilters = () => {
    setCourseFilter('ALL');
    setUniversityFilter('ALL');
    setSubjectFilter('ALL');
    setYearFilter('ALL');
    setOnlyBookmarked(false);
    setSearchQuery('');
  };

  const filteredPyqs = useMemo(() => {
    if (isSharedView) {
      return universitySolvedPyqs.filter((item) => String(item.id) === String(sharedItemId));
    }

    const needle = normalizeTextKey(searchQuery);

    const list = universitySolvedPyqs.filter((item) => {
      if (courseFilter !== 'ALL' && String(item?.course || '').trim() !== courseFilter) {
        return false;
      }
      if (
        universityFilter !== 'ALL' &&
        normalizeTextKey(normalizeUniversityName(item?.university)) !== normalizeTextKey(universityFilter)
      ) {
        return false;
      }
      if (
        subjectFilter !== 'ALL' &&
        normalizeTextKey(item?.subject) !== normalizeTextKey(subjectFilter)
      ) {
        return false;
      }
      if (yearFilter !== 'ALL') {
        const years = extractSolvedPyqYears(item);
        if (!years.includes(yearFilter)) return false;
      }
      if (onlyBookmarked && !bookmarks.includes(item.id)) {
        return false;
      }
      if (needle) {
        const haystack = [
          item?.subject,
          item?.course,
          normalizeUniversityName(item?.university),
          stripSolvedPyqImageTags(item?.question),
          stripSolvedPyqImageTags(item?.solution),
          extractSolvedPyqYears(item).join(' '),
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(needle)) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => getLatestYearNum(b) - getLatestYearNum(a));
  }, [universitySolvedPyqs, isSharedView, sharedItemId, courseFilter, universityFilter, subjectFilter, yearFilter, onlyBookmarked, bookmarks, searchQuery]);

  const visiblePyqs = useMemo(
    () => filteredPyqs.slice(0, visibleCount),
    [filteredPyqs, visibleCount]
  );

  const isSubjectSelected = subjectFilter !== 'ALL';

  const activeSubjectContext = useMemo(() => {
    if (!isSubjectSelected) return null;

    const courses =
      courseFilter !== 'ALL'
        ? [courseFilter]
        : [...new Set(filteredPyqs.map((item) => String(item?.course || '').trim()).filter(Boolean))];

    const universities =
      universityFilter !== 'ALL'
        ? [universityFilter]
        : [...new Set(filteredPyqs.map((item) => normalizeUniversityName(item?.university)).filter(Boolean))];

    return {
      subject: subjectFilter,
      courses,
      universities,
    };
  }, [isSubjectSelected, subjectFilter, courseFilter, universityFilter, filteredPyqs]);

  const filterPanelContent = (
    <div className="ef-pyq-filters-stack">
      <div className="ef-pyq-filter-group">
        <span className="ef-pyq-filter-label">Course</span>
        <div className="ef-pyq-chip-row">
          <button
            type="button"
            className={`ef-pyq-chip${courseFilter === 'ALL' ? ' is-active' : ''}`}
            onClick={() => {
              setCourseFilter('ALL');
              setSubjectFilter('ALL');
            }}
          >
            All
          </button>
          {SOLVED_PYQ_COURSES.map((course) => (
            <button
              key={course}
              type="button"
              className={`ef-pyq-chip${courseFilter === course ? ' is-active' : ''}`}
              onClick={() => {
                setCourseFilter(course);
                setSubjectFilter('ALL');
              }}
            >
              {course}
            </button>
          ))}
        </div>
      </div>

      <div className="ef-pyq-filter-group">
        <label className="ef-pyq-filter-label" htmlFor="ef-pyq-uni-select">University</label>
        <select
          id="ef-pyq-uni-select"
          className="ef-pyq-select"
          value={universityFilter}
          onChange={(event) => {
            setUniversityFilter(event.target.value);
            setSubjectFilter('ALL');
          }}
        >
          <option value="ALL">All Universities</option>
          {universityOptions.map((uni) => (
            <option key={uni} value={uni}>{uni}</option>
          ))}
        </select>
      </div>

      <div className="ef-pyq-filter-group">
        <label className="ef-pyq-filter-label" htmlFor="ef-pyq-subject-select">Subject</label>
        <select
          id="ef-pyq-subject-select"
          className="ef-pyq-select"
          value={subjectFilter}
          onChange={(event) => setSubjectFilter(event.target.value)}
        >
          <option value="ALL">All Subjects</option>
          {subjectOptions.map((subj) => (
            <option key={subj} value={subj}>{subj}</option>
          ))}
        </select>
      </div>

      {yearOptions.length > 0 && (
        <div className="ef-pyq-filter-group">
          <span className="ef-pyq-filter-label">Exam Year</span>
          <div className="ef-pyq-chip-row">
            <button
              type="button"
              className={`ef-pyq-chip${yearFilter === 'ALL' ? ' is-active' : ''}`}
              onClick={() => setYearFilter('ALL')}
            >
              Any
            </button>
            {yearOptions.map((year) => (
              <button
                key={year}
                type="button"
                className={`ef-pyq-chip${yearFilter === year ? ' is-active' : ''}`}
                onClick={() => setYearFilter(year)}
              >
                {year}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="ef-pyq-filter-group">
        <button
          type="button"
          className={`ef-pyq-bookmark-toggle${onlyBookmarked ? ' is-active' : ''}`}
          onClick={() => setOnlyBookmarked((v) => !v)}
        >
          <svg width="15" height="15" viewBox="0 0 24 24" fill={onlyBookmarked ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" />
          </svg>
          <span>Saved only ({bookmarks.length})</span>
        </button>
      </div>

      {(activeFilterCount > 0 || searchQuery.trim()) && (
        <button type="button" className="ef-pyq-reset-btn" onClick={resetFilters}>
          Reset filters
        </button>
      )}
    </div>
  );

  return (
    <RedesignShell onSearchTrigger={handleSearchTrigger}>
      <div className={`ef-pyq-page${protectionEnabled ? ' ef-pyq-no-print' : ''}`}>
        <div className={`ef-container-wide${isSharedView ? '' : ' ef-pyq-layout'}`}>
          {!isSharedView && (
          <aside className="ef-pyq-sidebar" aria-label="Filter solved PYQs">
            <div className="ef-pyq-sidebar-card">
              <div className="ef-pyq-sidebar-head">
                <h2>Filters</h2>
                {activeFilterCount > 0 && (
                  <span className="ef-pill ef-pill-accent">{activeFilterCount}</span>
                )}
              </div>
              {filterPanelContent}
            </div>
          </aside>
          )}

          {/* Main Reading Column */}
          <section className="ef-pyq-main">
            {isSharedView && (
              <RedesignSharedBanner
                label="Showing shared Solved PYQ"
                actionLabel="View All Solved PYQs"
                onViewAll={handleViewAllPyqs}
              />
            )}

            <header className="ef-pyq-header">
              <div>
                <span className="ef-section-kicker">{isSharedView ? 'Shared Q&A' : 'Solved Archive'}</span>
                <h1 className="ef-pyq-title">
                  {isSharedView ? 'Solved Previous Year Question' : 'Solved Previous Year Questions'}
                </h1>
                {!isSharedView && (
                  <p className="ef-pyq-subtitle">
                    {solvedPyqsLoading
                      ? 'Loading verified question & answer records...'
                      : `${filteredPyqs.length} ${filteredPyqs.length === 1 ? 'answer' : 'answers'} available across PGDCA and DCA`}
                  </p>
                )}
              </div>

              {isAdmin && !isSharedView && (
                <button
                  type="button"
                  className="ef-btn ef-btn-primary"
                  onClick={() => setPreviewNoticeOpen(true)}
                >
                  Add Solved PYQ
                </button>
              )}
            </header>

            {!isSharedView && (
            <>
            <div className="ef-pyq-toolbar">
              <div className="ef-pyq-search-box">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <circle cx="11" cy="11" r="8" />
                  <line x1="21" y1="21" x2="16.65" y2="16.65" />
                </svg>
                <input
                  ref={searchInputRef}
                  id="ef-pyq-search-input"
                  name="pyqSearch"
                  type="search"
                  value={searchQuery}
                  onChange={(event) => setSearchQuery(event.target.value)}
                  placeholder="Search questions, topics, subjects, or keywords..."
                  aria-label="Search solved PYQs"
                />
                {searchQuery && (
                  <button
                    type="button"
                    className="ef-pyq-search-clear"
                    onClick={() => setSearchQuery('')}
                    aria-label="Clear search"
                  >
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <line x1="18" y1="6" x2="6" y2="18" />
                      <line x1="6" y1="6" x2="18" y2="18" />
                    </svg>
                  </button>
                )}
              </div>

              <button
                type="button"
                className="ef-btn ef-btn-outline ef-btn-sm ef-pyq-mobile-filter-btn"
                onClick={() => setMobileFiltersOpen((v) => !v)}
                aria-expanded={mobileFiltersOpen}
              >
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <line x1="4" y1="6" x2="20" y2="6" />
                  <line x1="7" y1="12" x2="17" y2="12" />
                  <line x1="10" y1="18" x2="14" y2="18" />
                </svg>
                <span>Filters{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}</span>
              </button>
            </div>

            {/* Collapsible mobile filter drawer */}
            {mobileFiltersOpen && (
              <div className="ef-pyq-mobile-drawer">
                {filterPanelContent}
              </div>
            )}

            {/* Selected Subject Context Header (replaces per-question course/uni/subject pills) */}
            {activeSubjectContext && (
              <div className="ef-pyq-subject-banner" aria-label="Selected subject details">
                <div className="ef-pyq-subject-banner-meta">
                  {activeSubjectContext.courses.map((course) => (
                    <span key={course} className="ef-pill ef-pill-accent">{course}</span>
                  ))}
                  {activeSubjectContext.universities.map((uni) => (
                    <span key={uni} className="ef-pill ef-pill-neutral">{uni}</span>
                  ))}
                </div>
                <h2 className="ef-pyq-subject-banner-title">{activeSubjectContext.subject}</h2>
              </div>
            )}
            </>
            )}

            {/* Content Area */}
            {authLoading || solvedPyqsLoading ? (
              <div className="ef-pyq-skeleton-list" aria-busy="true">
                {[0, 1, 2].map((idx) => (
                  <div className="ef-pyq-skeleton-card" key={idx}>
                    <div className="ef-skeleton-line ef-skeleton-short" />
                    <div className="ef-skeleton-line" />
                    <div className="ef-skeleton-line ef-pyq-skeleton-box" />
                  </div>
                ))}
              </div>
            ) : !user ? (
              <div className="ef-empty-banner">
                <p>Please sign in to read Solved Previous Year Questions.</p>
                <Link to={REDESIGN_ROUTES.login} className="ef-btn ef-btn-primary ef-btn-sm">
                  Sign in
                </Link>
              </div>
            ) : filteredPyqs.length === 0 ? (
              <div className="ef-empty-banner">
                <p>
                  {isSharedView
                    ? 'This shared Solved PYQ could not be found.'
                    : onlyBookmarked
                      ? 'You have not bookmarked any solved PYQs yet.'
                      : subjectFilter !== 'ALL'
                        ? EMPTY_SUBJECT_QA_MESSAGE
                        : 'No solved PYQs matched your current filters.'}
                </p>
                {isSharedView ? (
                  <button type="button" className="ef-btn ef-btn-outline ef-btn-sm" onClick={handleViewAllPyqs}>
                    View All Solved PYQs
                  </button>
                ) : (activeFilterCount > 0 || searchQuery.trim()) && (
                  <button type="button" className="ef-btn ef-btn-outline ef-btn-sm" onClick={resetFilters}>
                    Reset filters
                  </button>
                )}
              </div>
            ) : (
              <>
                <SolvedPyqProtectedContainer
                  isAdmin={isAdmin}
                  isObscured={isObscured}
                  obscureReason={obscureReason}
                  resetKey={`${courseFilter}:${universityFilter}:${subjectFilter}:${yearFilter}:${onlyBookmarked}:${searchQuery}:${visiblePyqs.length}:${mediaRevision}`}
                  className="ef-pyq-protected-wrap"
                >
                  <div className="ef-pyq-list">
                    {visiblePyqs.map((pyq) => {
                      const years = extractSolvedPyqYears(pyq);
                      const uni = normalizeUniversityName(pyq.university);
                      const isSaved = bookmarks.includes(pyq.id);

                      return (
                        <article
                          key={pyq.id}
                          id={`ef-pyq-item-${pyq.id}`}
                          className={`ef-pyq-card${isSharedView ? ' is-shared-target' : ''}`}
                        >
                          {!isSubjectSelected && (
                            <div className="ef-pyq-card-meta">
                              {pyq.course && <span className="ef-pill ef-pill-accent">{pyq.course}</span>}
                              {uni && <span className="ef-pill ef-pill-neutral">{uni}</span>}
                              {pyq.subject && <span className="ef-pyq-meta-subject">{pyq.subject}</span>}
                              {years.map((year) => (
                                <span key={year} className="ef-pill ef-pill-highlight">{year}</span>
                              ))}
                            </div>
                          )}

                          <div className="ef-pyq-question-block">
                            <div className="ef-pyq-question-head">
                              <span className="ef-pyq-block-label">Question</span>
                              {isSubjectSelected && years.length > 0 && (
                                <div className="ef-pyq-question-years">
                                  {years.map((year) => (
                                    <span key={year} className="ef-pill ef-pill-highlight">{year}</span>
                                  ))}
                                </div>
                              )}
                            </div>
                            <div className="ef-pyq-question-text">
                              <SolvedPyqContent content={pyq.question} onMediaChange={handleMediaChange} />
                            </div>
                          </div>

                          <div className="ef-pyq-answer-block">
                            <span className="ef-pyq-block-label">Answer</span>
                            <div className="ef-pyq-answer-text">
                              {pyq.solution ? (
                                <SolvedPyqContent content={pyq.solution} onMediaChange={handleMediaChange} />
                              ) : (
                                'No answer text available yet.'
                              )}
                            </div>
                          </div>

                          <div className="ef-pyq-card-footer">
                            {isAdmin && (
                              <div className="ef-pyq-admin-actions">
                                <button
                                  type="button"
                                  className="ef-btn ef-btn-outline ef-btn-sm"
                                  onClick={() => setPreviewNoticeOpen(true)}
                                >
                                  Edit
                                </button>
                                <button
                                  type="button"
                                  className="ef-btn ef-btn-sm ef-pyq-delete-btn"
                                  onClick={() => setPreviewNoticeOpen(true)}
                                >
                                  Delete
                                </button>
                              </div>
                            )}

                            <button
                              type="button"
                              className={`ef-pyq-action-btn${isSaved ? ' is-saved' : ''}`}
                              onClick={() => toggleBookmark(pyq.id)}
                              aria-pressed={isSaved}
                            >
                              <svg width="15" height="15" viewBox="0 0 24 24" fill={isSaved ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" />
                              </svg>
                              <span>{isSaved ? 'Saved' : 'Bookmark'}</span>
                            </button>

                            <RedesignShareButton
                              url={getSolvedPyqShareUrl(pyq.id)}
                              shareKey={`pyq:${pyq.id}`}
                              label="Share"
                              ariaLabel="Share link to this solved question"
                              className="ef-pyq-action-btn"
                            />
                          </div>
                        </article>
                      );
                    })}
                  </div>
                </SolvedPyqProtectedContainer>

                {visibleCount < filteredPyqs.length && (
                  <div className="ef-pyq-load-more">
                    <button
                      type="button"
                      className="ef-btn ef-btn-outline"
                      onClick={() => setVisibleCount((c) => c + BATCH_SIZE)}
                    >
                      Show More ({filteredPyqs.length - visibleCount} remaining)
                    </button>
                  </div>
                )}
              </>
            )}
          </section>
        </div>
      </div>

      <RedesignPreviewNoticeModal
        isOpen={previewNoticeOpen}
        onClose={() => setPreviewNoticeOpen(false)}
        targetPath="/solved-pyqs"
      />
    </RedesignShell>
  );
};

export default RedesignSolvedPyqs;
