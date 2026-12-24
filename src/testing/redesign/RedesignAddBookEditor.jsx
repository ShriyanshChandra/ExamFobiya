import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { useBooks } from '../../context/BookContext';
import { extractTextFromFile, formatToTopics } from '../../utils/documentUtils';
import MissingImageFallback from '../../components/MissingImageFallback';
import { isMissingImageUrl } from '../../utils/imageUtils';
import useSEO from '../../utils/useSEO';
import RedesignShell from './RedesignShell';
import RedesignPreviewNoticeModal from './RedesignPreviewNoticeModal';
import { REDESIGN_ROUTES } from './redesignRoutes';
import './RedesignWorkspace.css';
import './RedesignEditors.css';

const decodeHtmlForNotepad = (value) => {
  if (!value) return '';
  if (Array.isArray(value)) return value.join('\n');

  const text = String(value);
  const hasHtmlSyntax = /<[a-z][\s\S]*>/i.test(text) || /&[a-z0-9#]+;/i.test(text);
  if (!hasHtmlSyntax) return text;

  const withLineBreaks = text
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|li|h[1-6]|tr)>/gi, '\n')
    .replace(/<li[^>]*>/gi, '- ');

  if (typeof window === 'undefined' || typeof window.DOMParser === 'undefined') {
    return withLineBreaks
      .replace(/<[^>]+>/g, '')
      .replace(/&nbsp;/gi, ' ')
      .replace(/&amp;/gi, '&')
      .replace(/&lt;/gi, '<')
      .replace(/&gt;/gi, '>')
      .replace(/\u00a0/g, ' ')
      .replace(/\n{3,}/g, '\n\n')
      .trim();
  }

  const parsed = new window.DOMParser().parseFromString(withLineBreaks, 'text/html');
  return parsed.body.textContent
    .replace(/\u00a0/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
};

const getSyllabusLineCount = (value) => String(value || '').split('\n').length;

const normalizeSyllabusPageNumbers = (pageNumbers, lineCount) => {
  let safePageNumbers = [];
  if (Array.isArray(pageNumbers)) {
    safePageNumbers = pageNumbers;
  } else if (pageNumbers && typeof pageNumbers === 'object') {
    safePageNumbers = Object.keys(pageNumbers)
      .sort((a, b) => Number(a) - Number(b))
      .map((key) => pageNumbers[key]);
  }

  return Array.from({ length: lineCount }, (_, index) => {
    const pageNumber = safePageNumbers[index];
    if (pageNumber === undefined || pageNumber === null) return '';
    const normalizedPageNumber = String(pageNumber).trim();
    return normalizedPageNumber.toLowerCase() === 'pg' ? '' : normalizedPageNumber;
  });
};

const getStoredSyllabusPageNumbers = (book) =>
  book?.syllabusPageNumbers || book?.syllabusPages || book?.pageNumbers || book?.pages || [];

const countVisiblePageNumbers = (pageNumbers) =>
  normalizeSyllabusPageNumbers(
    pageNumbers,
    Array.isArray(pageNumbers) ? pageNumbers.length : Object.keys(pageNumbers || {}).length
  ).filter((p) => p.trim()).length;

const pickBestBookForEdit = (routeStateBook, contextBook, id) => {
  const matchingRouteStateBook = routeStateBook?.id?.toString() === id ? routeStateBook : null;
  if (!matchingRouteStateBook) return contextBook;
  if (!contextBook) return matchingRouteStateBook;

  const routePageCount = countVisiblePageNumbers(getStoredSyllabusPageNumbers(matchingRouteStateBook));
  const contextPageCount = countVisiblePageNumbers(getStoredSyllabusPageNumbers(contextBook));
  return contextPageCount > routePageCount ? contextBook : matchingRouteStateBook;
};

const splitSyllabusContentsAndPages = (value, pageNumbers = []) => {
  const lines = String(value || '').split('\n');
  const normalizedPages = normalizeSyllabusPageNumbers(pageNumbers, lines.length);
  const extractedPages = [...normalizedPages];

  const cleanedLines = lines.map((line, index) => {
    const match = line.match(
      /^(.*?)(?:\s*[.\u00b7\u2022\u2023\u2024\u2027\u2026\u2219\u22c5\u25cf\u30fb\ufe52\uff0e]{2,}\s*)([a-zA-Z]?\d+(?:[-–]\d+)?[a-zA-Z]?)\s*$/
    );
    if (!match) return line;
    if (!String(extractedPages[index] || '').trim()) {
      extractedPages[index] = match[2].trim();
    }
    return match[1].trimEnd();
  });

  return {
    contents: cleanedLines.join('\n'),
    pageNumbers: extractedPages,
  };
};

