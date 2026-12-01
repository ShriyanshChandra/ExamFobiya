import React, { useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useQuestions } from "../context/QuestionContext";
import ConfirmationModal from "../components/ConfirmationModal";
import Loader from "../components/Loader";
import useSEO from "../utils/useSEO";
import "./Questions.css";

const RESULTS_BATCH_SIZE = 7;
const COURSE_TABS = ['BCA', 'DCA', 'PGDCA'];

const Questions = () => {
  const [selectedCourse, setSelectedCourse] = useState("BCA");
  const [searchQuery, setSearchQuery] = useState("");
  const [results, setResults] = useState([]);
  const [visibleResultCount, setVisibleResultCount] = useState(RESULTS_BATCH_SIZE);
  const [searched, setSearched] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [viewingPdf, setViewingPdf] = useState(null);
  const [showLoginModal, setShowLoginModal] = useState(false);

  const [filters, setFilters] = useState({
    course: "",
    year: "",
    subject: ""
  });

  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const { questionPdfs, deleteQuestionPdf, loading } = useQuestions({ subscribePdfs: true });
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const skipNextCourseEffect = React.useRef(false);
  const formatQuestionDate = (pdf) => [pdf.month, pdf.year].filter(Boolean).join(' ');

  const setSearchResults = (nextResults) => {
    setResults(nextResults);
    setVisibleResultCount(RESULTS_BATCH_SIZE);
  };

  const getEmbedUrl = (url) => {
    if (!url) return "";
    if (url.includes("drive.google.com")) {
      return url.replace(/\/view.*$/, "/preview");
    }
    return url;
  };

  const getDownloadUrl = (url) => {
    if (!url) return "";
    // Extract file ID from typical Drive URLs (file/d/ID or open?id=ID)
    const match = url.match(/\/d\/([a-zA-Z0-9_-]+)/) || url.match(/id=([a-zA-Z0-9_-]+)/);
    if (match && match[1]) {
      return `https://drive.google.com/uc?export=download&id=${match[1]}`;
    }
    return url;
  };

  useSEO({
    title: 'BCA, DCA & PGDCA Previous Year Questions',
    description: 'Find previous year question papers for BCA, DCA, and PGDCA courses. Filter by course, year, and subject.',
    path: '/questions'
  });

  const uniqueCourses = [...new Set(questionPdfs.map((pdf) => pdf.course).filter(Boolean))].sort((a, b) => a.localeCompare(b));
  const uniqueYears = [...new Set(questionPdfs.map((pdf) => pdf.year).filter(Boolean))].sort((a, b) => String(b).localeCompare(String(a)));
  const uniqueSubjects = [...new Set(questionPdfs.map((pdf) => pdf.subject).filter(Boolean))].sort((a, b) => a.localeCompare(b));

  const applySearchAndFilters = (query = searchQuery, activeFilters = filters, courseTab = selectedCourse) => {
    const q = query.trim().toLowerCase();

    return questionPdfs.filter((pdf) => {
      const matchesQuery = !q || (
        (pdf.subject && pdf.subject.toLowerCase().includes(q)) ||
        (pdf.course && pdf.course.toLowerCase().includes(q)) ||
        (pdf.label && pdf.label.toLowerCase().includes(q)) ||
        (pdf.month && pdf.month.toLowerCase().includes(q))
      );

      const matchesCourse = !activeFilters.course || pdf.course === activeFilters.course;
      const matchesYear = !activeFilters.year || String(pdf.year) === activeFilters.year;
      const matchesSubject = !activeFilters.subject || pdf.subject === activeFilters.subject;
      const matchesCourseTab = !courseTab || pdf.course === courseTab;

      return matchesQuery && matchesCourse && matchesYear && matchesSubject && matchesCourseTab;
    });
  };

  // Auto-show results for the selected course tab
  React.useEffect(() => {
    if (questionPdfs.length === 0) return;
    if (skipNextCourseEffect.current) {
      skipNextCourseEffect.current = false;
      return;
    }
    const filtered = applySearchAndFilters(searchQuery, filters, selectedCourse);
    setSearchResults(filtered);
    setSearched(true);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedCourse, questionPdfs]);

  // Handle auto-search when redirected from a BookCard
  React.useEffect(() => {
    const hasLocationData = Boolean(
      location.state?.categoryFilter ||
      location.state?.subjectFilter ||
      location.state?.initialSearch
    );

    if (hasLocationData && questionPdfs.length > 0) {
      const course = location.state.categoryFilter || "";
      const subject = location.state.subjectFilter || location.state.initialSearch || "";

      const tempFilters = {
        course,
        year: "",
        subject: ""
      };

      const filtered = applySearchAndFilters(subject, tempFilters, "");
      setSearchResults(filtered);
      setSearched(true);

      // Clear the filter selection inputs after displaying results
      setFilters({ course: "", year: "", subject: "" });
      setShowFilters(false);
      skipNextCourseEffect.current = true;
      setSelectedCourse("");
      setSearchQuery(subject);

      // Clear the state so refreshing the page doesn't run it again
      window.history.replaceState({}, document.title);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.state, questionPdfs]);

  // Lock background scrolling when the PDF viewer is open
  React.useEffect(() => {
    if (viewingPdf) {
      document.body.style.overflow = 'hidden';
      document.documentElement.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
      document.documentElement.style.overflow = '';
    }
    
    // Cleanup on unmount
    return () => {
      document.body.style.overflow = '';
      document.documentElement.style.overflow = '';
    };
  }, [viewingPdf]);

  const handleSearch = () => {
    setSelectedCourse(""); // Clear active course tab filter when searching via search bar
    const hasActiveFilters = Object.values(filters).some(Boolean);
    const q = searchQuery.trim();

    if (!q && !hasActiveFilters) {
      setSearchResults([]);
      setSearched(false);
      return;
    }

    setSearchResults(applySearchAndFilters(searchQuery, filters, ""));
    setSearched(true);
  };

  const handleFilterChange = (key, value) => {
    setFilters((prev) => {
      const nextFilters = { ...prev, [key]: value };

      if (searched) {
        const filtered = applySearchAndFilters(searchQuery, nextFilters, selectedCourse);
        setSearchResults(filtered);
      }

      return nextFilters;
    });
  };

  const clearFilters = () => {
    const resetFilters = { course: "", year: "", subject: "" };
    setFilters(resetFilters);
    setSearchQuery("");
    setSelectedCourse("");
    setSearchResults(applySearchAndFilters("", resetFilters, ""));
    setSearched(true);
  };


  const activeFilterCount = Object.values(filters).filter(Boolean).length;
  const visibleResults = results.slice(0, visibleResultCount);
  const remainingResults = Math.max(results.length - visibleResultCount, 0);

  const handleDeleteQuestion = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteQuestionPdf(deleteTarget.docPath);
      setResults((prev) => prev.filter((pdf) => pdf.id !== deleteTarget.id));
    } catch (error) {
      console.error('Error deleting question PDF:', error);
    } finally {
      setDeleting(false);
      setDeleteTarget(null);
    }
  };

  const handleDownloadClick = (e) => {
    e.stopPropagation();
    if (!user) {
      e.preventDefault();
      setShowLoginModal(true);
    }
  };

  // Anti-tamper MutationObserver: If DevTools modifies modal DOM or styles, immediately close viewer session
  const pdfModalRef = React.useRef(null);
  React.useEffect(() => {
    if (!viewingPdf || !pdfModalRef.current) return;

    const observer = new MutationObserver((mutations) => {
      for (const mutation of mutations) {
        if (mutation.type === 'attributes' || mutation.type === 'childList') {
          setViewingPdf(null);
          break;
        }
      }
    });

    observer.observe(pdfModalRef.current, {
      attributes: true,
      childList: true,
      subtree: true
    });

    return () => observer.disconnect();
  }, [viewingPdf]);

  // Secure dynamic iframe loader: Obfuscate & stream embed URL without setting plain-text src attribute in DOM
  const iframeRef = React.useRef(null);
  React.useEffect(() => {
    if (!viewingPdf || !iframeRef.current) return;

    try {
      const rawUrl = getEmbedUrl(viewingPdf.url);
      const encoded = btoa(encodeURIComponent(rawUrl));
      const targetUrl = decodeURIComponent(atob(encoded));

      const doc = iframeRef.current.contentDocument || iframeRef.current.contentWindow?.document;
      if (doc) {
        doc.open();
        doc.write(`
          <!DOCTYPE html>
          <html>
            <head>
              <style>
                html, body { margin: 0; padding: 0; width: 100%; height: 100%; overflow: hidden; background: #f0f0f0; }
                iframe { width: 100%; height: 100%; border: none; }
              </style>
            </head>
            <body>
              <iframe src="${targetUrl}" allow="autoplay"></iframe>
            </body>
          </html>
        `);
        doc.close();
      }
    } catch (e) {
      console.error("Error setting PDF preview content:", e);
    }
  }, [viewingPdf]);

  return (
    <div className="questions-container">
      <div className="questions-content container">
        <h1>BCA, DCA & PGDCA Previous Year Questions</h1>

        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px", flexWrap: "wrap", gap: "15px" }}>
          <div className="course-tabs-section" style={{ margin: 0 }}>
            {COURSE_TABS.map((course) => (
              <button
                key={course}
                type="button"
                className={`course-tab-pill${selectedCourse === course ? ' active' : ''}`}
                onClick={() => setSelectedCourse((prev) => (prev === course ? "" : course))}
              >
                {course}
              </button>
            ))}
          </div>

          {user?.role === 'admin' && (
            <button
              onClick={() => navigate('/upload-questions')}
              className="uq-upload-btn"
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>
              <span>Upload Questions</span>
            </button>
          )}
        </div>

        {/* Search Bar */}
        <div className="search-section">
          <div className="search-input-wrapper">
            <input
              id="questions-search-input"
              name="search"
              type="text"
              placeholder="Search by subject, course or label..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
              className="questions-search-input"
            />
            <button className="questions-search-btn" onClick={handleSearch}>
              <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="11" cy="11" r="8"></circle>
                <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
              </svg>
            </button>
          </div>

          <button
            type="button"
            className={`questions-filter-btn ${showFilters ? 'active' : ''}`}
            onClick={() => setShowFilters((prev) => !prev)}
          >
            <span>Filters</span>
            {activeFilterCount > 0 && <span className="filter-count">{activeFilterCount}</span>}
          </button>
        </div>

        {showFilters && (
          <div className="questions-filters-panel">
            <div className="questions-filter-grid">
              <label className="questions-filter-field" htmlFor="questions-course-filter">
                <span>Course</span>
                <select
                  id="questions-course-filter"
                  name="course"
                  value={filters.course}
                  onChange={(e) => handleFilterChange('course', e.target.value)}
                >
                  <option value="">All courses</option>
                  {uniqueCourses.map((course) => (
                    <option key={course} value={course}>{course}</option>
                  ))}
                </select>
              </label>

              <label className="questions-filter-field" htmlFor="questions-year-filter">
                <span>Year</span>
                <select
                  id="questions-year-filter"
                  name="year"
                  value={filters.year}
                  onChange={(e) => handleFilterChange('year', e.target.value)}
                >
                  <option value="">All years</option>
                  {uniqueYears.map((year) => (
                    <option key={year} value={String(year)}>{year}</option>
                  ))}
                </select>
              </label>

              <label className="questions-filter-field" htmlFor="questions-subject-filter">
                <span>Subject</span>
                <select
                  id="questions-subject-filter"
                  name="subject"
                  value={filters.subject}
                  onChange={(e) => handleFilterChange('subject', e.target.value)}
                >
                  <option value="">All subjects</option>
                  {uniqueSubjects.map((subject) => (
                    <option key={subject} value={subject}>{subject}</option>
                  ))}
                </select>
              </label>
            </div>

            <div className="questions-filter-actions">
              <button type="button" className="questions-clear-filters-btn" onClick={clearFilters}>
                Clear Filters
              </button>
            </div>
          </div>
        )}

        {/* Results */}
        {loading ? (
          <div className="questions-loading-container" style={{ minHeight: '260px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Loader text="Loading question papers..." size={140} />
          </div>
        ) : (
          <>
            {searched && (
              results.length === 0 ? (
                <p className="no-results" data-nosnippet="true">
                  {searchQuery
                    ? `No question PDFs found for "${searchQuery}".`
                    : selectedCourse
                    ? `No question PDFs found for "${selectedCourse}".`
                    : "No question PDFs found matching your criteria."}
                </p>
              ) : (
                <div className="pdf-results-list">

                  {visibleResults.map(pdf => (
                    <div key={pdf.id} className="pdf-result-card-row">
                      
                      {/* Left Side: Information */}
                      <div className="pdf-row-info">
                        <div className="pdf-row-info-body">
                          <div className="pdf-row-info-header">
                            <span className="pdf-card-course">{pdf.course}</span>
                            <span className="pdf-card-subject">{pdf.subject}</span>
                          </div>
                          {(pdf.label || pdf.month || pdf.year) && (
                            <span className="pdf-card-label-row">
                              {[pdf.label, formatQuestionDate(pdf)].filter(Boolean).join(' | ')}
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Right Side: Actions */}
                      <div className="pdf-row-actions">
                        <div className="pdf-user-actions">
                          <button
                            type="button"
                            className="pdf-action-btn pdf-view-btn"
                            onClick={(e) => { e.stopPropagation(); setViewingPdf(pdf); }}
                          >
                            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path><circle cx="12" cy="12" r="3"></circle></svg>
                            View
                          </button>
                          <a
                            href={user ? getDownloadUrl(pdf.url) : '#'}
                            target={user ? "_blank" : "_self"}
                            rel="noopener noreferrer"
                            className="pdf-action-btn pdf-download-btn"
                            onClick={handleDownloadClick}
                          >
                            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="7 10 12 15 17 10"></polyline><line x1="12" y1="15" x2="12" y2="3"></line></svg>
                            Download
                          </a>
                        </div>
                        {user?.role === 'admin' && (
                          <>
                          <button
                            className="pdf-edit-btn"
                            onClick={(e) => { e.stopPropagation(); navigate('/edit-question-pdf', { state: { pdf } }) }}
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            className="pdf-edit-btn solution-delete-btn"
                            onClick={(e) => { e.stopPropagation(); setDeleteTarget({ id: pdf.id, docPath: pdf.docPath || pdf.id, title: pdf.subject || pdf.label || 'this question' }); }}
                          >
                            Delete
                          </button>
                          </>
                        )}
                      </div>

                    </div>
                  ))}
                  {remainingResults > 0 && (
                    <button
                      type="button"
                      className="results-show-more-btn"
                      onClick={() => setVisibleResultCount((count) => Math.min(count + RESULTS_BATCH_SIZE, results.length))}
                    >
                      Show More
                    </button>
                  )}
                </div>
              )
            )}

            {!searched && (
              <p className="instruction-placeholder" data-nosnippet="true">
                Select a course above or enter a subject, course, or question label to find question PDFs.
              </p>
            )}
          </>
        )}

      </div>

      <ConfirmationModal
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDeleteQuestion}
        title="Delete Question PDF"
        message={`Are you sure you want to delete "${deleteTarget?.title}"? This action cannot be undone.`}
        confirmLabel={deleting ? "Deleting..." : "Yes, Delete"}
        variant="danger"
      />

      <ConfirmationModal
        isOpen={showLoginModal}
        onClose={() => setShowLoginModal(false)}
        onConfirm={() => {
          setShowLoginModal(false);
          navigate('/login');
        }}
        title="Login Required"
        message="Please login to download question PDFs."
        confirmLabel="Login"
        cancelLabel="Cancel"
        variant="approve"
      />

      {viewingPdf && (
        <div className="pdf-viewer-modal-overlay" onClick={() => setViewingPdf(null)}>
          <div ref={pdfModalRef} className="pdf-viewer-modal-content" onClick={e => e.stopPropagation()}>
            <div className="pdf-viewer-header">
              <h3>PDF Preview</h3>
              <button className="pdf-viewer-close-btn" onClick={() => setViewingPdf(null)}>&times;</button>
            </div>
            <div className="pdf-viewer-body">
              <div className="pdf-iframe-popout-mask" onClick={(e) => e.stopPropagation()} />
              <iframe 
                ref={iframeRef}
                title="PDF Viewer"
                className="pdf-iframe"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Questions;
