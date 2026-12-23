import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useQuestions } from '../context/QuestionContext';
import ConfirmationModal from '../components/ConfirmationModal';
import Loader from '../components/Loader';
import RoleViewToggle from '../components/RoleViewToggle';
import SolvedPyqContent, {
  hasSolvedPyqImageTags,
  stripSolvedPyqImageTags
} from '../components/SolvedPyqContent';
import SolvedPyqProtectedContainer from '../components/SolvedPyqProtectionLayers';
import TestSolvedPyqCard from './TestSolvedPyqCard';
import { isAdminUser } from '../services/AnalyticsService';
import {
  useProtectedCopyBlock,
  useScreenCaptureDeterrent
} from '../utils/contentProtection';
import { convertDevLysToUnicode } from '../utils/devlysConverter';
import {
  ATAL_BIHARI_UNIVERSITY,
  EMPTY_SUBJECT_QA_MESSAGE,
  SOLVED_PYQ_COURSES,
  SOLVED_PYQ_UNIVERSITIES,
  extractSolvedPyqYears,
  formatSolvedPyqYears,
  getSubjectsForCourseAndUniversity,
  getUniversitiesForCourse,
  isSolvedPyqCourseEnabled,
  normalizeTextKey,
  normalizeUniversityName,
  sortYearsDescending
} from '../utils/solvedPyqUtils';
import useSEO from '../utils/useSEO';
import '../pages/ProgrammingSolutions.css';
import '../pages/SolvedPyqs.css';
import './TestSolvedPyqs.css';

const CURRENT_YEAR = new Date().getFullYear();
const PYQ_YEAR_OPTIONS = Array.from({ length: 16 }, (_, index) => String(CURRENT_YEAR - index));
const INITIAL_QA_COUNT = 7;
const QA_BATCH_SIZE = 10;
const CUSTOM_SUBJECT_VALUE = '__custom_subject__';

const EMPTY_FORM = {
  course: '',
  university: ATAL_BIHARI_UNIVERSITY,
  subject: '',
  customSubject: '',
  years: [],
  question: '',
  solution: ''
};

const getLatestYearSortValue = (pyq) => {
  const years = sortYearsDescending(extractSolvedPyqYears(pyq));
  const firstYear = Number(years[0]);
  return Number.isFinite(firstYear) ? firstYear : -1;
};

const sortPyqsByLatestYear = (items) =>
  [...items].sort((a, b) => getLatestYearSortValue(b) - getLatestYearSortValue(a));

const ChevronArrow = ({ isOpen = false }) => (
  <svg
    className={`test-solved-pyq-chevron${isOpen ? ' is-open' : ''}`}
    xmlns="http://www.w3.org/2000/svg"
    width="18"
    height="18"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.4"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <polyline points="9 18 15 12 9 6" />
  </svg>
);

