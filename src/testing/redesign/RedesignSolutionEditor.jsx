import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useBooks } from '../../context/BookContext';
import DescriptionWithMath from '../../components/DescriptionWithMath';
import useSEO from '../../utils/useSEO';
import RedesignShell from './RedesignShell';
import RedesignPreviewNoticeModal from './RedesignPreviewNoticeModal';
import { REDESIGN_ROUTES } from './redesignRoutes';
import './RedesignWorkspace.css';
import './RedesignEditors.css';

const COURSES = ['BCA', 'DCA', 'PGDCA'];
const PROGRAMMING_LANGUAGES = ['C', 'C#', 'C++', 'Java', 'Python'];

const normalizeSolutions = (book) => {
  if (Array.isArray(book?.programmingSolutions) && book.programmingSolutions.length > 0) {
    return book.programmingSolutions;
  }
  if (book?.programmingSolution && Object.keys(book.programmingSolution).length > 0) {
    return [{ ...book.programmingSolution, id: 'legacy' }];
  }
  return [];
};

const LineNumberedEditor = ({
  id,
  value,
  onChange,
  placeholder,
  compact = false,
}) => {
  const gutterRef = useRef(null);
  const lineCount = Math.max(String(value || '').split('\n').length, 1);

  const handleKeyDown = (event) => {
    if (event.key !== 'Tab') return;
    event.preventDefault();
    const { selectionStart, selectionEnd, value: currentValue } = event.target;
    const updated = `${currentValue.slice(0, selectionStart)}\t${currentValue.slice(selectionEnd)}`;
    onChange(updated);
    requestAnimationFrame(() => {
      event.target.selectionStart = selectionStart + 1;
      event.target.selectionEnd = selectionStart + 1;
    });
  };

  const handleScroll = (event) => {
    if (gutterRef.current) {
      gutterRef.current.scrollTop = event.currentTarget.scrollTop;
    }
  };

  return (
    <div className={`ef-line-editor${compact ? ' ef-line-editor-io' : ''}`}>
      <div className="ef-line-editor-gutter" ref={gutterRef} aria-hidden="true">
        {Array.from({ length: lineCount }, (_, index) => (
          <span key={index}>{index + 1}</span>
        ))}
      </div>
      <textarea
        id={id}
        className="ef-line-editor-input"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={handleKeyDown}
        onScroll={handleScroll}
        wrap="off"
        placeholder={placeholder}
        spellCheck="false"
      />
    </div>
  );
};

