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
  {
    id: 'editorial-home-redesign',
    tag: 'Update 3.0',
    name: 'ExamFobiya 3.0 Suite (Desktop)',
    route: '/testing/redesign',
    createdAt: '2026-12-23',
    lastModified: '2026-12-23',
    description:
      'Complete ExamFobiya 3.0 desktop preview under /testing/redesign/*: Home, Books, Questions, Programming Solutions, Solved PYQs, Search, About, Wellness, Terms, Privacy, Login/Register, Reset Password, Settings, Admin Command Center, Welcome, Maintenance, and form editors. All navbar & footer links stay inside Testing Lab.',
  },
  {
    id: 'editorial-books-redesign',
    tag: '3.0 Page',
    name: '3.0 Books Catalog',
    route: '/testing/redesign/books',
    createdAt: '2026-12-23',
    lastModified: '2026-12-23',
    description: 'Desktop 4-column Books catalog with sticky left filter rail, search, sort, syllabus modal, and admin controls.',
  },
  {
    id: 'editorial-questions-redesign',
    tag: '3.0 Page',
    name: '3.0 Question Papers',
    route: '/testing/redesign/questions',
    createdAt: '2026-12-23',
    lastModified: '2026-12-23',
    description: 'Desktop Question Papers archive table with sticky course/subject/year rail, PDF viewer modal, and downloads.',
  },
  {
    id: 'editorial-code-redesign',
    tag: '3.0 Page',
    name: '3.0 Programming Solutions',
    route: '/testing/redesign/programming-solutions',
    createdAt: '2026-12-23',
    lastModified: '2026-12-23',
    description: 'Two-pane desktop code workspace with language pills, copyable JetBrains Mono blocks, sample I/O, and run guides.',
  },
  {
    id: 'editorial-solved-pyqs-redesign',
    tag: '3.0 Page',
    name: '3.0 Solved PYQs Workspace',
    route: '/testing/redesign/solved-pyqs',
    createdAt: '2026-12-23',
    lastModified: '2026-12-23',
    description:
      'Two-column Solved PYQs workspace with sticky filter rail, top subject context banner, university-filtered PYQs, bookmarks, and capture deterrents.',
  },
  {
    id: 'editorial-search-redesign',
    tag: '3.0 Page',
    name: '3.0 Unified Search',
    route: '/testing/redesign/search',
    createdAt: '2026-12-23',
    lastModified: '2026-12-23',
    description: 'Tabbed search across Books, Question Papers, Programming Solutions, and Solved PYQs.',
  },
  {
    id: 'editorial-about-redesign',
    tag: '3.0 Page',
    name: '3.0 About Us',
    route: '/testing/redesign/about',
    createdAt: '2026-12-23',
    lastModified: '2026-12-23',
    description: 'Redesigned About Us page with stats, mission split, programs grid, highlights, and team cards.',
  },
  {
    id: 'editorial-admin-redesign',
    tag: '3.0 Page',
    name: '3.0 Admin Command Center',
    route: '/testing/redesign/admin',
    createdAt: '2026-12-23',
    lastModified: '2026-12-23',
    description: 'Desktop Admin dashboard with KPIs, quick content actions, maintenance toggle, users, testing registry, errors, and API status.',
  },
  {
    id: 'editorial-settings-redesign',
    tag: '3.0 Page',
    name: '3.0 Settings',
    route: '/testing/redesign/settings',
    createdAt: '2026-12-23',
    lastModified: '2026-12-23',
    description: 'Two-column Settings page for profile username updates, security actions, and PWA install status.',
  },
  {
    id: 'editorial-bookmarks-redesign',
    tag: '3.0 Page',
    name: '3.0 Bookmarks',
    route: '/testing/redesign/bookmarks',
    createdAt: '2026-12-23',
    lastModified: '2026-12-23',
    description: 'Tabbed Bookmarks page showing locally saved Books, Questions, Code Solutions, and Solved PYQs.',
  },
  {
    id: 'editorial-auth-redesign',
    tag: '3.0 Page',
    name: '3.0 Sign In & Register',
    route: '/testing/redesign/login',
    createdAt: '2026-12-23',
    lastModified: '2026-12-23',
    description: 'Split editorial Login, Register, and Reset Password preview pages.',
  },
  {
    id: 'editorial-legal-redesign',
    tag: '3.0 Page',
    name: '3.0 Legal & Wellness',
    route: '/testing/redesign/terms',
    createdAt: '2026-12-23',
    lastModified: '2026-12-23',
    description: 'TOC-guided Terms & Conditions (/terms), Privacy Policy (/privacy), and Student Wellness (/wellness) inside the 3.0 shell.',
  },
];
