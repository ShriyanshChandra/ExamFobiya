/**
 * Shared configuration and helpers for Solved PYQs: courses, universities,
 * subject mappings, and multi-year normalization/formatting.
 */

export const SOLVED_PYQ_COURSES = ['PGDCA', 'DCA'];

export const ATAL_BIHARI_UNIVERSITY = 'Atal Bihari Vajpayee University';
export const CV_RAMAN_UNIVERSITY = 'CV Raman University';

export const SOLVED_PYQ_UNIVERSITIES = [
  ATAL_BIHARI_UNIVERSITY,
  CV_RAMAN_UNIVERSITY
];

export const ABVU_SUBJECTS_BY_COURSE = {
  PGDCA: [
    'Fundamental of Computer and Information Technology',
    'PC-Package and Computerized Accounting',
    'Data Communication and Computer Network',
    'Programming using C & C++',
    'Relational Database Management System',
    'System Analysis and Design'
  ],
  DCA: [
    'Fundamentals Of Computer',
    'Windows and PC-Package',
    'Print Technology and Desktop Publishing',
    'Internet and Web Technology',
    'Programming in C',
    'Introduction to Operating System'
  ]
};

export const CVRU_SUBJECTS_BY_COURSE = {
  PGDCA: [
    'Fundamentals of Computers & Information Technology',
    'Windows & MS Office',
    'Programming Methodology & Programming in FoxPro',
    'Computer Network and Internet',
    'Communication Skills & Personality Development',
    'Object Oriented Programming with C++',
    'DBMS & SQL (With MS Access / MS SQL Server)',
    'Computerised Accounting with Tally',
    'Programming with VB.Net'
  ],
  DCA: [
    'Fundamentals of Computers & Information Technology',
    'Operating Systems (DOS, Windows, Linux)',
    'Computers in Office-I (MS Word & MS Excel)',
    'Computers in Office-II (MS PowerPoint, MS Access & MS Outlook)',
    'Communication Skills & Personality Development',
    'Introduction to Internet & Web Technology',
    'Introduction to Financial Accounting with Tally',
    'Programming with Visual Basic.Net',
    'Database Handling with FoxPro'
  ]
};

export const EMPTY_SUBJECT_QA_MESSAGE =
  'No Questions available right now for this subject. Please check again later in a few weeks.';

export const normalizeTextKey = (value) =>
  String(value ?? '')
    .trim()
    .replace(/\s+/g, ' ')
    .toLowerCase();

export const normalizeUniversityName = (value) => {
  const trimmed = String(value ?? '').trim().replace(/\s+/g, ' ');
  if (!trimmed) return '';
  const key = trimmed.toLowerCase();
  if (
    key === 'abvu' ||
    key === 'abvv' ||
    key === 'atal bihari vajapaye university' ||
    key === 'atal bihari vajpayee university' ||
    key === 'atal bihari vajpayee vishwavidyalaya'
  ) {
    return ATAL_BIHARI_UNIVERSITY;
  }
  if (
    key === 'cvru' ||
    key === 'cv raman university' ||
    key === 'c.v. raman university' ||
    key === 'dr. c.v. raman university' ||
    key === 'dr cv raman university'
  ) {
    return CV_RAMAN_UNIVERSITY;
  }
  return trimmed;
};

export const isSolvedPyqCourseEnabled = (course) =>
  SOLVED_PYQ_COURSES.includes(String(course ?? '').trim());

export const getUniversitiesForCourse = (course, solvedPyqs = []) => {
  if (!isSolvedPyqCourseEnabled(course)) return [];
  const list = [...SOLVED_PYQ_UNIVERSITIES];
  const seen = new Set(list.map(normalizeTextKey));

  solvedPyqs.forEach((item) => {
    if (String(item?.course ?? '').trim() !== course) return;
    const uni = normalizeUniversityName(item?.university);
    if (uni && !seen.has(normalizeTextKey(uni))) {
      seen.add(normalizeTextKey(uni));
      list.push(uni);
    }
  });

  return list;
};

export const getSubjectsForCourseAndUniversity = (course, university, solvedPyqs = []) => {
  const normalizedCourse = String(course ?? '').trim();
  const normalizedUniversity = normalizeUniversityName(university);
  if (!normalizedCourse || !normalizedUniversity) return [];

  const presetSubjects =
    normalizedUniversity === ATAL_BIHARI_UNIVERSITY
      ? ABVU_SUBJECTS_BY_COURSE[normalizedCourse] || []
      : normalizedUniversity === CV_RAMAN_UNIVERSITY
        ? CVRU_SUBJECTS_BY_COURSE[normalizedCourse] || []
        : [];

  const subjects = [...presetSubjects];
  const seenKeys = new Set(subjects.map(normalizeTextKey));

  solvedPyqs.forEach((item) => {
    if (String(item?.course ?? '').trim() !== normalizedCourse) return;
    if (normalizeUniversityName(item?.university) !== normalizedUniversity) return;
    const subject = String(item?.subject ?? '').trim().replace(/\s+/g, ' ');
    const key = normalizeTextKey(subject);
    if (key && !seenKeys.has(key)) {
      seenKeys.add(key);
      subjects.push(subject);
    }
  });

  return subjects;
};

export const parseYearTokens = (value) => {
  if (Array.isArray(value)) {
    return value.flatMap((entry) => parseYearTokens(entry));
  }
  return String(value ?? '')
    .split(/[,;]+/)
    .map((part) => part.trim())
    .filter(Boolean);
};

export const sortYearsDescending = (years) =>
  [...new Set(years.map((item) => String(item || '').trim()).filter(Boolean))].sort((a, b) => {
    const numA = Number(a);
    const numB = Number(b);
    if (Number.isFinite(numA) && Number.isFinite(numB) && numA !== numB) {
      return numB - numA;
    }
    return b.localeCompare(a);
  });

export const extractSolvedPyqYears = (pyqOrInput) => {
  if (!pyqOrInput) return [];
  if (Array.isArray(pyqOrInput) || typeof pyqOrInput !== 'object') {
    return sortYearsDescending(parseYearTokens(pyqOrInput));
  }
  if (Array.isArray(pyqOrInput.years)) {
    return sortYearsDescending(parseYearTokens(pyqOrInput.years));
  }
  return sortYearsDescending(parseYearTokens(pyqOrInput.year));
};

export const formatSolvedPyqYears = (pyqOrInput) =>
  extractSolvedPyqYears(pyqOrInput).join(', ');