const RedesignAddProgrammingSolution = () => {
  const navigate = useNavigate();
  const { bookId, solutionId } = useParams();
  const { books, loading } = useBooks();
  const isEditing = Boolean(bookId && solutionId);

  useSEO({
    title: `${isEditing ? 'Edit Programming Solution' : 'Add Programming Solution'} — ExamFobiya 3.0 Preview`,
    description: 'Testing Lab visual redesign preview of the Programming Solution editor (read-only).',
    path: isEditing
      ? REDESIGN_ROUTES.editProgrammingSolution(bookId, solutionId)
      : REDESIGN_ROUTES.addProgrammingSolution,
    noindex: true,
    nofollow: true,
  });

  const [selectedCourse, setSelectedCourse] = useState('');
  const [selectedBookId, setSelectedBookId] = useState('');
  const [solutionTitle, setSolutionTitle] = useState('');
  const [solutionLanguage, setSolutionLanguage] = useState('');
  const [solutionDescription, setSolutionDescription] = useState('');
  const [solutionInput, setSolutionInput] = useState('');
  const [solutionCode, setSolutionCode] = useState('');
  const [solutionOutput, setSolutionOutput] = useState('');
  const [showKatexHelp, setShowKatexHelp] = useState(false);
  const [noticeOpen, setNoticeOpen] = useState(false);

  const availableCourses = useMemo(() => {
    const allCourses = new Set(books.filter((item) => item.category).map((item) => item.category));
    return COURSES.filter((course) => allCourses.has(course));
  }, [books]);

  const courseBooks = useMemo(() => {
    if (!selectedCourse) return [];
    return books
      .filter((item) => item.category === selectedCourse)
      .sort((a, b) => (a.title || '').localeCompare(b.title || ''));
  }, [books, selectedCourse]);

  useEffect(() => {
    if (!isEditing || loading) return;
    const selectedBook = books.find((item) => item.id?.toString() === bookId.toString());
    if (!selectedBook) return;
    const existingSolution = normalizeSolutions(selectedBook).find((s) => s.id === solutionId);
    if (!existingSolution) return;

    setSelectedCourse(selectedBook.category || '');
    setSelectedBookId(selectedBook.id);
    setSolutionTitle(existingSolution.title || '');
    setSolutionLanguage(existingSolution.language || '');
    setSolutionDescription(existingSolution.description || '');
    setSolutionInput(existingSolution.input || '');
    setSolutionCode(existingSolution.code || '');
    setSolutionOutput(existingSolution.output || '');
  }, [books, bookId, solutionId, isEditing, loading]);

  const legacyTargetPath = isEditing
    ? `/edit-programming-solution/${bookId}/${solutionId}`
    : '/add-programming-solution';

  const handleCourseChange = (event) => {
    setSelectedCourse(event.target.value);
    setSelectedBookId('');
    setSolutionTitle('');
    setSolutionLanguage('');
    setSolutionDescription('');
    setSolutionInput('');
    setSolutionCode('');
    setSolutionOutput('');
  };

  const handleBookChange = (event) => {
    const nextBookId = event.target.value;
    setSelectedBookId(nextBookId);
    if (!isEditing) {
      setSolutionTitle('');
      setSolutionLanguage('');
      setSolutionDescription('');
      setSolutionInput('');
      setSolutionCode('');
      setSolutionOutput('');
    }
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
                <span className="ef-ws-kicker">Code Management</span>
                <span className="ef-pill ef-pill-highlight">Design Preview Only</span>
              </div>
              <h1 className="ef-editor-title">
                {isEditing ? 'Edit Programming Solution' : 'Add Programming Solution'}
              </h1>
              <p className="ef-editor-subtitle">
                {isEditing
                  ? 'Update the selected subject solution.'
                  : 'Select a course and subject, then add the text-based code solution.'}
              </p>
            </div>
            <Link to={REDESIGN_ROUTES.programmingSolutions} className="ef-btn ef-btn-outline ef-btn-sm">
              Back to Code Solutions
            </Link>
          </header>

          <div className="ef-editor-readonly-banner">
            <span>
              <strong>Read-only preview:</strong> Saving solutions is disabled in Examfobiya 3.0 preview.
            </span>
            <Link to={legacyTargetPath} className="ef-inline-link">
              Open in Examfobiya 2.0
            </Link>
          </div>

          <div className="ef-editor-card">
            <form className="ef-editor-form" onSubmit={handleSubmit} noValidate>
              <section className="ef-editor-section">
                <h2 className="ef-editor-section-title">Subject &amp; Solution Metadata</h2>
                <div className="ef-editor-grid-2">
                  <div className="ef-editor-field">
                    <label className="ef-editor-label" htmlFor="ef-sol-course">
                      <span>Course</span>
                      <span className="ef-editor-req">*</span>
                    </label>
                    <select
                      id="ef-sol-course"
                      className="ef-editor-select"
                      value={selectedCourse}
                      onChange={handleCourseChange}
                      disabled={isEditing}
                    >
                      <option value="">Select Course</option>
                      {availableCourses.map((course) => (
                        <option key={course} value={course}>{course}</option>
                      ))}
                    </select>
                  </div>

                  <div className="ef-editor-field">
                    <label className="ef-editor-label" htmlFor="ef-sol-book">
                      <span>Subject</span>
                      <span className="ef-editor-req">*</span>
                    </label>
                    <select
                      id="ef-sol-book"
                      className="ef-editor-select"
                      value={selectedBookId}
                      onChange={handleBookChange}
                      disabled={!selectedCourse || isEditing}
                    >
                      <option value="">Select Subject</option>
                      {courseBooks.map((courseBook) => (
                        <option key={courseBook.id} value={courseBook.id}>
                          {courseBook.title}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {selectedCourse && courseBooks.length === 0 && (
                  <p className="ef-editor-hint">
                    No subjects found in this course. Add books under this course first.
                  </p>
                )}

                <div className="ef-editor-grid-2">
                  <div className="ef-editor-field">
                    <label className="ef-editor-label" htmlFor="ef-sol-title">
                      <span>Solution Title</span>
                      <span className="ef-editor-req">*</span>
                    </label>
                    <input
                      id="ef-sol-title"
                      type="text"
                      className="ef-editor-input"
                      value={solutionTitle}
                      onChange={(event) => setSolutionTitle(event.target.value)}
                      placeholder="Example: Check Prime Number"
                    />
                  </div>

                  <div className="ef-editor-field">
                    <label className="ef-editor-label" htmlFor="ef-sol-language">
                      <span>Programming Language</span>
                      <span className="ef-editor-req">*</span>
                    </label>
                    <select
                      id="ef-sol-language"
                      className="ef-editor-select"
                      value={solutionLanguage}
                      onChange={(event) => setSolutionLanguage(event.target.value)}
                    >
                      <option value="">Select Language</option>
                      {PROGRAMMING_LANGUAGES.map((language) => (
                        <option key={language} value={language}>{language}</option>
                      ))}
                    </select>
                  </div>
                </div>
              </section>

              <section className="ef-editor-section">
                <div className="ef-editor-field">
                  <div className="ef-editor-label">
                    <label htmlFor="ef-sol-description">Description</label>
                    <button
                      type="button"
                      className="ef-katex-info-btn"
                      onClick={() => setShowKatexHelp((visible) => !visible)}
                      aria-label="How to format KaTeX formulas"
                      aria-expanded={showKatexHelp}
                      title="How to format KaTeX formulas"
                    >
                      i
                    </button>
                  </div>

                  {showKatexHelp && (
                    <div className="ef-katex-help-box" role="note">
                      <strong>KaTeX formatting tutorial</strong>
                      <span><code>$...$</code> renders an inline formula within a sentence. Example: <code>$x^2$</code> renders x².</span>
                      <span><code>$$...$$</code> renders a larger formula on its own line. Example: <code>$$2\pi r^2$$</code> renders 2πr².</span>
                      <span><code>^</code> creates a superscript. Write <code>x^2</code> for x².</span>
                      <span><code>_</code> creates a subscript. Write <code>x_1</code> for x₁.</span>
                      <span><code>&#123;...&#125;</code> groups multiple characters. Write <code>x&#94;&#123;10&#125;</code> for x¹⁰ and <code>x_&#123;ij&#125;</code> for xᵢⱼ.</span>
                      <span>Commands begin with a backslash: <code>\pi</code> gives π, <code>\times</code> gives ×, <code>\sqrt&#123;x&#125;</code> gives √x, and <code>\frac&#123;a&#125;&#123;b&#125;</code> gives a fraction.</span>
                      <span>For a complete example, write <code>$$A = \pi r^2$$</code> to display the area of a circle.</span>
                    </div>
                  )}

                  <textarea
                    id="ef-sol-description"
                    className="ef-editor-textarea"
                    rows={5}
                    value={solutionDescription}
                    onChange={(event) => setSolutionDescription(event.target.value)}
                    placeholder="Write a short explanation for this solution."
                  />

                  <div className="ef-desc-preview-box">
                    <span className="ef-desc-preview-label">Preview</span>
                    {solutionDescription.trim() ? (
                      <DescriptionWithMath description={solutionDescription} />
                    ) : (
                      <span className="ef-desc-preview-empty">
                        Your formatted description will appear here.
                      </span>
                    )}
                  </div>
                </div>
              </section>

              <section className="ef-editor-section">
                <h2 className="ef-editor-section-title">Code &amp; Sample I/O</h2>

                <div className="ef-editor-field">
                  <label className="ef-editor-label" htmlFor="ef-sol-input">Input</label>
                  <LineNumberedEditor
                    id="ef-sol-input"
                    value={solutionInput}
                    onChange={setSolutionInput}
                    placeholder="Enter sample input (optional) ..."
                    compact
                  />
                </div>

                <div className="ef-editor-field">
                  <label className="ef-editor-label" htmlFor="ef-sol-code">
                    <span>Solution Code</span>
                    <span className="ef-editor-req">*</span>
                  </label>
                  <LineNumberedEditor
                    id="ef-sol-code"
                    value={solutionCode}
                    onChange={setSolutionCode}
                    placeholder="Write/paste your code here ..."
                  />
                </div>

                <div className="ef-editor-field">
                  <label className="ef-editor-label" htmlFor="ef-sol-output">Output</label>
                  <LineNumberedEditor
                    id="ef-sol-output"
                    value={solutionOutput}
                    onChange={setSolutionOutput}
                    placeholder="Enter expected output (optional) ..."
                    compact
                  />
                </div>
              </section>

              <div className="ef-editor-actions">
                <button
                  type="button"
                  className="ef-btn ef-btn-outline"
                  onClick={() => navigate(REDESIGN_ROUTES.programmingSolutions)}
                >
                  Cancel
                </button>
                <button type="submit" className="ef-btn ef-btn-primary">
                  Save Solution
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>

      <RedesignPreviewNoticeModal
        isOpen={noticeOpen}
        onClose={() => setNoticeOpen(false)}
        targetPath={legacyTargetPath}
      />
    </RedesignShell>
  );
};

export default RedesignAddProgrammingSolution;
