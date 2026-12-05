import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useBooks } from '../context/BookContext';
import { useQuestions } from '../context/QuestionContext';
import SolvedPyqCard from '../components/SolvedPyqCard';
import SolvedPyqContent, {
  hasSolvedPyqImageTags,
  stripSolvedPyqImageTags
} from '../components/SolvedPyqContent';
import ConfirmationModal from '../components/ConfirmationModal';
import Loader from '../components/Loader';
import { isAdminUser } from '../services/AnalyticsService';
import { useProtectedCopyBlock } from '../utils/contentProtection';
import { convertDevLysToUnicode } from '../utils/devlysConverter';
import {
  extractSolvedPyqYears,
  formatSolvedPyqYears,
  sortYearsDescending
} from '../utils/solvedPyqUtils';
import useSEO from '../utils/useSEO';
import './ProgrammingSolutions.css';
import './SolvedPyqs.css';

const DEFAULT_COURSE_TABS = ['BCA', 'DCA', 'PGDCA'];
const CURRENT_YEAR = new Date().getFullYear();
const PYQ_YEAR_OPTIONS = Array.from({ length: 16 }, (_, index) => String(CURRENT_YEAR - index));
const INITIAL_RESULTS_COUNT = 7;
const RESULTS_BATCH_SIZE = 10;

const EMPTY_FORM = {
  course: '',
  subject: '',
  years: [],
  question: '',
  solution: ''
};

