const parseLocalIsoDate = (isoDate) => {
  const [year, month, day] = String(isoDate || '').split('-').map(Number);
  if (!year || !month || !day) return null;
  return new Date(year, month - 1, day);
};

export const formatTestingPageDate = (isoDate) => {
  const parsed = parseLocalIsoDate(isoDate);
  if (!parsed || Number.isNaN(parsed.getTime())) return 'N/A';
  return parsed.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
};

export const getTestingPageTimestamp = (isoDate) => {
  const parsed = parseLocalIsoDate(isoDate);
  return parsed && !Number.isNaN(parsed.getTime()) ? parsed.getTime() : 0;
};

/**
 * Single source of truth for active prototype/sandbox pages under src/testing/.
 * Update createdAt / lastModified (YYYY-MM-DD) when adding or modifying test pages.
 */
export const TESTING_PAGES = [
  {
    id: 'home-copy',
    tag: 'Idea 01',
    name: 'Copied Home Page',
    route: '/testing/home',
    createdAt: '2026-12-05',
    lastModified: '2026-12-05',
    description:
      'Editable copy of the ExamFobiya Home page with hero, course cards, New Arrivals, Best Sellers, and Spotlight releases.',
  },
  {
    id: 'solved-pyqs-redesign',
    tag: 'Idea 02',
    name: 'Solved PYQs Redesign',
    route: '/testing/solved-pyqs',
    createdAt: '2026-12-17',
    lastModified: '2026-12-17',
    description:
      'Redesigned Solved PYQs flow (PGDCA & DCA, Atal Bihari Vajpayee & CV Raman Universities, subject drill-down, open filter row, Show More, Other Subjects, and capture deterrents).',
  },
];
