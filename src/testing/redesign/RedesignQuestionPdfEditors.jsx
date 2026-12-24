import React, { useMemo, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import pdfIcon from '../../assets/pdf.png';
import { useBooks } from '../../context/BookContext';
import useSEO from '../../utils/useSEO';
import RedesignShell from './RedesignShell';
import RedesignPreviewNoticeModal from './RedesignPreviewNoticeModal';
import { REDESIGN_ROUTES } from './redesignRoutes';
import './RedesignWorkspace.css';
import './RedesignEditors.css';

const COURSES = ['BCA', 'DCA', 'PGDCA'];
const CURRENT_YEAR = new Date().getFullYear();
const YEARS = Array.from({ length: CURRENT_YEAR - 2010 + 1 }, (_, i) => CURRENT_YEAR - i);
const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

export const RedesignUploadQuestions = () => {
  const navigate = useNavigate();
  const { books } = useBooks();

  useSEO({
    title: 'Upload Question PDFs — ExamFobiya 3.0 Preview',
    description: 'Testing Lab visual redesign preview of the Upload Question PDFs form (read-only).',
    path: REDESIGN_ROUTES.uploadQuestions,
    noindex: true,
    nofollow: true,
  });

  const [selectedCourse, setSelectedCourse] = useState('');
  const [selectedSubject, setSelectedSubject] = useState('');
  const [pdfLinks, setPdfLinks] = useState([{ label: '', url: '', month: '', year: '' }]);
  const [noticeOpen, setNoticeOpen] = useState(false);

  const subjects = useMemo(
    () =>
      selectedCourse
        ? [...new Set(books.filter((b) => b.category === selectedCourse && b.title).map((b) => b.title))].sort()
        : [],
    [books, selectedCourse]
  );

  const handleCourseChange = (event) => {
    setSelectedCourse(event.target.value);
    setSelectedSubject('');
  };

  const handleLinkChange = (index, field, value) => {
    setPdfLinks((prev) =>
      prev.map((row, i) => (i === index ? { ...row, [field]: value } : row))
    );
  };

  const addRow = () => setPdfLinks((prev) => [...prev, { label: '', url: '', month: '', year: '' }]);

  const removeRow = (index) => {
    if (pdfLinks.length === 1) return;
    setPdfLinks((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    setNoticeOpen(true);
  };

  return (
    <RedesignShell>
      <div className="ef-editor-page">
        <div className="ef-editor-container">
          <header className="ef-editor-topbar">
            <div className="ef-editor-heading-group">
              <div className="ef-editor-kicker-row">
                <span className="ef-ws-kicker">Content Management</span>
                <span className="ef-pill ef-pill-highlight">Design Preview Only</span>
              </div>
              <h1 className="ef-editor-title">Upload Question PDFs</h1>
              <p className="ef-editor-subtitle">
                Select the course and subject, then paste the Google Drive sharing links.
              </p>
            </div>
            <Link to={REDESIGN_ROUTES.questions} className="ef-btn ef-btn-outline ef-btn-sm">
              Back to Questions
            </Link>
          </header>

          <div className="ef-editor-readonly-banner">
            <span>
              <strong>Read-only preview:</strong> Uploading PDFs is disabled in Examfobiya 3.0 preview.
            </span>
            <Link to="/upload-questions" className="ef-inline-link">
              Open in Examfobiya 2.0
            </Link>
          </div>

          <div className="ef-editor-card">
            <form className="ef-editor-form" onSubmit={handleSubmit} noValidate>
              <section className="ef-editor-section">
                <h2 className="ef-editor-section-title">Paper Classification</h2>
                <div className="ef-editor-grid-2">
                  <div className="ef-editor-field">
                    <label className="ef-editor-label" htmlFor="ef-uq-course">
                      <span>Course</span>
                      <span className="ef-editor-req">*</span>
                    </label>
                    <select
                      id="ef-uq-course"
                      className="ef-editor-select"
                      value={selectedCourse}
                      onChange={handleCourseChange}
                    >
                      <option value="">Select Course</option>
                      {COURSES.map((course) => (
                        <option key={course} value={course}>{course}</option>
                      ))}
                    </select>
                  </div>

                  <div className="ef-editor-field">
                    <label className="ef-editor-label" htmlFor="ef-uq-subject">
                      <span>Subject</span>
                      <span className="ef-editor-req">*</span>
                    </label>
                    <select
                      id="ef-uq-subject"
                      className="ef-editor-select"
                      value={selectedSubject}
                      onChange={(event) => setSelectedSubject(event.target.value)}
                      disabled={!selectedCourse}
                    >
                      <option value="">Select Subject</option>
                      {subjects.map((subj) => (
                        <option key={subj} value={subj}>{subj}</option>
                      ))}
                    </select>
                    {selectedCourse && subjects.length === 0 && (
                      <p className="ef-editor-hint">No books found for this course. Add books first.</p>
                    )}
                  </div>
                </div>
              </section>

              <section className="ef-editor-section">
                <div className="ef-editor-section-head">
                  <h2 className="ef-editor-section-title">
                    Question PDF Links <span className="ef-editor-req">*</span>
                  </h2>
                  <button type="button" className="ef-btn ef-btn-outline ef-btn-sm" onClick={addRow}>
                    + Add Another PDF
                  </button>
                </div>
                <p className="ef-editor-hint">
                  Paste Google Drive sharing links below. Add a Label / Description (e.g. Main Exam, Mid Term, Unit 1), Month, and Year to identify each PDF.
                </p>

                <div className="ef-uq-row-list">
                  {pdfLinks.map((pdf, index) => (
                    <div key={index} className="ef-uq-row">
                      <img src={pdfIcon} alt="PDF document icon" className="ef-uq-icon" />

                      <input
                        type="text"
                        className="ef-editor-input"
                        placeholder="Label / Description (e.g. Main Exam)"
                        value={pdf.label}
                        onChange={(event) => handleLinkChange(index, 'label', event.target.value)}
                        aria-label={`Label for PDF row ${index + 1}`}
                      />

                      <select
                        className="ef-editor-select"
                        value={pdf.month}
                        onChange={(event) => handleLinkChange(index, 'month', event.target.value)}
                        aria-label={`Month for PDF row ${index + 1}`}
                      >
                        <option value="">Select Month</option>
                        {MONTHS.map((month) => (
                          <option key={month} value={month}>{month}</option>
                        ))}
                      </select>

                      <select
                        className="ef-editor-select"
                        value={pdf.year}
                        onChange={(event) => handleLinkChange(index, 'year', event.target.value)}
                        aria-label={`Year for PDF row ${index + 1}`}
                      >
                        <option value="">Select Year</option>
                        {YEARS.map((year) => (
                          <option key={year} value={year}>{year}</option>
                        ))}
                      </select>

                      <input
                        type="text"
                        className="ef-editor-input"
                        placeholder="Paste Drive link here"
                        value={pdf.url}
                        onChange={(event) => handleLinkChange(index, 'url', event.target.value)}
                        aria-label={`Drive link for PDF row ${index + 1}`}
                      />

                      <button
                        type="button"
                        className="ef-uq-remove-btn"
                        onClick={() => removeRow(index)}
                        disabled={pdfLinks.length === 1}
                        title="Remove row"
                        aria-label={`Remove PDF row ${index + 1}`}
                      >
                        &times;
                      </button>
                    </div>
                  ))}
                </div>
              </section>

              <div className="ef-editor-actions">
                <button
                  type="button"
                  className="ef-btn ef-btn-outline"
                  onClick={() => navigate(REDESIGN_ROUTES.questions)}
                >
                  Cancel
                </button>
                <button type="submit" className="ef-btn ef-btn-primary">
                  Upload PDFs
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>

      <RedesignPreviewNoticeModal
        isOpen={noticeOpen}
        onClose={() => setNoticeOpen(false)}
        targetPath="/upload-questions"
      />
    </RedesignShell>
  );
};

export const RedesignEditQuestionPdf = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const pdf = location.state?.pdf;

  useSEO({
    title: 'Edit Question PDF — ExamFobiya 3.0 Preview',
    description: 'Testing Lab visual redesign preview of the Edit Question PDF form (read-only).',
    path: REDESIGN_ROUTES.editQuestionPdf,
    noindex: true,
    nofollow: true,
  });

  const [label, setLabel] = useState(pdf?.label || '');
  const [url, setUrl] = useState(pdf?.url || '');
  const [month, setMonth] = useState(pdf?.month || '');
  const [year, setYear] = useState(pdf?.year || '');
  const [noticeOpen, setNoticeOpen] = useState(false);

  const handleSubmit = (event) => {
    event.preventDefault();
    setNoticeOpen(true);
  };

  return (
    <RedesignShell>
      <div className="ef-editor-page">
        <div className="ef-editor-container ef-editor-container-narrow">
          <header className="ef-editor-topbar">
            <div className="ef-editor-heading-group">
              <div className="ef-editor-kicker-row">
                <span className="ef-ws-kicker">Content Management</span>
                <span className="ef-pill ef-pill-highlight">Design Preview Only</span>
              </div>
              <h1 className="ef-editor-title">Edit Question PDF</h1>
              {pdf && (
                <div className="ef-editor-context-chip" style={{ marginTop: '0.45rem' }}>
                  <span className="ef-pill ef-pill-accent">{pdf.course}</span>
                  <span className="ef-editor-subtitle" style={{ margin: 0 }}>{pdf.subject}</span>
                </div>
              )}
            </div>
            <Link to={REDESIGN_ROUTES.questions} className="ef-btn ef-btn-outline ef-btn-sm">
              Back to Questions
            </Link>
          </header>

          {!pdf ? (
            <div className="ef-notice-card">
              <p>Select a question paper from the Questions page to preview the Edit form.</p>
              <Link to={REDESIGN_ROUTES.questions} className="ef-btn ef-btn-primary ef-btn-sm">
                Open Question Papers
              </Link>
            </div>
          ) : (
            <>
              <div className="ef-editor-readonly-banner">
                <span>
                  <strong>Read-only preview:</strong> Saving changes is disabled in Examfobiya 3.0 preview.
                </span>
                <Link to="/edit-question-pdf" state={{ pdf }} className="ef-inline-link">
                  Open in Examfobiya 2.0
                </Link>
              </div>

              <div className="ef-editor-card">
                <form className="ef-editor-form" onSubmit={handleSubmit} noValidate>
                  <section className="ef-editor-section">
                    <div className="ef-editor-field">
                      <label className="ef-editor-label" htmlFor="ef-eq-label">Label</label>
                      <input
                        id="ef-eq-label"
                        type="text"
                        className="ef-editor-input"
                        placeholder="enter PDF label here..."
                        value={label}
                        onChange={(event) => setLabel(event.target.value)}
                      />
                    </div>

                    <div className="ef-editor-grid-2">
                      <div className="ef-editor-field">
                        <label className="ef-editor-label" htmlFor="ef-eq-month">Month</label>
                        <select
                          id="ef-eq-month"
                          className="ef-editor-select"
                          value={month}
                          onChange={(event) => setMonth(event.target.value)}
                        >
                          <option value="">Select Month</option>
                          {MONTHS.map((m) => (
                            <option key={m} value={m}>{m}</option>
                          ))}
                        </select>
                      </div>

                      <div className="ef-editor-field">
                        <label className="ef-editor-label" htmlFor="ef-eq-year">Year</label>
                        <select
                          id="ef-eq-year"
                          className="ef-editor-select"
                          value={year}
                          onChange={(event) => setYear(event.target.value)}
                        >
                          <option value="">Select Year</option>
                          {YEARS.map((y) => (
                            <option key={y} value={y}>{y}</option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="ef-editor-field">
                      <label className="ef-editor-label" htmlFor="ef-eq-url">
                        <span>PDF Link</span>
                        <span className="ef-editor-req">*</span>
                      </label>
                      <input
                        id="ef-eq-url"
                        type="text"
                        className="ef-editor-input"
                        placeholder="paste drive link here..."
                        value={url}
                        onChange={(event) => setUrl(event.target.value)}
                      />
                    </div>
                  </section>

                  <div className="ef-editor-actions">
                    <button
                      type="button"
                      className="ef-btn ef-btn-outline"
                      onClick={() => navigate(REDESIGN_ROUTES.questions)}
                    >
                      Cancel
                    </button>
                    <button type="submit" className="ef-btn ef-btn-primary">
                      Save Changes
                    </button>
                  </div>
                </form>
              </div>
            </>
          )}
        </div>
      </div>

      <RedesignPreviewNoticeModal
        isOpen={noticeOpen}
        onClose={() => setNoticeOpen(false)}
        targetPath="/edit-question-pdf"
        targetState={pdf ? { pdf } : undefined}
      />
    </RedesignShell>
  );
};