const convertToDirectLink = (url) => {
  if (!url) return '';
  let id = null;
  if (url.includes('drive.google.com/file/d/')) {
    const match = url.match(/file\/d\/([-a-zA-Z0-9_]+)/);
    if (match) id = match[1];
  } else if (url.includes('id=')) {
    const match = url.match(/id=([-a-zA-Z0-9_]+)/);
    if (match) id = match[1];
  }
  if (id) {
    return `https://drive.google.com/thumbnail?id=${id}&sz=w800`;
  }
  return url;
};

const RedesignAddBook = () => {
  const { books, loading: booksLoading } = useBooks();
  const navigate = useNavigate();
  const location = useLocation();
  const { id } = useParams();
  const isEditMode = Boolean(id);

  useSEO({
    title: `${isEditMode ? 'Edit Book' : 'Add New Book'} — ExamFobiya 3.0 Preview`,
    description: 'Testing Lab visual redesign preview of the Add/Edit Book form (read-only).',
    path: isEditMode ? REDESIGN_ROUTES.editBook(id) : REDESIGN_ROUTES.addBook,
    noindex: true,
    nofollow: true,
  });

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('');
  const [semester, setSemester] = useState('');
  const [sections, setSections] = useState([]);
  const [sectionOrders, setSectionOrders] = useState({});
  const [image, setImage] = useState(null);
  const [imageUrlInput, setImageUrlInput] = useState('');
  const [previewFailed, setPreviewFailed] = useState(false);
  const [syllabus, setSyllabus] = useState({ contents: '', pageNumbers: [''] });
  const [entryMode, setEntryMode] = useState('pdf');
  const [extracting, setExtracting] = useState(false);
  const [extractError, setExtractError] = useState('');
  const [notFound, setNotFound] = useState(false);
  const [noticeOpen, setNoticeOpen] = useState(false);
  const [editBookObj, setEditBookObj] = useState(null);

  const syllabusPageGutterRef = useRef(null);
  const syllabusPageInputRefs = useRef([]);

  useEffect(() => {
    setPreviewFailed(false);
  }, [image]);

  useEffect(() => {
    if (!isEditMode || booksLoading) return;

    const routeStateBook = location.state?.book;
    const contextBook = books.find((b) => b.id?.toString() === id);
    const bookToEdit = pickBestBookForEdit(routeStateBook, contextBook, id);

    if (!bookToEdit) {
      setNotFound(true);
      return;
    }

    setNotFound(false);
    setEditBookObj(bookToEdit);
    setTitle(bookToEdit.title || '');
    setCategory(bookToEdit.category || '');
    setSemester(bookToEdit.semester || '');

    let loadedSections = [];
    if (bookToEdit.sections) {
      loadedSections = [...bookToEdit.sections];
    } else if (bookToEdit.section) {
      loadedSections = [bookToEdit.section];
    }
    loadedSections = loadedSections.map((s) => {
      if (s === 'BCA Books') return 'BCA Spotlight';
      if (s === 'DCA Books') return 'DCA Spotlight';
      if (s === 'PGDCA Books') return 'PGDCA Spotlight';
      return s;
    });
    setSections([...new Set(loadedSections)]);
    setSectionOrders(bookToEdit.sectionOrders || {});
    setImage(bookToEdit.image || null);
    setImageUrlInput(bookToEdit.image || '');
    setSyllabus(
      splitSyllabusContentsAndPages(
        decodeHtmlForNotepad(bookToEdit.contents),
        getStoredSyllabusPageNumbers(bookToEdit)
      )
    );
    setEntryMode('manual');
  }, [id, books, booksLoading, isEditMode, location.state]);

  const legacyTargetPath = isEditMode ? `/edit-book/${id}` : '/add-book';
  const legacyTargetState = isEditMode && editBookObj ? { book: editBookObj } : undefined;

  const handleUrlChange = (event) => {
    const val = event.target.value;
    setImageUrlInput(val);
    setImage(convertToDirectLink(val));
  };

  const handleFileChange = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setExtracting(true);
    setExtractError('');
    try {
      const text = await extractTextFromFile(file);
      const formatted = formatToTopics(text);
      setSyllabus(splitSyllabusContentsAndPages(formatted));
    } catch {
      setExtractError('Failed to extract text from file.');
    } finally {
      setExtracting(false);
    }
  };

  const handleSectionChange = (event) => {
    const { value, checked } = event.target;
    setSections((prev) => (checked ? [...prev, value] : prev.filter((s) => s !== value)));
    setSectionOrders((prev) => {
      if (!checked) {
        const next = { ...prev };
        delete next[value];
        return next;
      }
      const next = { ...prev };
      if (!next[value]) next[value] = 1;
      return next;
    });
  };

  const handleSyllabusKeyDown = (event) => {
    if (event.key !== 'Tab') return;
    event.preventDefault();
    const { selectionStart, selectionEnd, value } = event.target;
    const updatedContents = `${value.slice(0, selectionStart)}\t${value.slice(selectionEnd)}`;
    setSyllabus((prev) => ({
      contents: updatedContents,
      pageNumbers: normalizeSyllabusPageNumbers(prev.pageNumbers, getSyllabusLineCount(updatedContents)),
    }));
    requestAnimationFrame(() => {
      event.target.selectionStart = selectionStart + 1;
      event.target.selectionEnd = selectionStart + 1;
    });
  };

  const handleSyllabusChange = (event) => {
    setSyllabus(splitSyllabusContentsAndPages(event.target.value, syllabus.pageNumbers));
  };

  const handleSyllabusPageNumberChange = (lineIndex, value) => {
    setSyllabus((prev) => {
      const next = normalizeSyllabusPageNumbers(prev.pageNumbers, getSyllabusLineCount(prev.contents));
      next[lineIndex] = value;
      return { ...prev, pageNumbers: next };
    });
  };

  const handleSyllabusPageNumberKeyDown = (event, lineIndex) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      const target = syllabusPageInputRefs.current[Math.min(lineIndex + 1, visibleSyllabusPageNumbers.length - 1)];
      if (target) {
        target.focus();
        target.select();
      }
    }
    if (event.key === 'ArrowUp') {
      event.preventDefault();
      const target = syllabusPageInputRefs.current[Math.max(lineIndex - 1, 0)];
      if (target) {
        target.focus();
        target.select();
      }
    }
  };

  const handleSyllabusScroll = (event) => {
    if (syllabusPageGutterRef.current) {
      syllabusPageGutterRef.current.scrollTop = event.currentTarget.scrollTop;
    }
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    setNoticeOpen(true);
  };

  const getRelevantBooks = (value) => {
    if (value === 'BCA Spotlight') return books.filter((b) => b.category === 'BCA');
    if (value === 'DCA Spotlight') return books.filter((b) => b.category === 'DCA');
    if (value === 'PGDCA Spotlight') return books.filter((b) => b.category === 'PGDCA');
    return books;
  };

  const renderSectionCheckbox = (value, label, disabled = false) => {
    const isChecked = disabled || sections.includes(value);
    const relevantBooks = getRelevantBooks(value);
    const currentBookInList = isEditMode ? relevantBooks.some((b) => b.id?.toString() === id) : false;
    const maxOrder = Math.max(1, currentBookInList ? relevantBooks.length : relevantBooks.length + 1);
    const options = Array.from({ length: maxOrder }, (_, i) => i + 1);

    return (
      <div className={`ef-editor-checkbox-card${isChecked ? ' is-checked' : ''}`} key={value}>
        <label className="ef-editor-checkbox-label">
          <input
            type="checkbox"
            value={value}
            checked={isChecked}
            onChange={disabled ? undefined : handleSectionChange}
            disabled={disabled}
          />
          <span>{label}</span>
        </label>
        {isChecked && !disabled && (
          <div className="ef-editor-order-wrap">
            <span>Order:</span>
            <select
              className="ef-editor-order-select"
              value={sectionOrders[value] || ''}
              onChange={(event) =>
                setSectionOrders((prev) => ({ ...prev, [value]: Number(event.target.value) }))
              }
              aria-label={`Order for ${label}`}
            >
              <option value="" disabled>Order</option>
              {options.map((num) => (
                <option key={num} value={num}>{num}</option>
              ))}
            </select>
          </div>
        )}
      </div>
    );
  };

  const syllabusLineCount = getSyllabusLineCount(syllabus.contents);
  const visibleSyllabusPageNumbers = normalizeSyllabusPageNumbers(syllabus.pageNumbers, syllabusLineCount);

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
              <h1 className="ef-editor-title">{isEditMode ? 'Edit Book' : 'Add New Book'}</h1>
              <p className="ef-editor-subtitle">
                {isEditMode
                  ? 'Preview the redesigned book editor layout for Examfobiya 3.0.'
                  : 'Preview the redesigned textbook publishing form for Examfobiya 3.0.'}
              </p>
            </div>
            <Link to={REDESIGN_ROUTES.books} className="ef-btn ef-btn-outline ef-btn-sm">
              Back to Books
            </Link>
          </header>

          <div className="ef-editor-readonly-banner">
            <span>
              <strong>Read-only preview:</strong> Saving changes is disabled in Examfobiya 3.0 preview.
            </span>
            <Link to={legacyTargetPath} state={legacyTargetState} className="ef-inline-link">
              Open in Examfobiya 2.0
            </Link>
          </div>

          {notFound ? (
            <div className="ef-notice-card">
              <p>This book could not be found.</p>
              <Link to={REDESIGN_ROUTES.books} className="ef-btn ef-btn-outline ef-btn-sm">
                Back to Books
              </Link>
            </div>
          ) : (
            <div className="ef-editor-card">
              <form className="ef-editor-form" onSubmit={handleSubmit} noValidate>
                <section className="ef-editor-section">
                  <h2 className="ef-editor-section-title">Book Details</h2>
                  <div className="ef-editor-grid-2">
                    <div className="ef-editor-field">
                      <label className="ef-editor-label" htmlFor="ef-book-title">
                        <span>Title</span>
                        <span className="ef-editor-req">*</span>
                      </label>
                      <input
                        id="ef-book-title"
                        type="text"
                        className="ef-editor-input"
                        value={title}
                        onChange={(event) => setTitle(event.target.value)}
                        placeholder="e.g. Data Structures in C"
                      />
                    </div>

                    <div className="ef-editor-field">
                      <label className="ef-editor-label" htmlFor="ef-book-category">
                        <span>Course Category</span>
                        <span className="ef-editor-req">*</span>
                      </label>
                      <select
                        id="ef-book-category"
                        className="ef-editor-select"
                        value={category}
                        onChange={(event) => setCategory(event.target.value)}
                      >
                        <option value="">Select Category</option>
                        <option value="BCA">BCA</option>
                        <option value="DCA">DCA</option>
                        <option value="PGDCA">PGDCA</option>
                      </select>
                    </div>
                  </div>

                  {category === 'BCA' && (
                    <div className="ef-editor-field" style={{ maxWidth: '22rem' }}>
                      <label className="ef-editor-label" htmlFor="ef-book-semester">
                        <span>Semester</span>
                        <span className="ef-editor-req">*</span>
                      </label>
                      <select
                        id="ef-book-semester"
                        className="ef-editor-select"
                        value={semester}
                        onChange={(event) => setSemester(event.target.value)}
                      >
                        <option value="">Select Semester</option>
                        <option value="BCA 1st Semester">1st Semester</option>
                        <option value="BCA 2nd Semester">2nd Semester</option>
                        <option value="BCA 3rd Semester">3rd Semester</option>
                        <option value="BCA 4th Semester">4th Semester</option>
                        <option value="BCA 5th Semester">5th Semester</option>
                        <option value="BCA 6th Semester">6th Semester</option>
                        <option value="BCA 7th Semester">7th Semester</option>
                        <option value="BCA 8th Semester">8th Semester</option>
                      </select>
                    </div>
                  )}
                </section>

                <section className="ef-editor-section">
                  <h2 className="ef-editor-section-title">Sections &amp; Placement</h2>
                  <div className="ef-editor-checkbox-grid">
                    {renderSectionCheckbox('General Books', 'General Books (Always Included)', true)}
                    {renderSectionCheckbox('Best Seller', 'Best Seller')}
                    {renderSectionCheckbox('New Arrivals', 'New Arrivals')}
                    {category === 'BCA' && renderSectionCheckbox('BCA Spotlight', 'BCA Spotlight')}
                    {category === 'DCA' && renderSectionCheckbox('DCA Spotlight', 'DCA Spotlight')}
                    {category === 'PGDCA' && renderSectionCheckbox('PGDCA Spotlight', 'PGDCA Spotlight')}
                  </div>
                </section>

                <section className="ef-editor-section">
                  <h2 className="ef-editor-section-title">Cover Image</h2>
                  <div className="ef-editor-cover-grid">
                    <div className="ef-editor-field">
                      <label className="ef-editor-label" htmlFor="ef-book-cover-url">
                        Cover Image URL (Optional - Paste Drive Link)
                      </label>
                      <input
                        id="ef-book-cover-url"
                        type="text"
                        className="ef-editor-input"
                        placeholder="https://drive.google.com/file/d/..."
                        value={imageUrlInput}
                        onChange={handleUrlChange}
                      />
                      <p className="ef-editor-hint">
                        Optional. Supports JPEG, PNG, direct links, and Google Drive sharing links.
                      </p>
                    </div>

                    <div className="ef-editor-field">
                      <span className="ef-editor-label">Cover Preview</span>
                      <div className="ef-editor-cover-box">
                        {image && !isMissingImageUrl(image) && !previewFailed ? (
                          <img
                            src={image}
                            alt={title ? `Cover preview for ${title}` : 'Book cover preview'}
                            className="ef-editor-cover-img"
                            referrerPolicy="no-referrer"
                            onError={() => setPreviewFailed(true)}
                          />
                        ) : (
                          <MissingImageFallback
                            label={title ? `No cover selected for ${title}` : 'No cover selected'}
                            className="ef-editor-cover-fallback"
                            compact
                            caption="No cover selected"
                          />
                        )}
                      </div>
                    </div>
                  </div>
                </section>

                <section className="ef-editor-section">
                  <div className="ef-editor-section-head">
                    <h2 className="ef-editor-section-title">Syllabus &amp; Table of Contents</h2>
                    <div className="ef-editor-mode-tabs" role="tablist" aria-label="Content Entry Mode">
                      <button
                        type="button"
                        role="tab"
                        aria-selected={entryMode === 'pdf'}
                        className={`ef-editor-mode-btn${entryMode === 'pdf' ? ' is-active' : ''}`}
                        onClick={() => setEntryMode('pdf')}
                      >
                        Upload PDF / DOCX
                      </button>
                      <button
                        type="button"
                        role="tab"
                        aria-selected={entryMode === 'manual'}
                        className={`ef-editor-mode-btn${entryMode === 'manual' ? ' is-active' : ''}`}
                        onClick={() => setEntryMode('manual')}
                      >
                        Manual Entry
                      </button>
                    </div>
                  </div>

                  {entryMode === 'pdf' ? (
                    <div className="ef-editor-file-box">
                      <label className="ef-editor-label" htmlFor="ef-book-toc-file">
                        Table of Content (PDF / DOCX)
                      </label>
                      <p className="ef-editor-hint">Upload file to extract topics automatically</p>
                      <input
                        id="ef-book-toc-file"
                        type="file"
                        accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                        onChange={handleFileChange}
                      />
                      {extracting && <span className="ef-editor-hint">Extracting text...</span>}
                      {extractError && <div className="ef-alert ef-alert-error">{extractError}</div>}
                    </div>
                  ) : (
                    <p className="ef-editor-hint">Enter topics line by line in the below section</p>
                  )}

                  <div className="ef-editor-field">
                    <div className="ef-syllabus-header-row">
                      <label htmlFor="ef-book-syllabus">
                        {entryMode === 'pdf' ? 'Extracted Contents:' : 'Enter Topics:'}
                      </label>
                      <span>Page no.:</span>
                    </div>
                    <div className="ef-syllabus-editor-shell">
                      <textarea
                        id="ef-book-syllabus"
                        className="ef-syllabus-notepad"
                        value={syllabus.contents}
                        onChange={handleSyllabusChange}
                        onKeyDown={handleSyllabusKeyDown}
                        onScroll={handleSyllabusScroll}
                        placeholder={
                          entryMode === 'pdf'
                            ? 'Topics will appear here...'
                            : 'Paste your topics here (formatting will be preserved)...'
                        }
                        spellCheck="true"
                        wrap="off"
                      />
                      <div
                        className="ef-syllabus-page-gutter"
                        ref={syllabusPageGutterRef}
                        aria-label="Editable syllabus page numbers"
                      >
                        {visibleSyllabusPageNumbers.map((pageNumber, index) => (
                          <div className="ef-syllabus-page-row" key={`syllabus-page-${index}`}>
                            <input
                              type="text"
                              inputMode="numeric"
                              className="ef-syllabus-page-input"
                              value={pageNumber}
                              ref={(element) => {
                                syllabusPageInputRefs.current[index] = element;
                              }}
                              onChange={(event) => handleSyllabusPageNumberChange(index, event.target.value)}
                              onKeyDown={(event) => handleSyllabusPageNumberKeyDown(event, index)}
                              placeholder="Pg"
                              aria-label={`Page number for syllabus line ${index + 1}`}
                            />
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </section>

                <div className="ef-editor-actions">
                  <button
                    type="button"
                    className="ef-btn ef-btn-outline"
                    onClick={() => navigate(REDESIGN_ROUTES.books)}
                  >
                    Cancel
                  </button>
                  <button type="submit" className="ef-btn ef-btn-primary">
                    {isEditMode ? 'Update Book' : 'Add Book'}
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>
      </div>

      <RedesignPreviewNoticeModal
        isOpen={noticeOpen}
        onClose={() => setNoticeOpen(false)}
        targetPath={legacyTargetPath}
        targetState={legacyTargetState}
      />
    </RedesignShell>
  );
};

export default RedesignAddBook;
