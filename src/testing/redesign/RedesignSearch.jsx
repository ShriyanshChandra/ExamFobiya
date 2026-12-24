import React, { useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useBooks } from '../../context/BookContext';
import { useQuestions } from '../../context/QuestionContext';
import { useAuth } from '../../context/AuthContext';
import { getDownloadUrl } from '../../components/PdfViewerModal';
import SolvedPyqContent, { stripSolvedPyqImageTags } from '../../components/SolvedPyqContent';
import {
  extractSolvedPyqYears,
  isSolvedPyqCourseEnabled,
  normalizeUniversityName,
} from '../../utils/solvedPyqUtils';
import useSEO from '../../utils/useSEO';
import RedesignShell from './RedesignShell';
import RedesignBookCard from './RedesignBookCard';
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

const RedesignSearch = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { books, loading: booksLoading } = useBooks();
  const { questionPdfs, solvedPyqs } = useQuestions({ subscribePdfs: true });

  const initialQ = searchParams.get('q') || '';
  const [draftQ, setDraftQ] = useState(initialQ);
  const [activeTab, setActiveTab] = useState('all');

  useSEO({
    title: initialQ ? `Search: ${initialQ} — ExamFobiya 3.0` : 'Search — ExamFobiya 3.0 Preview',
    description: 'Unified search across ExamFobiya 3.0 books, papers, code solutions, and solved PYQs.',
    path: REDESIGN_ROUTES.search,
    noindex: true,
    nofollow: true,
  });

  const query = initialQ.trim().toLowerCase();

  const bookMatches = useMemo(() => {
    if (!query) return books.slice(0, 8);
    return books.filter((b) =>
      [b.title, b.category, b.semester].filter(Boolean).join(' ').toLowerCase().includes(query)
    );
  }, [books, query]);

  const pdfMatches = useMemo(() => {
    if (!query) return questionPdfs.slice(0, 6);
    return questionPdfs.filter((p) =>
      [p.subject, p.course, p.label, p.month, p.year].filter(Boolean).join(' ').toLowerCase().includes(query)
    );
  }, [questionPdfs, query]);

  const solutionMatches = useMemo(() => {
    const all = [];
    books.forEach((book) => {
      normalizeSolutions(book).forEach((solution) => {
        all.push({ book, solution, key: `${book.id}__${solution.id}` });
      });
    });
    if (!query) return all.slice(0, 6);
    return all.filter(({ book, solution }) =>
      [book.title, book.category, solution.title, solution.language, solution.description]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
        .includes(query)
    );
  }, [books, query]);

  const pyqMatches = useMemo(() => {
    const valid = (solvedPyqs || []).filter(
      (item) =>
        isSolvedPyqCourseEnabled(item?.course) &&
        Boolean(normalizeUniversityName(item?.university))
    );
    if (!query) return valid.slice(0, 5);
    return valid.filter((item) =>
      [
        item.course,
        normalizeUniversityName(item.university),
        item.subject,
        stripSolvedPyqImageTags(item.question),
        stripSolvedPyqImageTags(item.solution),
        extractSolvedPyqYears(item).join(' '),
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
        .includes(query)
    );
  }, [solvedPyqs, query]);

  const totalCount =
    bookMatches.length + pdfMatches.length + solutionMatches.length + pyqMatches.length;

  const handleSubmit = (event) => {
    event.preventDefault();
    const trimmed = draftQ.trim();
    setSearchParams(trimmed ? { q: trimmed } : {});
  };

  const tabs = [
    { id: 'all', label: 'All Results', count: totalCount },
    { id: 'books', label: 'Books', count: bookMatches.length },
    { id: 'questions', label: 'Questions', count: pdfMatches.length },
    { id: 'solutions', label: 'Code Solutions', count: solutionMatches.length },
    { id: 'pyqs', label: 'Solved PYQs', count: pyqMatches.length },
  ];

  return (
    <RedesignShell>
      <div className="ef-ws-page">
        <div className="ef-container">
          <div className="ef-search-hero">
            <span className="ef-ws-kicker">Unified Search</span>
            <h1 className="ef-ws-title">
              {initialQ ? `Results for "${initialQ}"` : 'Search ExamFobiya 3.0'}
            </h1>
            <p className="ef-ws-subtitle">
              {booksLoading
                ? 'Searching library...'
                : `${totalCount} results across books, question papers, code solutions, and solved PYQs`}
            </p>

            <form className="ef-search-bar-lg" onSubmit={handleSubmit} role="search">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <circle cx="11" cy="11" r="8" />
                <line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
              <input
                id="ef-global-search"
                name="q"
                type="search"
                value={draftQ}
                onChange={(event) => setDraftQ(event.target.value)}
                placeholder="Search books, C programs, subjects, or exam papers..."
                aria-label="Global search"
              />
              <button type="submit" className="ef-btn ef-btn-primary ef-btn-sm">
                Search
              </button>
            </form>
          </div>

          <div className="ef-search-tabs" role="tablist" aria-label="Search result categories">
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

          {(activeTab === 'all' || activeTab === 'books') && bookMatches.length > 0 && (
            <section className="ef-search-section">
              <div className="ef-search-section-head">
                <h2>Books</h2>
                <Link to={REDESIGN_ROUTES.books} className="ef-text-link">View library</Link>
              </div>
              <div className="ef-books-grid">
                {(activeTab === 'all' ? bookMatches.slice(0, 4) : bookMatches).map((book) => (
                  <RedesignBookCard key={book.id} book={book} />
                ))}
              </div>
            </section>
          )}

          {(activeTab === 'all' || activeTab === 'questions') && pdfMatches.length > 0 && (
            <section className="ef-search-section">
              <div className="ef-search-section-head">
                <h2>Question Papers</h2>
                <Link to={REDESIGN_ROUTES.questions} className="ef-text-link">Open archive</Link>
              </div>
              <div className="ef-table-card">
                <table className="ef-table">
                  <tbody>
                    {(activeTab === 'all' ? pdfMatches.slice(0, 5) : pdfMatches).map((pdf) => (
                      <tr key={pdf.docPath || pdf.id}>
                        <td style={{ width: '7rem' }}>
                          <span className="ef-pill ef-pill-accent">{pdf.course || 'Paper'}</span>
                        </td>
                        <td>
                          <div className="ef-table-subject">{pdf.subject || 'Untitled Paper'}</div>
                          <div className="ef-table-sub">{[pdf.month, pdf.year, pdf.label].filter(Boolean).join(' · ')}</div>
                        </td>
                        <td>
                          <div className="ef-table-actions">
                            <button
                              type="button"
                              className="ef-btn ef-btn-primary ef-btn-sm"
                              onClick={() =>
                                navigate(REDESIGN_ROUTES.questions, {
                                  state: {
                                    selectedPdfKey: pdf.docPath || pdf.id || pdf.url,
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
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {(activeTab === 'all' || activeTab === 'solutions') && solutionMatches.length > 0 && (
            <section className="ef-search-section">
              <div className="ef-search-section-head">
                <h2>Programming Solutions</h2>
                <Link to={REDESIGN_ROUTES.programmingSolutions} className="ef-text-link">Open code library</Link>
              </div>
              <div className="ef-table-card">
                <table className="ef-table">
                  <tbody>
                    {(activeTab === 'all' ? solutionMatches.slice(0, 5) : solutionMatches).map(({ book, solution, key }) => (
                      <tr key={key}>
                        <td style={{ width: '7rem' }}>
                          <span className="ef-pill ef-pill-accent">{solution.language || 'Code'}</span>
                        </td>
                        <td>
                          <div className="ef-table-subject">{solution.title || 'Untitled Program'}</div>
                          <div className="ef-table-sub">{book.title}</div>
                        </td>
                        <td>
                          <div className="ef-table-actions">
                            <Link
                              to={REDESIGN_ROUTES.programmingSolutions}
                              state={{ subjectFilter: book.title }}
                              className="ef-btn ef-btn-outline ef-btn-sm"
                            >
                              Open Solution
                            </Link>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {(activeTab === 'all' || activeTab === 'pyqs') && pyqMatches.length > 0 && (
            <section className="ef-search-section">
              <div className="ef-search-section-head">
                <h2>Solved PYQs</h2>
                <Link to={REDESIGN_ROUTES.solvedPyqs} className="ef-text-link">Open archive</Link>
              </div>
              <div className="ef-pyq-list">
                {(activeTab === 'all' ? pyqMatches.slice(0, 4) : pyqMatches).map((pyq) => (
                  <article key={pyq.id} className="ef-pyq-card">
                    <div className="ef-pyq-card-meta">
                      <span className="ef-pill ef-pill-accent">{pyq.course}</span>
                      <span className="ef-pill ef-pill-neutral">{normalizeUniversityName(pyq.university)}</span>
                      <span className="ef-pyq-meta-subject">{pyq.subject}</span>
                      {extractSolvedPyqYears(pyq).map((yr) => (
                        <span key={yr} className="ef-pill ef-pill-highlight">{yr}</span>
                      ))}
                    </div>
                    <div className="ef-pyq-question-text">
                      <SolvedPyqContent content={pyq.question} />
                    </div>
                  </article>
                ))}
              </div>
            </section>
          )}

          {totalCount === 0 && (
            <div className="ef-notice-card">
              <p>No matches found across ExamFobiya 3.0 for "{initialQ}".</p>
              <button
                type="button"
                className="ef-btn ef-btn-outline ef-btn-sm"
                onClick={() => {
                  setDraftQ('');
                  setSearchParams({});
                }}
              >
                Clear search
              </button>
            </div>
          )}
        </div>
      </div>
    </RedesignShell>
  );
};

export default RedesignSearch;