const TestSolvedPyqs = () => {
  const navigate = useNavigate();
  const { user, loading: authLoading, viewMode } = useAuth();
  const isRealAdmin = isAdminUser(user);
  const isAdmin = isRealAdmin && viewMode === 'admin';
  const protectionEnabled = Boolean(user) && !isAdmin;

  useProtectedCopyBlock(protectionEnabled);
  const { isObscured, obscureReason } = useScreenCaptureDeterrent({
    enabled: protectionEnabled,
    user
  });

  const {
    solvedPyqs,
    solvedPyqsLoading,
    addSolvedPyq,
    updateSolvedPyq,
    deleteSolvedPyq
  } = useQuestions({ subscribePdfs: isRealAdmin });

  useSEO({
    title: 'Solved PYQs Prototype',
    description: 'Testing Lab prototype for Solved PYQs with Course, University, Subject drill-down, open filter bar, and capture deterrents.',
    path: '/testing/solved-pyqs',
    noindex: true,
    nofollow: true
  });

  // Drill-down & Search state
  // Note: Year filter is archived for now and replaced by Subject filter.
  const [selectedCourse, setSelectedCourse] = useState('');
  const [selectedUniversity, setSelectedUniversity] = useState('');
  const [selectedSubject, setSelectedSubject] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [visibleResultCount, setVisibleResultCount] = useState(INITIAL_QA_COUNT);
  const [mediaRevision, setMediaRevision] = useState(0);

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
  const subjectPanelRef = useRef(null);
  const searchInputRef = useRef(null);

  // Delete & feedback state
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const showFeedback = (type, message) => {
    setFeedback({ type, message });
    window.setTimeout(() => {
      setFeedback((current) => (current?.message === message ? null : current));
    }, 5000);
  };

  const handleMediaChange = useCallback(() => {
    setMediaRevision((rev) => rev + 1);
  }, []);

  // Only expose enabled courses (PGDCA & DCA; BCA removed for now)
  const enabledPyqs = useMemo(
    () => solvedPyqs.filter((item) => isSolvedPyqCourseEnabled(item.course)),
    [solvedPyqs]
  );

  // Universities shown for selected course (or default list in filter bar)
  const universitiesForCourse = useMemo(() => {
    if (!selectedCourse) return SOLVED_PYQ_UNIVERSITIES;
    return getUniversitiesForCourse(selectedCourse, enabledPyqs);
  }, [selectedCourse, enabledPyqs]);

  // Subject list when inside a specific Course + University
  const subjectsForCourseAndUni = useMemo(() => {
    if (!selectedCourse || !selectedUniversity) return [];
    return getSubjectsForCourseAndUniversity(selectedCourse, selectedUniversity, enabledPyqs);
  }, [selectedCourse, selectedUniversity, enabledPyqs]);

  // Options for the open Subject filter dropdown
  const subjectDropdownOptions = useMemo(() => {
    if (selectedCourse && selectedUniversity) {
      return subjectsForCourseAndUni.map((subject) => ({
        value: `${selectedCourse}::${selectedUniversity}::${subject}`,
        subject,
        course: selectedCourse,
        university: selectedUniversity,
        label: subject
      }));
    }

    if (selectedCourse) {
      const seen = new Set();
      const entries = [];
      getUniversitiesForCourse(selectedCourse, enabledPyqs).forEach((uni) => {
        getSubjectsForCourseAndUniversity(selectedCourse, uni, enabledPyqs).forEach((subject) => {
          const key = normalizeTextKey(subject);
          if (key && !seen.has(key)) {
            seen.add(key);
            entries.push({
              value: `${selectedCourse}::${uni}::${subject}`,
              subject,
              course: selectedCourse,
              university: uni,
              label: subject
            });
          }
        });
      });
      enabledPyqs.forEach((item) => {
        if (normalizeTextKey(item.course) !== normalizeTextKey(selectedCourse)) return;
        const subj = String(item.subject || '').trim().replace(/\s+/g, ' ');
        const key = normalizeTextKey(subj);
        if (key && !seen.has(key)) {
          seen.add(key);
          const resolvedUni = normalizeUniversityName(item.university) || ATAL_BIHARI_UNIVERSITY;
          entries.push({
            value: `${selectedCourse}::${resolvedUni}::${subj}`,
            subject: subj,
            course: selectedCourse,
            university: resolvedUni,
            label: subj
          });
        }
      });
      return entries;
    }

    // No course selected yet: show PGDCA + DCA ABVU presets and any extra subjects from Firestore
    const seen = new Set();
    const entries = [];
    SOLVED_PYQ_COURSES.forEach((course) => {
      const uniList = selectedUniversity
        ? [selectedUniversity]
        : getUniversitiesForCourse(course, enabledPyqs);
      uniList.forEach((uni) => {
        getSubjectsForCourseAndUniversity(course, uni, enabledPyqs).forEach((subject) => {
          const key = `${normalizeTextKey(course)}::${normalizeTextKey(subject)}`;
          if (!seen.has(key)) {
            seen.add(key);
            entries.push({
              value: `${course}::${uni}::${subject}`,
              subject,
              course,
              university: uni,
              label: `${subject} (${course})`
            });
          }
        });
      });
    });
    return entries;
  }, [selectedCourse, selectedUniversity, subjectsForCourseAndUni, enabledPyqs]);

  const selectedSubjectOptionValue = useMemo(() => {
    if (!selectedSubject) return '';
    const match = subjectDropdownOptions.find((opt) => {
      if (normalizeTextKey(opt.subject) !== normalizeTextKey(selectedSubject)) return false;
      if (selectedCourse && normalizeTextKey(opt.course) !== normalizeTextKey(selectedCourse)) return false;
      if (selectedUniversity && normalizeTextKey(opt.university) !== normalizeTextKey(selectedUniversity)) return false;
      return true;
    });
    return match ? match.value : '';
  }, [selectedSubject, selectedCourse, selectedUniversity, subjectDropdownOptions]);

  // Precomputed Q&A count by normalized subject under selectedCourse + selectedUniversity
  const subjectCountsMap = useMemo(() => {
    const counts = new Map();
    if (!selectedCourse || !selectedUniversity) return counts;
    const targetCourseKey = normalizeTextKey(selectedCourse);
    const targetUniKey = normalizeTextKey(selectedUniversity);

    enabledPyqs.forEach((item) => {
      if (normalizeTextKey(item.course) !== targetCourseKey) return;
      if (normalizeTextKey(normalizeUniversityName(item.university)) !== targetUniKey) return;
      const subjectKey = normalizeTextKey(item.subject);
      if (!subjectKey) return;
      counts.set(subjectKey, (counts.get(subjectKey) || 0) + 1);
    });
    return counts;
  }, [enabledPyqs, selectedCourse, selectedUniversity]);

  // Q&As for currently focused subject
  const subjectPyqs = useMemo(() => {
    if (!selectedCourse || !selectedUniversity || !selectedSubject) return [];
    const targetCourseKey = normalizeTextKey(selectedCourse);
    const targetUniKey = normalizeTextKey(selectedUniversity);
    const targetSubjectKey = normalizeTextKey(selectedSubject);

    const matched = enabledPyqs.filter((item) => {
      if (normalizeTextKey(item.course) !== targetCourseKey) return false;
      if (normalizeTextKey(normalizeUniversityName(item.university)) !== targetUniKey) return false;
      return normalizeTextKey(item.subject) === targetSubjectKey;
    });

    return sortPyqsByLatestYear(matched);
  }, [enabledPyqs, selectedCourse, selectedUniversity, selectedSubject]);

  const otherSubjects = useMemo(() => {
    if (!selectedSubject) return [];
    const activeKey = normalizeTextKey(selectedSubject);
    return subjectsForCourseAndUni.filter((subject) => normalizeTextKey(subject) !== activeKey);
  }, [subjectsForCourseAndUni, selectedSubject]);

  // Keyword search mode (when search input has text)
  const trimmedSearchQuery = searchQuery.trim();
  const searchMatches = useMemo(() => {
    if (!trimmedSearchQuery) return [];
    const q = trimmedSearchQuery.toLowerCase();

    const matched = enabledPyqs.filter((item) => {
      const itemUni = normalizeUniversityName(item.university);
      if (selectedCourse && normalizeTextKey(item.course) !== normalizeTextKey(selectedCourse)) {
        return false;
      }
      if (selectedUniversity && normalizeTextKey(itemUni) !== normalizeTextKey(selectedUniversity)) {
        return false;
      }
      if (selectedSubject && normalizeTextKey(item.subject) !== normalizeTextKey(selectedSubject)) {
        return false;
      }

      const itemYears = extractSolvedPyqYears(item);
      return (
        (item.question && stripSolvedPyqImageTags(item.question).toLowerCase().includes(q)) ||
        (item.solution && stripSolvedPyqImageTags(item.solution).toLowerCase().includes(q)) ||
        (item.subject && item.subject.toLowerCase().includes(q)) ||
        (itemUni && itemUni.toLowerCase().includes(q)) ||
        (item.course && item.course.toLowerCase().includes(q)) ||
        itemYears.some((year) => year.toLowerCase().includes(q))
      );
    });

    return sortPyqsByLatestYear(matched);
  }, [enabledPyqs, trimmedSearchQuery, selectedCourse, selectedUniversity, selectedSubject]);

  // Reset pagination when drill-down or search changes
  useEffect(() => {
    setVisibleResultCount(INITIAL_QA_COUNT);
  }, [selectedCourse, selectedUniversity, selectedSubject, searchQuery]);

  // Handlers for Course, University, Subject & Open Filter Row
  const handleSelectCourse = (course, { toggle = true } = {}) => {
    const nextCourse = toggle && selectedCourse === course ? '' : course;
    setSelectedCourse(nextCourse);
    setSelectedUniversity('');
    setSelectedSubject('');
  };

  const handleToggleUniversity = (uni) => {
    const normalized = normalizeUniversityName(uni);
    if (selectedUniversity === normalized) {
      setSelectedUniversity('');
      setSelectedSubject('');
    } else {
      setSelectedUniversity(normalized);
      setSelectedSubject('');
    }
  };

  const handleUniversityFilterChange = (event) => {
    const nextUni = normalizeUniversityName(event.target.value);
    setSelectedUniversity(nextUni);
    setSelectedSubject('');
  };

  const handleSubjectSelect = (subject, { scroll = false } = {}) => {
    setSelectedSubject(subject);
    if (scroll && subjectPanelRef.current) {
      window.requestAnimationFrame(() => {
        subjectPanelRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    }
  };

  const handleSubjectFilterChange = (event) => {
    const chosenValue = event.target.value;
    if (!chosenValue) {
      setSelectedSubject('');
      return;
    }

    const match = subjectDropdownOptions.find((opt) => opt.value === chosenValue);
    if (match) {
      setSelectedCourse(match.course);
      setSelectedUniversity(match.university);
      setSelectedSubject(match.subject);
    } else {
      setSelectedSubject(chosenValue);
    }
  };

  const clearFilters = () => {
    setSelectedCourse('');
    setSelectedUniversity('');
    setSelectedSubject('');
    setSearchQuery('');
  };

  const handleShowMore = (totalLength) => {
    setVisibleResultCount((count) => Math.min(count + QA_BATCH_SIZE, totalLength));
  };

  // Add / Edit Modal Helpers
  const modalSubjectOptions = useMemo(() => {
    if (!formState.course || !formState.university) return [];
    return getSubjectsForCourseAndUniversity(
      formState.course,
      formState.university,
      enabledPyqs
    );
  }, [formState.course, formState.university, enabledPyqs]);

  const modalYearOptions = useMemo(
    () => sortYearsDescending([...PYQ_YEAR_OPTIONS, ...(formState.years || [])]),
    [formState.years]
  );

  const resetModalHelpers = () => {
    setFormError('');
    setHelpField(null);
    setSelectionNotice(null);
    setConverterText('');
    setConverterNotice('');
    setConverterCopied(false);
  };

  const openAddModal = () => {
    const defaultCourse = selectedCourse || '';
    const defaultUni = selectedUniversity || ATAL_BIHARI_UNIVERSITY;
    const defaultSubjects = defaultCourse
      ? getSubjectsForCourseAndUniversity(defaultCourse, defaultUni, enabledPyqs)
      : [];
    const defaultSubject =
      selectedSubject && defaultSubjects.includes(selectedSubject) ? selectedSubject : '';

    setEditingPyqId(null);
    setFormState({
      ...EMPTY_FORM,
      course: defaultCourse,
      university: defaultUni,
      subject: defaultSubject
    });
    resetModalHelpers();
    setIsFormModalOpen(true);
  };

  const openEditModal = (pyq) => {
    const course = (pyq.course || '').trim();
    const university = normalizeUniversityName(pyq.university) || ATAL_BIHARI_UNIVERSITY;
    const subject = (pyq.subject || '').trim();
    const knownSubjects = course
      ? getSubjectsForCourseAndUniversity(course, university, enabledPyqs)
      : [];
    const isPreset = !subject || knownSubjects.includes(subject);

    setEditingPyqId(pyq.id);
    setFormState({
      course,
      university,
      subject: isPreset ? subject : CUSTOM_SUBJECT_VALUE,
      customSubject: isPreset ? '' : subject,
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

  const handleModalCourseOrUniChange = (field) => (event) => {
    const nextValue = event.target.value;
    setFormState((prev) => {
      const nextCourse = field === 'course' ? nextValue : prev.course;
      const nextUni = field === 'university' ? nextValue : prev.university;
      const nextSubjects =
        nextCourse && nextUni
          ? getSubjectsForCourseAndUniversity(nextCourse, nextUni, enabledPyqs)
          : [];
      const keepSubject =
        prev.subject === CUSTOM_SUBJECT_VALUE || nextSubjects.includes(prev.subject);
      return {
        ...prev,
        [field]: nextValue,
        subject: keepSubject ? prev.subject : ''
      };
    });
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
    const resolvedSubject =
      formState.subject === CUSTOM_SUBJECT_VALUE
        ? formState.customSubject.trim()
        : formState.subject.trim();

    const payload = {
      course: formState.course.trim(),
      university: normalizeUniversityName(formState.university),
      subject: resolvedSubject,
      years,
      year: formatSolvedPyqYears(years),
      question: formState.question.trim(),
      solution: formState.solution.trim()
    };

    if (!payload.course || !payload.university || !payload.subject || !payload.question || !payload.solution) {
      setFormError('Please fill in all required fields: Course, University, Subject, Question, and Answer.');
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

  const visibleSubjectPyqs = subjectPyqs.slice(0, visibleResultCount);
  const remainingSubjectPyqs = Math.max(subjectPyqs.length - visibleResultCount, 0);
  const visibleSearchResults = searchMatches.slice(0, visibleResultCount);
  const remainingSearchResults = Math.max(searchMatches.length - visibleResultCount, 0);
  const deleteTargetYearsText = formatSolvedPyqYears(deleteTarget);

  return (
    <div className="questions-container solved-pyqs-page test-solved-pyqs-page">
      <div className="questions-content container">
        {/* Testing Lab Utility Strip */}
        <div className="test-solved-pyq-lab-bar">
          <Link to="/testing" className="test-solved-pyq-back-link">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.3"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <line x1="19" y1="12" x2="5" y2="12" />
              <polyline points="12 19 5 12 12 5" />
            </svg>
            <span>Testing Lab</span>
          </Link>
          <RoleViewToggle variant="panel" />
        </div>

        <h1>Solved PYQs</h1>

        {feedback && (
          <div className={`solved-pyq-feedback ${feedback.type}`} role="status">
            {feedback.message}
          </div>
        )}

        {/* Course Tabs (PGDCA & DCA only; BCA removed for now) + Admin Add Button above search bar */}
        <div className="solved-pyqs-top-row">
          <div className="lang-tabs-section" style={{ margin: 0 }} role="tablist" aria-label="Filter by course">
            {SOLVED_PYQ_COURSES.map((course) => (
              <button
                key={course}
                type="button"
                role="tab"
                aria-selected={selectedCourse === course}
                className={`lang-tab-pill ${selectedCourse === course ? 'active' : ''}`}
                onClick={() => handleSelectCourse(course)}
              >
                {course}
              </button>
            ))}
          </div>

          {isAdmin && (
            <button
              type="button"
              className="uq-upload-btn"
              onClick={openAddModal}
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <line x1="12" y1="5" x2="12" y2="19" />
                <line x1="5" y1="12" x2="19" y2="12" />
              </svg>
              <span>Add Solved PYQ</span>
            </button>
          )}
        </div>

        {/* Search Bar + Always-Open Inline Filters Row (no filter toggle button, no enclosing box) */}
        <div className="search-section test-solved-pyq-search-section">
          <div className="search-input-wrapper">
            <input
              ref={searchInputRef}
              id="test-solved-pyqs-search-input"
              name="search"
              type="text"
              placeholder="Search solved PYQs by question, answer, subject, university, or course..."
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  event.preventDefault();
                  setVisibleResultCount(INITIAL_QA_COUNT);
                }
              }}
              className="questions-search-input"
              aria-label="Search solved PYQs"
            />
            {searchQuery && (
              <button
                type="button"
                className="test-solved-pyq-search-clear-btn"
                onClick={() => {
                  setSearchQuery('');
                  searchInputRef.current?.focus();
                }}
                aria-label="Clear search"
              >
                &times;
              </button>
            )}
            <button
              type="button"
              className="questions-search-btn"
              aria-label="Search Solved PYQs"
              onClick={() => {
                setVisibleResultCount(INITIAL_QA_COUNT);
                searchInputRef.current?.focus();
              }}
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <circle cx="11" cy="11" r="8" />
                <line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
            </button>
          </div>
        </div>

        {/* Open inline filter row: Course, University, Subject (Year filter archived for now), Clear Filters */}
        <div className="test-solved-pyq-inline-filters" role="group" aria-label="Filter Solved PYQs">
          <div className="questions-filter-field">
            <label htmlFor="test-pyq-filter-course">Course</label>
            <select
              id="test-pyq-filter-course"
              value={selectedCourse}
              onChange={(event) => handleSelectCourse(event.target.value, { toggle: false })}
            >
              <option value="">All Courses</option>
              {SOLVED_PYQ_COURSES.map((course) => (
                <option key={course} value={course}>{course}</option>
              ))}
            </select>
          </div>

          <div className="questions-filter-field">
            <label htmlFor="test-pyq-filter-university">University</label>
            <select
              id="test-pyq-filter-university"
              value={selectedUniversity}
              onChange={handleUniversityFilterChange}
            >
              <option value="">All Universities</option>
              {universitiesForCourse.map((uni) => (
                <option key={uni} value={uni}>{uni}</option>
              ))}
            </select>
          </div>

          <div className="questions-filter-field">
            <label htmlFor="test-pyq-filter-subject">Subject</label>
            <select
              id="test-pyq-filter-subject"
              value={selectedSubjectOptionValue}
              onChange={handleSubjectFilterChange}
            >
              <option value="">All Subjects</option>
              {subjectDropdownOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>

          <div className="test-solved-pyq-filter-clear-wrap">
            <button
              type="button"
              className="test-solved-pyq-clear-filters-btn"
              onClick={clearFilters}
            >
              Clear Filters
            </button>
          </div>
        </div>

        {/* Content Area */}
        {authLoading ? (
          <div className="questions-loading-container" style={{ minHeight: '240px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Loader text="Checking access..." size={140} />
          </div>
        ) : !user ? (
          <div className="solved-pyq-auth-gate test-solved-pyq-auth-gate" role="status" data-nosnippet="true">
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
            <Loader text="Loading solved PYQs..." size={140} />
          </div>
        ) : trimmedSearchQuery ? (
          /* Mode A: Active Keyword Search Results */
          <section className="test-solved-pyq-search-results" aria-label="Search results">
            {searchMatches.length === 0 ? (
              <p className="no-results" data-nosnippet="true">
                No Solved PYQs found for &quot;{trimmedSearchQuery}&quot;.
              </p>
            ) : (
              <>
                <div className="test-solved-pyq-subject-heading-row">
                  <h3>Search Results</h3>
                  <span className="test-solved-pyq-subject-meta">
                    Showing {visibleSearchResults.length} of {searchMatches.length}{' '}
                    {searchMatches.length === 1 ? 'Question' : 'Questions'}
                  </span>
                </div>

                <SolvedPyqProtectedContainer
                  isAdmin={isAdmin}
                  isObscured={isObscured}
                  obscureReason={obscureReason}
                  resetKey={`search:${trimmedSearchQuery}:${visibleSearchResults.length}:${mediaRevision}`}
                >
                  <div className="test-solved-pyq-qa-list">
                    {visibleSearchResults.map((pyq) => (
                      <TestSolvedPyqCard
                        key={pyq.id}
                        pyq={pyq}
                        isAdmin={isAdmin}
                        showMeta
                        onEdit={openEditModal}
                        onDelete={(item) => setDeleteTarget(item)}
                        onMediaChange={handleMediaChange}
                      />
                    ))}
                  </div>
                </SolvedPyqProtectedContainer>

                {remainingSearchResults > 0 && (
                  <button
                    type="button"
                    className="results-show-more-btn test-solved-pyq-show-more-btn"
                    onClick={() => handleShowMore(searchMatches.length)}
                  >
                    Show More
                  </button>
                )}
              </>
            )}
          </section>
        ) : !selectedCourse ? (
          /* Mode B: Nothing selected yet — simple clean prompt (Select Your Course section removed) */
          <p className="instruction-placeholder" data-nosnippet="true">
            {selectedUniversity
              ? `Select PGDCA or DCA above to view subjects for ${selectedUniversity}.`
              : 'Select a course above to view universities and subjects.'}
          </p>
        ) : (
          /* Mode C: Course Selected -> Universities Accordion -> Subjects -> Active Q&A + Show More + Other Subjects */
          <section className="test-solved-pyq-flow" aria-label={`${selectedCourse} Universities and Subjects`}>
            <div className="test-solved-pyq-flow-header">
              <span className="test-solved-pyq-flow-eyebrow">{selectedCourse} Universities</span>
            </div>

            <div className="test-solved-pyq-university-list">
              {universitiesForCourse.map((uni) => {
                const isUniOpen = normalizeTextKey(selectedUniversity) === normalizeTextKey(uni);

                return (
                  <div
                    key={uni}
                    className={`test-solved-pyq-university-item${isUniOpen ? ' is-open' : ''}`}
                  >
                    <button
                      type="button"
                      className={`test-solved-pyq-accordion-row${isUniOpen ? ' is-open' : ''}`}
                      aria-expanded={isUniOpen}
                      onClick={() => handleToggleUniversity(uni)}
                    >
                      <span className="test-solved-pyq-row-title">{uni}</span>
                      <ChevronArrow isOpen={isUniOpen} />
                    </button>

                    {isUniOpen && (
                      <div className="test-solved-pyq-university-body">
                        {subjectsForCourseAndUni.length === 0 ? (
                          <div className="test-solved-pyq-empty-subject" role="status">
                            <p>
                              No subjects available right now for {uni}. Please check again later in a few weeks.
                            </p>
                          </div>
                        ) : !selectedSubject ? (
                          <div className="test-solved-pyq-subject-list">
                            {subjectsForCourseAndUni.map((subject) => {
                              const count = subjectCountsMap.get(normalizeTextKey(subject)) || 0;
                              return (
                                <button
                                  key={subject}
                                  type="button"
                                  className="test-solved-pyq-subject-row"
                                  aria-expanded="false"
                                  onClick={() => handleSubjectSelect(subject)}
                                >
                                  <span className="test-solved-pyq-row-main">
                                    <span className="test-solved-pyq-row-title">{subject}</span>
                                    {count > 0 && (
                                      <span className="test-solved-pyq-count-pill">
                                        {count} {count === 1 ? 'Q&A' : 'Q&As'}
                                      </span>
                                    )}
                                  </span>
                                  <ChevronArrow isOpen={false} />
                                </button>
                              );
                            })}
                          </div>
                        ) : (
                          /* Focused Subject View: Active Subject Bar (down arrow) -> Q&As + Show More -> Other Subjects below */
                          <div className="test-solved-pyq-active-subject-view" ref={subjectPanelRef}>
                            <button
                              type="button"
                              className="test-solved-pyq-subject-row is-open"
                              aria-expanded="true"
                              onClick={() => setSelectedSubject('')}
                            >
                              <span className="test-solved-pyq-row-main">
                                <span className="test-solved-pyq-row-title test-solved-pyq-active-subject-title">
                                  {selectedSubject}
                                </span>
                                <span className="test-solved-pyq-count-pill">
                                  {subjectPyqs.length > 0
                                    ? `Showing ${visibleSubjectPyqs.length} of ${subjectPyqs.length} Q&As`
                                    : '0 Q&As'}
                                </span>
                              </span>
                              <ChevronArrow isOpen />
                            </button>

                            <div className="test-solved-pyq-subject-panel" aria-label={`${selectedSubject} questions and answers`}>
                              {subjectPyqs.length === 0 ? (
                                <div className="test-solved-pyq-empty-subject" role="status">
                                  <p>{EMPTY_SUBJECT_QA_MESSAGE}</p>
                                </div>
                              ) : (
                                <>
                                  <SolvedPyqProtectedContainer
                                    isAdmin={isAdmin}
                                    isObscured={isObscured}
                                    obscureReason={obscureReason}
                                    resetKey={`${selectedCourse}:${uni}:${selectedSubject}:${visibleSubjectPyqs.length}:${mediaRevision}`}
                                  >
                                    <div className="test-solved-pyq-qa-list">
                                      {visibleSubjectPyqs.map((pyq) => (
                                        <TestSolvedPyqCard
                                          key={pyq.id}
                                          pyq={pyq}
                                          isAdmin={isAdmin}
                                          showMeta={false}
                                          onEdit={openEditModal}
                                          onDelete={(item) => setDeleteTarget(item)}
                                          onMediaChange={handleMediaChange}
                                        />
                                      ))}
                                    </div>
                                  </SolvedPyqProtectedContainer>

                                  {remainingSubjectPyqs > 0 && (
                                    <button
                                      type="button"
                                      className="results-show-more-btn test-solved-pyq-show-more-btn"
                                      onClick={() => handleShowMore(subjectPyqs.length)}
                                    >
                                      Show More
                                    </button>
                                  )}
                                </>
                              )}
                            </div>

                            {otherSubjects.length > 0 && (
                              <div className="test-solved-pyq-other-subjects">
                                <h4 className="test-solved-pyq-other-heading">Other Subjects</h4>
                                <div className="test-solved-pyq-subject-list">
                                  {otherSubjects.map((subject) => {
                                    const count = subjectCountsMap.get(normalizeTextKey(subject)) || 0;
                                    return (
                                      <button
                                        key={subject}
                                        type="button"
                                        className="test-solved-pyq-subject-row"
                                        aria-expanded="false"
                                        onClick={() => handleSubjectSelect(subject, { scroll: true })}
                                      >
                                        <span className="test-solved-pyq-row-main">
                                          <span className="test-solved-pyq-row-title">{subject}</span>
                                          {count > 0 && (
                                            <span className="test-solved-pyq-count-pill">
                                              {count} {count === 1 ? 'Q&A' : 'Q&As'}
                                            </span>
                                          )}
                                        </span>
                                        <ChevronArrow isOpen={false} />
                                      </button>
                                    );
                                  })}
                                </div>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        )}
      </div>

      {/* Add / Edit Solved PYQ Modal */}
      {isFormModalOpen && (
        <div
          className="modal-overlay solved-pyq-modal-overlay"
          role="dialog"
          aria-modal="true"
          aria-labelledby="test-solved-pyq-modal-title"
          onClick={closeFormModal}
        >
          <div
            className="modal-content confirmation-modal solved-pyq-modal"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="modal-header solved-pyq-modal-header">
              <h3 id="test-solved-pyq-modal-title">
                {editingPyqId ? 'Edit Solved PYQ' : 'Add Solved PYQ'}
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

                <div className="test-solved-pyq-meta-grid">
                  <label className="solved-pyq-field" htmlFor="test-pyq-course-input">
                    <span>Course <strong>*</strong></span>
                    <div className="solved-pyq-select-wrapper">
                      <select
                        id="test-pyq-course-input"
                        name="course"
                        value={formState.course}
                        onChange={handleModalCourseOrUniChange('course')}
                        required
                      >
                        <option value="">-- Select Course --</option>
                        {SOLVED_PYQ_COURSES.map((course) => (
                          <option key={course} value={course}>{course}</option>
                        ))}
                      </select>
                    </div>
                  </label>

                  <label className="solved-pyq-field" htmlFor="test-pyq-uni-input">
                    <span>University <strong>*</strong></span>
                    <div className="solved-pyq-select-wrapper">
                      <select
                        id="test-pyq-uni-input"
                        name="university"
                        value={formState.university}
                        onChange={handleModalCourseOrUniChange('university')}
                        required
                      >
                        <option value="">-- Select University --</option>
                        {SOLVED_PYQ_UNIVERSITIES.map((uni) => (
                          <option key={uni} value={uni}>{uni}</option>
                        ))}
                      </select>
                    </div>
                  </label>

                  <label className="solved-pyq-field" htmlFor="test-pyq-subject-input">
                    <span>Subject <strong>*</strong></span>
                    <div className="solved-pyq-select-wrapper">
                      <select
                        id="test-pyq-subject-input"
                        name="subject"
                        value={formState.subject}
                        onChange={handleFormFieldChange('subject')}
                        disabled={!formState.course || !formState.university}
                        required
                      >
                        <option value="">
                          {!formState.course || !formState.university
                            ? '-- Select Course & University --'
                            : '-- Select Subject --'}
                        </option>
                        {modalSubjectOptions.map((subject) => (
                          <option key={subject} value={subject}>{subject}</option>
                        ))}
                        <option value={CUSTOM_SUBJECT_VALUE}>+ Custom Subject...</option>
                      </select>
                    </div>
                  </label>
                </div>

                {formState.subject === CUSTOM_SUBJECT_VALUE && (
                  <label className="solved-pyq-field" htmlFor="test-pyq-custom-subject-input">
                    <span>Custom Subject Name <strong>*</strong></span>
                    <input
                      id="test-pyq-custom-subject-input"
                      type="text"
                      value={formState.customSubject}
                      onChange={handleFormFieldChange('customSubject')}
                      placeholder="Enter subject name..."
                      required
                    />
                  </label>
                )}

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
                    {modalYearOptions.map((year) => {
                      const isChecked = formState.years.includes(year);
                      const checkboxId = `test-pyq-year-${year.replace(/[^a-zA-Z0-9_-]/g, '_')}`;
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
                  inputId: 'test-pyq-question-input',
                  textareaRef: questionTextareaRef,
                  rows: 4,
                  placeholder: 'Enter the previous year question... Use <image>drive_link</image> to embed an inline image.',
                  previewClassName: 'solved-pyq-question-text'
                })}

                {renderPyqRichTextField({
                  field: 'solution',
                  label: 'Answer',
                  inputId: 'test-pyq-solution-input',
                  textareaRef: solutionTextareaRef,
                  rows: 7,
                  placeholder: 'Enter the complete answer... Use <image>drive_link</image> anywhere between text to place diagrams inline.',
                  previewClassName: 'solved-pyq-solution-text'
                })}

                <div className="solved-pyq-field solved-pyq-converter-section">
                  <label htmlFor="test-pyq-devlys-converter-input">
                    <span>DevLys 010 to Noto Sans Devnagari Converter</span>
                  </label>
                  <div className="solved-pyq-textarea-box solved-pyq-converter-box">
                    <textarea
                      id="test-pyq-devlys-converter-input"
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
        isOpen={Boolean(deleteTarget)}
        onClose={() => !deleting && setDeleteTarget(null)}
        onConfirm={handleDeleteConfirm}
        title="Delete Solved PYQ"
        message={
          deleteTarget
            ? `Are you sure you want to delete this Solved PYQ (${deleteTarget.course || ''} - ${deleteTarget.subject || ''}${deleteTargetYearsText ? `, ${deleteTargetYearsText}` : ''})? This action cannot be undone.`
            : ''
        }
        variant="danger"
        confirmLabel={deleting ? 'Deleting...' : 'Delete'}
        cancelLabel="Cancel"
      />
    </div>
  );
};

export default TestSolvedPyqs;
