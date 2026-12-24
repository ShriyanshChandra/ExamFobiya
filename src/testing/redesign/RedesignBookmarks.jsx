import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useBooks } from '../../context/BookContext';
import { useQuestions } from '../../context/QuestionContext';
import { getDownloadUrl } from '../../components/PdfViewerModal';
import SolvedPyqContent from '../../components/SolvedPyqContent';
import SolvedPyqProtectedContainer from '../../components/SolvedPyqProtectionLayers';
import { isAdminUser } from '../../services/AnalyticsService';
import {
  useProtectedCopyBlock,
  useScreenCaptureDeterrent,
} from '../../utils/contentProtection';
import {
  extractSolvedPyqYears,
  isSolvedPyqCourseEnabled,
  normalizeUniversityName,
} from '../../utils/solvedPyqUtils';
import useSEO from '../../utils/useSEO';
import RedesignShell from './RedesignShell';
import RedesignBookCard from './RedesignBookCard';
import useRedesignBookmarks, { markBookmarksSeen } from './useRedesignBookmarks';
import { REDESIGN_ROUTES } from './redesignRoutes';
import './RedesignSolvedPyqs.css';
import './RedesignWorkspace.css';

const normalizeSolutions = (book) => {
  if (Array.isArray(book?.programmingSolutions) && book.programmingSolutions.length > 0) {
    return book.programmingSolutions;
  }
  if (book?.programmingSolution && Object.keys(book.programmingSolution).length > 0) {
    return [{ ...book.programmingSolution, id: 'legacy' }];
  }
  return [];
};

const getPdfKey = (pdf) => pdf?.docPath || pdf?.id || pdf?.url || '';