const SolvedPyqs = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const isAdmin = isAdminUser(user);
  useProtectedCopyBlock(Boolean(user) && !isAdmin);
  const { books, loading: booksLoading } = useBooks();
  const {
    questionPdfs,
    solvedPyqs,
    solvedPyqsLoading,
    addSolvedPyq,
    updateSolvedPyq,
    deleteSolvedPyq
  } = useQuestions({ subscribePdfs: isAdmin });

  useSEO({
    title: "Solved PYQ's for BCA, DCA & PGDCA",
    description: "Browse and study text-based solved previous year questions (Solved PYQ's) for BCA, DCA, and PGDCA organized by course, subject, and year.",
    path: '/solved-pyqs'
  });

  const [selectedCourseTab, setSelectedCourseTab] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [filters, setFilters] = useState({
    course: '',
    year: '',
    subject: ''
  });
  const [visibleResultCount, setVisibleResultCount] = useState(INITIAL_RESULTS_COUNT);

  // Add / Edit modal state
  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [editingPyqId, setEditingPyqId] = useState(null);
  const [formState, setFormState] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const [helpField, setHelpField] = useState(null);
  const [selectionNotice, setSelectionNotice] = useState(null);
  const [converterText, setConverterText] = useState('');
  const [converterNotice, setConverterNotice] = useState('');
  const [converterCopied, setConverterCopied] = useState(false);
  const questionTextareaRef = useRef(null);
  const solutionTextareaRef = useRef(null);

  // Delete & Feedback state
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const showFeedback = (type, message) => {
    setFeedback({ type, message });
    window.setTimeout(() => {
      setFeedback((current) => (current?.message === message ? null : current));
    }, 5000);
  };

  // Support opening Edit directly when navigated from global Search
  useEffect(() => {
    const incomingEdit = location.state?.editPyq;
    if (incomingEdit && isAdmin) {
      openEditModal(incomingEdit);
      window.history.replaceState({}, document.title);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.state, isAdmin]);

  // Lock background page scroll while modal is open
  useEffect(() => {
    if (isFormModalOpen) {
      document.body.style.overflow = 'hidden';
      document.documentElement.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
      document.documentElement.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
      document.documentElement.style.overflow = '';
    };
  }, [isFormModalOpen]);

  // Close Add/Edit modal on Escape
  useEffect(() => {
    if (!isFormModalOpen) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === 'Escape' && !saving) {
        closeFormModal();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isFormModalOpen, saving]);

  const courseTabs = useMemo(() => {
    const extraCourses = Array.from(
      new Set(
        solvedPyqs
          .map((item) => item.course?.trim())
          .filter((course) => course && !DEFAULT_COURSE_TABS.includes(course))
      )
    ).sort((a, b) => a.localeCompare(b));

    return [...DEFAULT_COURSE_TABS, ...extraCourses];
  }, [solvedPyqs]);

  const uniqueCourses = useMemo(
    () => [...new Set(solvedPyqs.map((item) => item.course).filter(Boolean))].sort((a, b) => a.localeCompare(b)),
    [solvedPyqs]
  );

  const uniqueYears = useMemo(() => {
    const yearSet = new Set();
    solvedPyqs.forEach((item) => {
      extractSolvedPyqYears(item).forEach((year) => yearSet.add(year));
    });
    return sortYearsDescending([...yearSet]);
  }, [solvedPyqs]);

  const uniqueSubjects = useMemo(
    () => [...new Set(solvedPyqs.map((item) => item.subject).filter(Boolean))].sort((a, b) => a.localeCompare(b)),
    [solvedPyqs]
  );

  // Derive available courses and per-course subjects from Books + Question PDFs + existing Solved PYQ's
  const subjectsByCourse = useMemo(() => {
    const map = {};
    const addSubjectForCourse = (courseRaw, subjectRaw) => {
      const course = courseRaw?.trim();
      const subject = subjectRaw?.trim();
      if (!course || !subject) return;
      if (!map[course]) map[course] = new Set();
      map[course].add(subject);
    };

    books.forEach((book) => addSubjectForCourse(book.category, book.title));
    questionPdfs.forEach((pdf) => addSubjectForCourse(pdf.course, pdf.subject));
    solvedPyqs.forEach((pyq) => addSubjectForCourse(pyq.course, pyq.subject));

    return Object.fromEntries(
      Object.entries(map).map(([course, subjectSet]) => [
        course,
        [...subjectSet].sort((a, b) => a.localeCompare(b))
      ])
    );
  }, [books, questionPdfs, solvedPyqs]);

  const availableCourseOptions = useMemo(() => {
    const discovered = new Set(DEFAULT_COURSE_TABS);
    books.forEach((book) => {
      const category = book.category?.trim();
      if (category) discovered.add(category);
    });
    questionPdfs.forEach((pdf) => {
      const course = pdf.course?.trim();
      if (course) discovered.add(course);
    });
    solvedPyqs.forEach((item) => {
      const course = item.course?.trim();
      if (course) discovered.add(course);
    });
    if (formState.course?.trim()) {
      discovered.add(formState.course.trim());
    }

    const extraCourses = [...discovered]
      .filter((course) => !DEFAULT_COURSE_TABS.includes(course))
      .sort((a, b) => a.localeCompare(b));

    return [...DEFAULT_COURSE_TABS, ...extraCourses];
  }, [books, questionPdfs, solvedPyqs, formState.course]);

  const availableSubjectsForCourse = useMemo(() => {
    if (!formState.course) return [];
    const list = subjectsByCourse[formState.course] || [];
    const currentSubject = formState.subject?.trim();
    if (currentSubject && !list.includes(currentSubject)) {
      return [currentSubject, ...list].sort((a, b) => a.localeCompare(b));
    }
    return list;
  }, [formState.course, formState.subject, subjectsByCourse]);

  const availableYearOptions = useMemo(
    () => sortYearsDescending([...PYQ_YEAR_OPTIONS, ...formState.years]),
    [formState.years]
  );

  const filteredPyqs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    return solvedPyqs.filter((item) => {
      const itemYears = extractSolvedPyqYears(item);
      const matchesQuery = !q || (
        (item.question && stripSolvedPyqImageTags(item.question).toLowerCase().includes(q)) ||
        (item.solution && stripSolvedPyqImageTags(item.solution).toLowerCase().includes(q)) ||
        (item.subject && item.subject.toLowerCase().includes(q)) ||
        (item.course && item.course.toLowerCase().includes(q)) ||
        itemYears.some((year) => year.toLowerCase().includes(q))
      );

      const matchesCourseTab = !selectedCourseTab || item.course === selectedCourseTab;
      const matchesCourse = !filters.course || item.course === filters.course;
      const matchesYear = !filters.year || itemYears.includes(filters.year);
      const matchesSubject = !filters.subject || item.subject === filters.subject;

      return matchesQuery && matchesCourseTab && matchesCourse && matchesYear && matchesSubject;
    });
  }, [solvedPyqs, searchQuery, selectedCourseTab, filters]);

  // Reset pagination when filters or search change
  useEffect(() => {
    setVisibleResultCount(INITIAL_RESULTS_COUNT);
  }, [searchQuery, selectedCourseTab, filters]);

  const activeFilterCount = Object.values(filters).filter(Boolean).length;
  const visibleResults = filteredPyqs.slice(0, visibleResultCount);
  const remainingResults = Math.max(filteredPyqs.length - visibleResultCount, 0);

  const handleFilterChange = (key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
  };

  const clearFilters = () => {
    setFilters({ course: '', year: '', subject: '' });
    setSearchQuery('');
    setSelectedCourseTab('');
  };

  const resetModalHelpers = () => {
    setFormError('');
    setHelpField(null);
    setSelectionNotice(null);
    setConverterText('');
    setConverterNotice('');
    setConverterCopied(false);
  };

  const openAddModal = () => {
    setEditingPyqId(null);
    setFormState({
      ...EMPTY_FORM,
      course: selectedCourseTab || ''
    });
    resetModalHelpers();
    setIsFormModalOpen(true);
  };

  const openEditModal = (pyq) => {
    setEditingPyqId(pyq.id);
    setFormState({
      course: (pyq.course || '').trim(),
      subject: (pyq.subject || '').trim(),
      years: extractSolvedPyqYears(pyq),
      question: pyq.question || '',
      solution: pyq.solution || ''
    });
    resetModalHelpers();
    setIsFormModalOpen(true);
  };

  const closeFormModal = () => {
    if (saving) return;
    setIsFormModalOpen(false);
    setEditingPyqId(null);
    setFormState(EMPTY_FORM);
    resetModalHelpers();
  };

  const handleCourseSelectChange = (event) => {
    const nextCourse = event.target.value;
    const nextCourseSubjects = nextCourse ? (subjectsByCourse[nextCourse] || []) : [];
    setFormState((prev) => ({
      ...prev,
      course: nextCourse,
      subject: nextCourseSubjects.includes(prev.subject) ? prev.subject : ''
    }));
    if (formError) setFormError('');
  };

  const handleFormFieldChange = (field) => (event) => {
    const value = event.target.value;
    setFormState((prev) => ({ ...prev, [field]: value }));
    if (formError) setFormError('');
    if (selectionNotice?.field === field) setSelectionNotice(null);
  };

  const handleToggleYear = (yearValue) => {
    const year = String(yearValue || '').trim();
    if (!year) return;
    setFormState((prev) => {
      const exists = prev.years.includes(year);
      const nextYears = exists
        ? prev.years.filter((item) => item !== year)
        : sortYearsDescending([...prev.years, year]);
      return { ...prev, years: nextYears };
    });
    if (formError) setFormError('');
  };

  const handleClearYears = () => {
    setFormState((prev) => ({ ...prev, years: [] }));
    if (formError) setFormError('');
  };

  const handleConvertSelectedInField = (field, textareaRef) => {
    const textarea = textareaRef.current;
    if (!textarea) return;

    const start = textarea.selectionStart ?? 0;
    const end = textarea.selectionEnd ?? 0;

    if (start === end) {
      setSelectionNotice({
        field,
        message: 'Select DevLys 010 text inside this box first.'
      });
      textarea.focus();
      return;
    }

    const currentValue = String(formState[field] || '');
    const selectedText = currentValue.slice(start, end);
    const convertedText = convertDevLysToUnicode(selectedText);
    const nextValue = currentValue.slice(0, start) + convertedText + currentValue.slice(end);

    setFormState((prev) => ({ ...prev, [field]: nextValue }));
    setSelectionNotice(null);
    if (formError) setFormError('');

    window.requestAnimationFrame(() => {
      if (!textareaRef.current) return;
      textareaRef.current.focus();
      textareaRef.current.setSelectionRange(start, start + convertedText.length);
    });
  };

  const handleConvertConverterBox = () => {
    if (!converterText.trim()) {
      setConverterNotice('Paste DevLys 010 text in this box first.');
      return;
    }
    setConverterText((prev) => convertDevLysToUnicode(prev));
    setConverterNotice('');
    setConverterCopied(false);
  };

  const handleCopyConverterBox = async () => {
    if (!converterText) return;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(converterText);
      } else {
        const temp = document.createElement('textarea');
        temp.value = converterText;
        temp.setAttribute('readonly', '');
        temp.style.position = 'absolute';
        temp.style.left = '-9999px';
        document.body.appendChild(temp);
        temp.select();
        document.execCommand('copy');
        document.body.removeChild(temp);
      }
      setConverterCopied(true);
      window.setTimeout(() => setConverterCopied(false), 1800);
    } catch {
      setConverterNotice('Could not copy automatically. Please copy from the box directly.');
    }
  };

  const handleFormSubmit = async (event) => {
    event.preventDefault();

    const years = extractSolvedPyqYears(formState.years);
    const payload = {
      course: formState.course.trim(),
      subject: formState.subject.trim(),
      years,
      year: formatSolvedPyqYears(years),
      question: formState.question.trim(),
      solution: formState.solution.trim()
    };

    if (!payload.course || !payload.subject || !payload.question || !payload.solution) {
      setFormError('Please fill in all required fields: Course, Subject, Question, and Answer.');
      return;
    }

    setSaving(true);
    setFormError('');

    try {
      if (editingPyqId) {
        await updateSolvedPyq(editingPyqId, payload);
        showFeedback('success', 'Solved PYQ updated successfully.');
      } else {
        await addSolvedPyq(payload);
        showFeedback('success', 'Solved PYQ added successfully.');
      }
      setIsFormModalOpen(false);
      setEditingPyqId(null);
      setFormState(EMPTY_FORM);
      resetModalHelpers();
    } catch (error) {
      console.error('Failed to save solved PYQ:', error);
      setFormError(error.message || 'Could not save Solved PYQ. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteSolvedPyq(deleteTarget.id);
      showFeedback('success', 'Solved PYQ deleted successfully.');
    } catch (error) {
      console.error('Error deleting solved PYQ:', error);
      showFeedback('error', error.message || 'Failed to delete Solved PYQ.');
    } finally {
      setDeleting(false);
      setDeleteTarget(null);
    }
  };

  const renderImageInstructionBox = () => (
    <div className="solution-description-help solved-pyq-image-help" role="note">
      <strong>How to add inline images</strong>
      <span>
        1. Upload the image to Google Drive and set Share access to <strong>Anyone with the link</strong> (Viewer).
      </span>
      <span>
        2. Paste the link inside <code>&lt;image&gt;link&lt;/image&gt;</code> anywhere in the Question or Answer box.
      </span>
      <span>
        3. Example: <code>Explain OSI model. &lt;image&gt;https://drive.google.com/file/d/.../view&lt;/image&gt; Layers are...</code> renders text, then the image, then text.
      </span>
      <span>
        4. Multiple <code>&lt;image&gt;...&lt;/image&gt;</code> tags are supported, and a live preview appears below automatically while typing.
      </span>
    </div>
  );

  const renderPyqRichTextField = ({
    field,
    label,
    inputId,
    textareaRef,
    rows,
    placeholder,
    previewClassName
  }) => {
    const fieldValue = formState[field];

    return (
      <div className="solved-pyq-field">
        <span className="solution-description-label">
          <label htmlFor={inputId}>
            <span>{label} <strong>*</strong></span>
          </label>
          <button
            type="button"
            className="solution-description-info-btn"
            onClick={() => setHelpField((prev) => (prev === field ? null : field))}
            aria-label={`How to add images in ${label}`}
            aria-expanded={helpField === field}
            title="How to add inline images"
          >
            i
          </button>
        </span>
        {helpField === field && renderImageInstructionBox()}
        <div className="solved-pyq-textarea-box">
          <textarea
            ref={textareaRef}
            id={inputId}
            name={field}
            rows={rows}
            value={fieldValue}
            onChange={handleFormFieldChange(field)}
            onSelect={() => selectionNotice?.field === field && setSelectionNotice(null)}
            placeholder={placeholder}
            required
          />
          <div className="solved-pyq-textarea-toolbar">
            <button
              type="button"
              className="solved-pyq-convert-btn"
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => handleConvertSelectedInField(field, textareaRef)}
            >
              Convert DevLys 010 to Noto Sans Devnagari
            </button>
            {selectionNotice?.field === field && (
              <span className="solved-pyq-selection-notice" role="status">
                {selectionNotice.message}
              </span>
            )}
          </div>
        </div>
        <small className="solved-pyq-field-hint">
          To add an image, make the Drive link &quot;Anyone with the link&quot; and write <code>&lt;image&gt;link&lt;/image&gt;</code> anywhere in text (click <code>i</code> above for instructions).
        </small>
        {hasSolvedPyqImageTags(fieldValue) && (
          <div className="solved-pyq-editor-preview">
            <span className="solved-pyq-section-label">{label} Preview</span>
            <div className={previewClassName}>
              <SolvedPyqContent content={fieldValue} />
            </div>
          </div>
        )}
      </div>
    );
  };

  const deleteTargetYearsText = formatSolvedPyqYears(deleteTarget);

  return (
    <div className="questions-container solved-pyqs-page">
      <div className="questions-content container">
        <h1>Solved PYQ&apos;s</h1>

        <div className="solved-pyqs-top-row">
          <div className="lang-tabs-section" style={{ margin: 0 }}>
            <button
              type="button"
              className={`lang-tab-pill${selectedCourseTab === '' ? ' active' : ''}`}
              onClick={() => setSelectedCourseTab('')}
            >
              All
            </button>
            {courseTabs.map((course) => (
              <button
                key={course}
                type="button"
                className={`lang-tab-pill${selectedCourseTab === course ? ' active' : ''}`}
                onClick={() => setSelectedCourseTab((prev) => (prev === course ? '' : course))}
              >
                {course}
              </button>
            ))}
          </div>

          {isAdmin && (
            <button
              type="button"
              onClick={openAddModal}
              className="uq-upload-btn"
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <line x1="12" y1="5" x2="12" y2="19"></line>
                <line x1="5" y1="12" x2="19" y2="12"></line>
              </svg>
              <span>Add Solved PYQ</span>
            </button>
          )}
        </div>

        {feedback && (
          <div className={`solved-pyq-feedback ${feedback.type}`} role="status">
            {feedback.message}
          </div>
        )}

        {/* Search Bar + Filter Toggle */}
        <div className="search-section">
          <div className="search-input-wrapper">
            <input
              id="solved-pyqs-search-input"
              name="search"
              type="text"
              placeholder="Search by question, answer, subject, year, or course..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && e.preventDefault()}
              className="questions-search-input"
            />
            <button
              type="button"
              className="questions-search-btn"
              aria-label="Search Solved PYQ's"
              onClick={() => setVisibleResultCount(INITIAL_RESULTS_COUNT)}
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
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
              <label className="questions-filter-field" htmlFor="solved-pyqs-course-filter">
                <span>Course</span>
                <select
                  id="solved-pyqs-course-filter"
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

              <label className="questions-filter-field" htmlFor="solved-pyqs-year-filter">
                <span>Year</span>
                <select
                  id="solved-pyqs-year-filter"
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

              <label className="questions-filter-field" htmlFor="solved-pyqs-subject-filter">
                <span>Subject</span>
                <select
                  id="solved-pyqs-subject-filter"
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

        {/* Results (Questions visible only to logged-in users) */}
        {authLoading ? (
          <div className="questions-loading-container" style={{ minHeight: '240px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Loader text="Checking access..." size={140} />
          </div>
        ) : !user ? (
          <div className="solved-pyq-auth-gate" role="status" data-nosnippet="true">
            <p className="solved-pyq-auth-gate-message">
              You have not Logged In. Please log in to access.
            </p>
            <button
              type="button"
              className="solved-pyq-login-btn"
              onClick={() => navigate('/login', { state: { resetCover: Date.now() } })}
            >
              Login
            </button>
          </div>
        ) : solvedPyqsLoading ? (
          <div className="questions-loading-container" style={{ minHeight: '240px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Loader text="Loading solved PYQ's..." size={140} />
          </div>
        ) : solvedPyqs.length === 0 ? (
          <p className="instruction-placeholder" data-nosnippet="true">
            {isAdmin
              ? 'No solved PYQ entries yet. Click "Add Solved PYQ" above to add the first text-based question and answer.'
              : 'Solved previous year questions will appear here once added.'}
          </p>
        ) : filteredPyqs.length === 0 ? (
          <p className="no-results" data-nosnippet="true">
            {searchQuery.trim()
              ? `No solved PYQ's found for "${searchQuery.trim()}".`
              : selectedCourseTab
                ? `No solved PYQ's found for "${selectedCourseTab}".`
                : "No solved PYQ's found matching your criteria."}
          </p>
        ) : (
          <div className="pdf-results-list">
            {visibleResults.map((pyq) => (
              <SolvedPyqCard
                key={pyq.id}
                pyq={pyq}
                alwaysShowSolution
                isAdmin={isAdmin}
                onEdit={openEditModal}
                onDelete={(item) => setDeleteTarget(item)}
              />
            ))}

            {remainingResults > 0 && (
              <button
                type="button"
                className="results-show-more-btn"
                onClick={() => setVisibleResultCount((count) => Math.min(count + RESULTS_BATCH_SIZE, filteredPyqs.length))}
              >
                Show More
              </button>
            )}
          </div>
        )}
      </div>

      {/* Add / Edit Solved PYQ Modal */}
      {isFormModalOpen && (
        <div
          className="modal-overlay solved-pyq-modal-overlay"
          role="dialog"
          aria-modal="true"
          aria-labelledby="solved-pyq-modal-title"
          onClick={closeFormModal}
        >
          <div
            className="modal-content confirmation-modal solved-pyq-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-header solved-pyq-modal-header">
              <h3 id="solved-pyq-modal-title">
                {editingPyqId ? "Edit Solved PYQ" : "Add Solved PYQ"}
              </h3>
              <button
                type="button"
                className="close-btn"
                onClick={closeFormModal}
                disabled={saving}
                aria-label="Close modal"
              >
                &times;
              </button>
            </div>

            <form className="solved-pyq-form" onSubmit={handleFormSubmit}>
              <div className="solved-pyq-form-body">
                {formError && (
                  <div className="solved-pyq-form-error" role="alert">
                    {formError}
                  </div>
                )}

                <div className="solved-pyq-meta-fields-grid">
                  <label className="solved-pyq-field" htmlFor="pyq-course-input">
                    <span>Course <strong>*</strong></span>
                    <div className="solved-pyq-select-wrapper">
                      <select
                        id="pyq-course-input"
                        name="course"
                        value={formState.course}
                        onChange={handleCourseSelectChange}
                        required
                      >
                        <option value="">-- Select Course --</option>
                        {availableCourseOptions.map((course) => (
                          <option key={course} value={course}>{course}</option>
                        ))}
                      </select>
                    </div>
                  </label>

                  <label className="solved-pyq-field" htmlFor="pyq-subject-input">
                    <span>Subject <strong>*</strong></span>
                    <div className="solved-pyq-select-wrapper">
                      <select
                        id="pyq-subject-input"
                        name="subject"
                        value={formState.subject}
                        onChange={handleFormFieldChange('subject')}
                        disabled={!formState.course}
                        required
                      >
                        <option value="">
                          {!formState.course
                            ? '-- Select Course First --'
                            : booksLoading && availableSubjectsForCourse.length === 0
                              ? 'Loading subjects...'
                              : '-- Select Subject --'}
                        </option>
                        {availableSubjectsForCourse.map((subject) => (
                          <option key={subject} value={subject}>{subject}</option>
                        ))}
                      </select>
                    </div>
                    {formState.course && !booksLoading && availableSubjectsForCourse.length === 0 && (
                      <small className="solved-pyq-field-hint">
                        No subjects found for this course yet. Add books for {formState.course} first.
                      </small>
                    )}
                  </label>
                </div>

                <fieldset className="solved-pyq-field solved-pyq-years-fieldset">
                  <div className="solved-pyq-years-header">
                    <legend className="solved-pyq-years-legend">
                      Year <span className="solved-pyq-optional-label">(Optional - select one or more)</span>
                    </legend>
                    {formState.years.length > 0 && (
                      <div className="solved-pyq-years-actions">
                        <span className="solved-pyq-years-selected-summary">
                          Selected: {formState.years.join(', ')}
                        </span>
                        <button
                          type="button"
                          className="solved-pyq-convert-secondary-btn solved-pyq-years-clear-btn"
                          onClick={handleClearYears}
                        >
                          Clear
                        </button>
                      </div>
                    )}
                  </div>
                  <div className="solved-pyq-years-grid">
                    {availableYearOptions.map((year) => {
                      const isChecked = formState.years.includes(year);
                      const checkboxId = `pyq-year-checkbox-${year.replace(/[^a-zA-Z0-9_-]/g, '_')}`;
                      return (
                        <label
                          key={year}
                          htmlFor={checkboxId}
                          className={`solved-pyq-year-checkbox-item${isChecked ? ' checked' : ''}`}
                        >
                          <input
                            id={checkboxId}
                            type="checkbox"
                            name="years"
                            value={year}
                            checked={isChecked}
                            onChange={() => handleToggleYear(year)}
                          />
                          <span>{year}</span>
                        </label>
                      );
                    })}
                  </div>
                </fieldset>

                {renderPyqRichTextField({
                  field: 'question',
                  label: 'Question',
                  inputId: 'pyq-question-input',
                  textareaRef: questionTextareaRef,
                  rows: 4,
                  placeholder: 'Enter the previous year question... Use <image>drive_link</image> to embed an inline image.',
                  previewClassName: 'solved-pyq-question-text'
                })}

                {renderPyqRichTextField({
                  field: 'solution',
                  label: 'Answer',
                  inputId: 'pyq-solution-input',
                  textareaRef: solutionTextareaRef,
                  rows: 7,
                  placeholder: 'Enter the complete answer... Use <image>drive_link</image> anywhere between text to place diagrams inline.',
                  previewClassName: 'solved-pyq-solution-text'
                })}

                <div className="solved-pyq-field solved-pyq-converter-section">
                  <label htmlFor="pyq-devlys-converter-input">
                    <span>DevLys 010 to Noto Sans Devnagari Converter</span>
                  </label>
                  <div className="solved-pyq-textarea-box solved-pyq-converter-box">
                    <textarea
                      id="pyq-devlys-converter-input"
                      name="devlysConverter"
                      rows={4}
                      value={converterText}
                      onChange={(event) => {
                        setConverterText(event.target.value);
                        if (converterNotice) setConverterNotice('');
                        if (converterCopied) setConverterCopied(false);
                      }}
                      placeholder="Paste DevLys 010 text here to convert the whole text to Noto Sans Devnagari..."
                    />
                    <div className="solved-pyq-textarea-toolbar">
                      <div className="solved-pyq-converter-actions">
                        <button
                          type="button"
                          className="solved-pyq-convert-btn"
                          onClick={handleConvertConverterBox}
                        >
                          Convert DevLys 010 to Noto Sans Devnagari
                        </button>
                        {converterText && (
                          <>
                            <button
                              type="button"
                              className="solved-pyq-convert-secondary-btn"
                              onClick={handleCopyConverterBox}
                            >
                              {converterCopied ? 'Copied' : 'Copy'}
                            </button>
                            <button
                              type="button"
                              className="solved-pyq-convert-secondary-btn"
                              onClick={() => {
                                setConverterText('');
                                setConverterNotice('');
                                setConverterCopied(false);
                              }}
                            >
                              Clear
                            </button>
                          </>
                        )}
                      </div>
                      {converterNotice && (
                        <span className="solved-pyq-selection-notice" role="status">
                          {converterNotice}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              <div className="modal-actions solved-pyq-modal-actions">
                <button
                  type="button"
                  className="cancel-btn"
                  onClick={closeFormModal}
                  disabled={saving}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="confirm-btn yellow"
                  disabled={saving}
                >
                  {saving ? 'Saving...' : editingPyqId ? 'Save Changes' : 'Save Solved PYQ'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      <ConfirmationModal
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDeleteConfirm}
        title="Delete Solved PYQ"
        message={`Are you sure you want to delete this solved PYQ for "${deleteTarget?.subject || 'this subject'}" (${deleteTarget?.course || ''}${deleteTargetYearsText ? ` - ${deleteTargetYearsText}` : ''})? This action cannot be undone.`}
        variant="danger"
        confirmLabel={deleting ? 'Deleting...' : 'Yes, Delete'}
        cancelLabel="Cancel"
      />
    </div>
  );
};

export default SolvedPyqs;