const RedesignBookmarks = () => {
  const navigate = useNavigate();
  const { user, viewMode } = useAuth();
  const isRealAdmin = isAdminUser(user);
  const isAdmin = isRealAdmin && viewMode === 'admin';
  const { books, loading: booksLoading } = useBooks();
  const { questionPdfs, solvedPyqs, loading: pdfsLoading, solvedPyqsLoading } = useQuestions({
    subscribePdfs: true,
  });
  const { bookmarks, removeBookmark } = useRedesignBookmarks();

  const [activeTab, setActiveTab] = useState('all');
  const [mediaRevision, setMediaRevision] = useState(0);

  useEffect(() => {
    if (user?.uid) {
      markBookmarksSeen(user.uid);
    }
  }, [user?.uid]);

  useSEO({
    title: 'Bookmarks — ExamFobiya 3.0 Preview',
    description: 'View all bookmarked Books, Questions, Code Solutions, and Solved PYQs in ExamFobiya 3.0.',
    path: REDESIGN_ROUTES.bookmarks,
    noindex: true,
    nofollow: true,
  });

  const handleMediaChange = useCallback(() => {
    setMediaRevision((rev) => rev + 1);
  }, []);

  const savedBooks = useMemo(() => {
    const savedSet = new Set(bookmarks.books);
    return books.filter((book) => savedSet.has(String(book.id)));
  }, [books, bookmarks.books]);

  const savedQuestions = useMemo(() => {
    const savedSet = new Set(bookmarks.questions);
    return questionPdfs.filter((pdf) => savedSet.has(getPdfKey(pdf)));
  }, [questionPdfs, bookmarks.questions]);

  const savedSolutions = useMemo(() => {
    const savedSet = new Set(bookmarks.solutions);
    const items = [];
    books.forEach((book) => {
      normalizeSolutions(book).forEach((solution) => {
        const rowId = `${book.id}__${solution.id}`;
        if (savedSet.has(rowId)) {
          items.push({ rowId, book, solution });
        }
      });
    });
    return items;
  }, [books, bookmarks.solutions]);

  const savedPyqs = useMemo(() => {
    const savedSet = new Set(bookmarks.pyqs);
    return (solvedPyqs || []).filter(
      (item) =>
        savedSet.has(item.id) &&
        isSolvedPyqCourseEnabled(item?.course) &&
        Boolean(normalizeUniversityName(item?.university))
    );
  }, [solvedPyqs, bookmarks.pyqs]);

  const protectionEnabled =
    Boolean(user) &&
    !isAdmin &&
    savedPyqs.length > 0 &&
    (activeTab === 'all' || activeTab === 'pyqs');

  useProtectedCopyBlock(protectionEnabled);
  const { isObscured, obscureReason } = useScreenCaptureDeterrent({
    enabled: protectionEnabled,
    user,
  });

  const totalSaved =
    savedBooks.length + savedQuestions.length + savedSolutions.length + savedPyqs.length;
  const isLoading = booksLoading || pdfsLoading || solvedPyqsLoading;

  const tabs = [
    { id: 'all', label: 'All Bookmarks', count: totalSaved },
    { id: 'books', label: 'Books', count: savedBooks.length },
    { id: 'questions', label: 'Questions', count: savedQuestions.length },
    { id: 'solutions', label: 'Code Solutions', count: savedSolutions.length },
    { id: 'pyqs', label: 'Solved PYQs', count: savedPyqs.length },
  ];

  const renderSectionEmpty = (label, ctaTo, ctaLabel) => (
    <div className="ef-notice-card">
      <p>No bookmarked {label} yet.</p>
      <Link to={ctaTo} className="ef-btn ef-btn-outline ef-btn-sm">
        {ctaLabel}
      </Link>
    </div>
  );

  return (
    <RedesignShell>
      <div className={`ef-ws-page${protectionEnabled ? ' ef-pyq-no-print' : ''}`}>
        <div className="ef-container-wide">
          <header className="ef-ws-header">
            <div>
              <span className="ef-ws-kicker">Saved Library</span>
              <h1 className="ef-ws-title">Bookmarks</h1>
              <p className="ef-ws-subtitle">
                {isLoading
                  ? 'Loading your saved items...'
                  : `${totalSaved} saved ${totalSaved === 1 ? 'item' : 'items'} across Books, Questions, Code Solutions, and Solved PYQs (stored locally in this browser for Examfobiya 3.0 preview)`}
              </p>
            </div>
          </header>

          <div className="ef-search-tabs" role="tablist" aria-label="Bookmark sections">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={activeTab === tab.id}
                className={`ef-search-tab${activeTab === tab.id ? ' is-active' : ''}`}
                onClick={() => setActiveTab(tab.id)}
              >
                <span>{tab.label}</span>
                <span className="ef-search-count">{tab.count}</span>
              </button>
            ))}
          </div>

          {(activeTab === 'all' || activeTab === 'books') && (
            <section className="ef-search-section">
              <div className="ef-search-section-head">
                <h2>Books ({savedBooks.length})</h2>
                <Link to={REDESIGN_ROUTES.books} className="ef-text-link">Browse Books</Link>
              </div>
              {savedBooks.length === 0 ? (
                renderSectionEmpty('books', REDESIGN_ROUTES.books, 'Browse Books')
              ) : (
                <div className="ef-books-grid">
                  {savedBooks.map((book) => (
                    <div key={book.id} className="ef-book-grid-cell">
                      <RedesignBookCard book={book} />
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}

          {(activeTab === 'all' || activeTab === 'questions') && (
            <section className="ef-search-section">
              <div className="ef-search-section-head">
                <h2>Questions ({savedQuestions.length})</h2>
                <Link to={REDESIGN_ROUTES.questions} className="ef-text-link">Browse Questions</Link>
              </div>
              {savedQuestions.length === 0 ? (
                renderSectionEmpty('question papers', REDESIGN_ROUTES.questions, 'Browse Question Papers')
              ) : (
                <div className="ef-table-card">
                  <table className="ef-table">
                    <tbody>
                      {savedQuestions.map((pdf) => {
                        const key = getPdfKey(pdf);
                        return (
                          <tr key={key}>
                            <td style={{ width: '7rem' }}>
                              <span className="ef-pill ef-pill-accent">{pdf.course || 'Paper'}</span>
                            </td>
                            <td>
                              <div className="ef-table-subject">{pdf.subject || 'Untitled Paper'}</div>
                              <div className="ef-table-sub">
                                {[pdf.month, pdf.year, pdf.label].filter(Boolean).join(' · ') || 'Session N/A'}
                              </div>
                            </td>
                            <td>
                              <div className="ef-table-actions">
                                <button
                                  type="button"
                                  className="ef-btn ef-btn-primary ef-btn-sm"
                                  onClick={() =>
                                    navigate(REDESIGN_ROUTES.questions, {
                                      state: {
                                        selectedPdfKey: key,
                                        categoryFilter: pdf.course,
                                        initialSearch: pdf.subject,
                                      },
                                    })
                                  }
                                >
                                  Preview Inline
                                </button>
                                <a
                                  href={user ? getDownloadUrl(pdf.url) : '#'}
                                  target={user ? '_blank' : undefined}
                                  rel={user ? 'noopener noreferrer' : undefined}
                                  className="ef-btn ef-btn-outline ef-btn-sm"
                                  onClick={(event) => {
                                    if (!user) {
                                      event.preventDefault();
                                      navigate(REDESIGN_ROUTES.login);
                                    }
                                  }}
                                >
                                  Download
                                </a>
                                <button
                                  type="button"
                                  className="ef-btn ef-btn-danger-outline ef-btn-sm"
                                  onClick={() => removeBookmark('questions', key)}
                                >
                                  Remove
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          )}

          {(activeTab === 'all' || activeTab === 'solutions') && (
            <section className="ef-search-section">
              <div className="ef-search-section-head">
                <h2>Code Solutions ({savedSolutions.length})</h2>
                <Link to={REDESIGN_ROUTES.programmingSolutions} className="ef-text-link">
                  Browse Code Solutions
                </Link>
              </div>
              {savedSolutions.length === 0 ? (
                renderSectionEmpty(
                  'code solutions',
                  REDESIGN_ROUTES.programmingSolutions,
                  'Browse Code Solutions'
                )
              ) : (
                <div className="ef-table-card">
                  <table className="ef-table">
                    <tbody>
                      {savedSolutions.map(({ rowId, book, solution }) => (
                        <tr key={rowId}>
                          <td style={{ width: '7rem' }}>
                            <span className="ef-pill ef-pill-accent">{solution.language || 'Code'}</span>
                          </td>
                          <td>
                            <div className="ef-table-subject">{solution.title || 'Untitled Program'}</div>
                            <div className="ef-table-sub">
                              {[book.category, book.title].filter(Boolean).join(' · ')}
                            </div>
                          </td>
                          <td>
                            <div className="ef-table-actions">
                              <Link
                                to={REDESIGN_ROUTES.programmingSolutions}
                                state={{ subjectFilter: book.title, activeRowId: rowId }}
                                className="ef-btn ef-btn-primary ef-btn-sm"
                              >
                                Open Solution
                              </Link>
                              <button
                                type="button"
                                className="ef-btn ef-btn-danger-outline ef-btn-sm"
                                onClick={() => removeBookmark('solutions', rowId)}
                              >
                                Remove
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          )}

          {(activeTab === 'all' || activeTab === 'pyqs') && (
            <section className="ef-search-section">
              <div className="ef-search-section-head">
                <h2>Solved PYQs ({savedPyqs.length})</h2>
                <Link to={REDESIGN_ROUTES.solvedPyqs} className="ef-text-link">
                  Browse Solved PYQs
                </Link>
              </div>
              {savedPyqs.length === 0 ? (
                renderSectionEmpty('solved PYQs', REDESIGN_ROUTES.solvedPyqs, 'Browse Solved PYQs')
              ) : (
                <SolvedPyqProtectedContainer
                  isAdmin={isAdmin}
                  isObscured={isObscured}
                  obscureReason={obscureReason}
                  resetKey={`bookmarks:${savedPyqs.length}:${mediaRevision}`}
                  className="ef-pyq-protected-wrap"
                >
                  <div className="ef-pyq-list">
                    {savedPyqs.map((pyq) => {
                      const uni = normalizeUniversityName(pyq.university);
                      const years = extractSolvedPyqYears(pyq);

                      return (
                        <article key={pyq.id} className="ef-pyq-card">
                          <div className="ef-pyq-card-meta">
                            {pyq.course && <span className="ef-pill ef-pill-accent">{pyq.course}</span>}
                            {uni && <span className="ef-pill ef-pill-neutral">{uni}</span>}
                            {pyq.subject && <span className="ef-pyq-meta-subject">{pyq.subject}</span>}
                            {years.map((year) => (
                              <span key={year} className="ef-pill ef-pill-highlight">{year}</span>
                            ))}
                          </div>

                          <div className="ef-pyq-question-block">
                            <span className="ef-pyq-block-label">Question</span>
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
                            <button
                              type="button"
                              className="ef-btn ef-btn-sm ef-pyq-delete-btn"
                              onClick={() => removeBookmark('pyqs', pyq.id)}
                            >
                              Remove Bookmark
                            </button>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                </SolvedPyqProtectedContainer>
              )}
            </section>
          )}
        </div>
      </div>
    </RedesignShell>
  );
};

export default RedesignBookmarks;
