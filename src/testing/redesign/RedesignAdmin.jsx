import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useBooks } from '../../context/BookContext';
import { useQuestions } from '../../context/QuestionContext';
import {
  DEFAULT_ANALYTICS,
  DEFAULT_API_KEYS_DATA,
  fetchApiKeysStatus,
  getCachedAdminDashboardData,
  isAdminUser,
  startAdminDashboardParallelLoad,
  triggerApiKeyPing,
} from '../../services/AnalyticsService';
import { purgeErrorsFromFirebase, toggleErrorResolved } from '../../services/ErrorLoggerService';
import {
  deleteUserAccount,
  sendPasswordResetEmailToUser,
  updateUserRole,
} from '../../services/UserService';
import { getCachedMaintenanceMode, setMaintenanceMode } from '../../services/SystemSettingsService';
import { exportToCSV } from '../../utils/csvExporter';
import { isSolvedPyqCourseEnabled, normalizeUniversityName } from '../../utils/solvedPyqUtils';
import { TESTING_PAGES, formatTestingPageDate, getTestingPageTimestamp } from '../testingPages';
import ConfirmationModal from '../../components/ConfirmationModal';
import useSEO from '../../utils/useSEO';
import RedesignShell from './RedesignShell';
import { REDESIGN_ROUTES } from './redesignRoutes';
import './RedesignWorkspace.css';
import './RedesignAdmin.css';

const ROWS_PER_PAGE = 8;

const SEGMENT_COLORS = [
  '#2563eb',
  '#0891b2',
  '#7c3aed',
  '#d97706',
  '#059669',
  '#e11d48',
  '#4f46e5',
  '#dc2626',
];

const SortCaret = ({ active, direction }) => (
  <svg
    width="13"
    height="13"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.4"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={`ef-sort-caret${active ? ` is-active is-${direction}` : ''}`}
    aria-hidden="true"
  >
    <polyline points="18 15 12 9 6 15" />
  </svg>
);

const countByField = (items, getter) => {
  const map = new Map();
  (items || []).forEach((item) => {
    const key = String(getter(item) || 'Other').trim() || 'Other';
    map.set(key, (map.get(key) || 0) + 1);
  });
  return Array.from(map.entries())
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value);
};

const getUserTimestamp = (u) => {
  if (typeof u?.createdAt === 'number' && u.createdAt > 0) return u.createdAt;
  if (u?.joinedDate && u.joinedDate !== 'N/A') {
    const parsed = new Date(u.joinedDate).getTime();
    return Number.isNaN(parsed) ? 0 : parsed;
  }
  return 0;
};

const RedesignAdmin = () => {
  const { user, loading: authLoading } = useAuth();
  const { books } = useBooks();
  const { questionPdfs, solvedPyqs } = useQuestions({ subscribePdfs: true });
  const isRealAdmin = isAdminUser(user);

  const initialCache = useMemo(
    () => (isRealAdmin ? getCachedAdminDashboardData(user?.uid) : null),
    [isRealAdmin, user?.uid]
  );

  const [tab, setTab] = useState('overview');
  const [stats, setStats] = useState(() => initialCache?.stats || DEFAULT_ANALYTICS);
  const [apiKeysData, setApiKeysData] = useState(
    () => initialCache?.apiKeysData || DEFAULT_API_KEYS_DATA
  );
  const [users, setUsers] = useState([]);
  const [errors, setErrors] = useState([]);
  const [maintenance, setMaintenance] = useState(() => getCachedMaintenanceMode());

  const [loadingStats, setLoadingStats] = useState(() => !initialCache?.stats);
  const [loadingUsers, setLoadingUsers] = useState(true);
  const [loadingErrors, setLoadingErrors] = useState(true);
  const [loadingApiKeys, setLoadingApiKeys] = useState(() => !initialCache?.apiKeysData);

  const [togglingMaint, setTogglingMaint] = useState(false);
  const [confirmMaintOpen, setConfirmMaintOpen] = useState(false);
  const [feedback, setFeedback] = useState(null);

  // Users table controls
  const [userSearch, setUserSearch] = useState('');
  const [userSortField, setUserSortField] = useState('joinedDate');
  const [userSortDir, setUserSortDir] = useState('desc');
  const [userPage, setUserPage] = useState(1);
  const [openMenuUserId, setOpenMenuUserId] = useState(null);
  const [confirmRoleTarget, setConfirmRoleTarget] = useState(null);
  const [confirmResetTarget, setConfirmResetTarget] = useState(null);
  const [confirmDeleteTarget, setConfirmDeleteTarget] = useState(null);
  const [sendingResetEmail, setSendingResetEmail] = useState('');
  const [deletingUserId, setDeletingUserId] = useState('');

  // Testing lab table controls
  const [testingSearch, setTestingSearch] = useState('');
  const [testingSortField, setTestingSortField] = useState('lastModified');
  const [testingSortDir, setTestingSortDir] = useState('desc');
  const [testingPage, setTestingPage] = useState(1);

  // Errors tab controls
  const [errorView, setErrorView] = useState('active');
  const [errorPage, setErrorPage] = useState(1);
  const [expandedErrorId, setExpandedErrorId] = useState(null);
  const [confirmResolveTarget, setConfirmResolveTarget] = useState(null);
  const [confirmPurgeOpen, setConfirmPurgeOpen] = useState(false);
  const [purgingErrors, setPurgingErrors] = useState(false);

  // API keys controls
  const [pingingKeyId, setPingingKeyId] = useState(null);
  const [apiKeysPage, setApiKeysPage] = useState(1);

  useSEO({
    title: 'Admin Dashboard — ExamFobiya 3.0 Preview',
    description: 'Testing Lab preview of the ExamFobiya 3.0 desktop Admin Command Center.',
    path: REDESIGN_ROUTES.admin,
    noindex: true,
    nofollow: true,
  });

  const showNotice = (type, message) => {
    setFeedback({ type, message });
    window.setTimeout(() => {
      setFeedback((prev) => (prev?.message === message ? null : prev));
    }, 6500);
  };

  useEffect(() => {
    const handleOutside = (event) => {
      if (!event.target.closest('.ef-admin-action-menu-wrap')) {
        setOpenMenuUserId(null);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  useEffect(() => {
    if (authLoading || !isRealAdmin) {
      if (!authLoading) {
        setLoadingUsers(false);
        setLoadingErrors(false);
        setLoadingStats(false);
        setLoadingApiKeys(false);
      }
      return undefined;
    }

    const cached = getCachedAdminDashboardData(user?.uid);
    if (cached?.stats) {
      setStats(cached.stats);
      setLoadingStats(false);
    }
    if (cached?.apiKeysData) {
      setApiKeysData(cached.apiKeysData);
      setLoadingApiKeys(false);
    }

    const batch = startAdminDashboardParallelLoad(user);
    if (!batch) return undefined;

    let mounted = true;
    batch.analyticsPromise.then((res) => {
      if (!mounted) return;
      if (res?.ok || !cached?.stats) setStats(res?.value || DEFAULT_ANALYTICS);
      setLoadingStats(false);
    });
    batch.apiKeysPromise.then((res) => {
      if (!mounted) return;
      if (res?.ok || !cached?.apiKeysData) setApiKeysData(res?.value || DEFAULT_API_KEYS_DATA);
      setLoadingApiKeys(false);
    });
    batch.usersPromise.then((list) => {
      if (!mounted) return;
      setUsers(Array.isArray(list) ? list : []);
      setLoadingUsers(false);
    });
    batch.maintenancePromise.then((isMaint) => {
      if (!mounted || isMaint === null) return;
      setMaintenance(Boolean(isMaint));
    });
    batch.errorsPromise.then((list) => {
      if (!mounted) return;
      setErrors(Array.isArray(list) ? list : []);
      setLoadingErrors(false);
    });

    return () => {
      mounted = false;
    };
  }, [authLoading, isRealAdmin, user]);

  // Derived content metrics (with live Firestore fallback so UI is never blank)
  const totalSolutions = useMemo(
    () =>
      books.reduce((sum, b) => {
        if (Array.isArray(b.programmingSolutions) && b.programmingSolutions.length > 0) {
          return sum + b.programmingSolutions.length;
        }
        return sum + (b.hasProgrammingSolution ? 1 : 0);
      }, 0),
    [books]
  );

  const universitySolvedPyqs = useMemo(
    () =>
      (solvedPyqs || []).filter(
        (item) =>
          isSolvedPyqCourseEnabled(item?.course) &&
          Boolean(normalizeUniversityName(item?.university))
      ),
    [solvedPyqs]
  );

  const adminUsersCount = useMemo(() => users.filter((u) => u.role === 'admin').length, [users]);
  const regularUsersCount = useMemo(() => users.filter((u) => u.role !== 'admin').length, [users]);
  const unresolvedCount = useMemo(() => errors.filter((e) => !e.resolved).length, [errors]);
  const resolvedCount = useMemo(() => errors.filter((e) => e.resolved).length, [errors]);

  const distributionRows = useMemo(() => {
    const booksDist =
      Array.isArray(stats.genreData) && stats.genreData.length > 0
        ? stats.genreData
        : countByField(books, (b) => b.category || 'Uncategorized');
    const questionsDist =
      Array.isArray(stats.questionsData) && stats.questionsData.length > 0
        ? stats.questionsData
        : countByField(questionPdfs, (q) => q.course || 'General');
    const solutionRows = [];
    books.forEach((b) => {
      if (Array.isArray(b.programmingSolutions) && b.programmingSolutions.length > 0) {
        b.programmingSolutions.forEach((s) => solutionRows.push(s));
      } else if (b.programmingSolution && Object.keys(b.programmingSolution).length > 0) {
        solutionRows.push(b.programmingSolution);
      }
    });
    const codeDist =
      Array.isArray(stats.programmingData) && stats.programmingData.length > 0
        ? stats.programmingData
        : countByField(solutionRows, (s) => s.language || 'Other');
    const pyqDist =
      stats.hasSolvedPyqsData && Array.isArray(stats.solvedPyqsData) && stats.solvedPyqsData.length > 0
        ? stats.solvedPyqsData
        : countByField(universitySolvedPyqs, (p) => p.course || 'Other');

    return [
      { key: 'books', label: 'Books by Course', data: booksDist },
      { key: 'questions', label: 'Question PDFs', data: questionsDist },
      { key: 'code', label: 'Code Solutions by Language', data: codeDist },
      { key: 'pyqs', label: 'Solved PYQs by Course', data: pyqDist },
    ];
  }, [stats, books, questionPdfs, universitySolvedPyqs]);

  // Overview table: exactly 8 live operational metric rows
  const overviewRows = useMemo(
    () => [
      {
        metric: 'Total Registered Users',
        value: loadingUsers ? 'Loading...' : users.length,
        badge: 'Accounts',
        tone: 'ef-pill-accent',
        note: 'Loaded from Firestore users collection',
      },
      {
        metric: 'Administrator Accounts',
        value: loadingUsers ? 'Loading...' : adminUsersCount,
        badge: 'Privileged',
        tone: 'ef-pill-highlight',
        note: 'Users with role set to admin',
      },
      {
        metric: 'Standard Member Accounts',
        value: loadingUsers ? 'Loading...' : regularUsersCount,
        badge: 'Members',
        tone: 'ef-pill-neutral',
        note: 'Registered student accounts',
      },
      {
        metric: 'Total Textbooks',
        value: books.length,
        badge: 'Library',
        tone: 'ef-pill-accent',
        note: 'Active BCA, DCA & PGDCA books in catalog',
      },
      {
        metric: 'Question Papers (PDFs)',
        value: questionPdfs.length,
        badge: 'Archive',
        tone: 'ef-pill-accent',
        note: 'Published university exam paper PDFs',
      },
      {
        metric: 'Programming Solutions',
        value: totalSolutions,
        badge: 'Code',
        tone: 'ef-pill-neutral',
        note: 'Across C, C++, C#, Java & Python',
      },
      {
        metric: 'Solved PYQs',
        value: universitySolvedPyqs.length,
        badge: 'Q&A',
        tone: 'ef-pill-highlight',
        note: 'Enabled courses with assigned university',
      },
      {
        metric: 'Active Client Errors',
        value: loadingErrors ? 'Loading...' : unresolvedCount,
        badge: unresolvedCount > 0 ? 'Needs Review' : 'Healthy',
        tone: unresolvedCount > 0 ? 'ef-pill-highlight' : 'ef-pill-success',
        note: `${resolvedCount} resolved in history`,
      },
    ],
    [
      loadingUsers,
      users.length,
      adminUsersCount,
      regularUsersCount,
      books.length,
      questionPdfs.length,
      totalSolutions,
      universitySolvedPyqs.length,
      loadingErrors,
      unresolvedCount,
      resolvedCount,
    ]
  );

  // User sorting, filtering & 8-row pagination
  const handleUserSort = (field) => {
    if (userSortField === field) {
      setUserSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setUserSortField(field);
      setUserSortDir(field === 'joinedDate' ? 'desc' : 'asc');
    }
  };

  const filteredUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    const list = users.filter(
      (u) =>
        !q ||
        (u.username && u.username.toLowerCase().includes(q)) ||
        (u.email && u.email.toLowerCase().includes(q)) ||
        (u.role && u.role.toLowerCase().includes(q))
    );

    return [...list].sort((a, b) => {
      let comp = 0;
      if (userSortField === 'username') {
        const aName = (a.username || a.email || '').trim().toLowerCase();
        const bName = (b.username || b.email || '').trim().toLowerCase();
        comp = aName.localeCompare(bName);
      } else if (userSortField === 'role') {
        const aRole = (a.role || 'user').trim().toLowerCase();
        const bRole = (b.role || 'user').trim().toLowerCase();
        comp = aRole.localeCompare(bRole);
        if (comp === 0) {
          comp = (a.username || '').localeCompare(b.username || '');
        }
      } else if (userSortField === 'joinedDate') {
        comp = getUserTimestamp(a) - getUserTimestamp(b);
      }
      return userSortDir === 'asc' ? comp : -comp;
    });
  }, [users, userSearch, userSortField, userSortDir]);

  useEffect(() => {
    setUserPage(1);
  }, [userSearch, userSortField, userSortDir]);

  const totalUserPages = Math.max(1, Math.ceil(filteredUsers.length / ROWS_PER_PAGE));
  const paginatedUsers = useMemo(() => {
    const start = (userPage - 1) * ROWS_PER_PAGE;
    return filteredUsers.slice(start, start + ROWS_PER_PAGE);
  }, [filteredUsers, userPage]);

  // Testing lab sorting & 8-row pagination
  const handleTestingSort = (field) => {
    if (testingSortField === field) {
      setTestingSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setTestingSortField(field);
      setTestingSortDir(field === 'lastModified' ? 'desc' : 'asc');
    }
  };

  const filteredTestingPages = useMemo(() => {
    const q = testingSearch.trim().toLowerCase();
    const list = TESTING_PAGES.filter(
      (page) =>
        !q ||
        page.name.toLowerCase().includes(q) ||
        page.route.toLowerCase().includes(q) ||
        (page.tag && page.tag.toLowerCase().includes(q))
    );
    return [...list].sort((a, b) => {
      let comp = 0;
      if (testingSortField === 'name') {
        comp = a.name.toLowerCase().localeCompare(b.name.toLowerCase());
      } else if (testingSortField === 'createdAt') {
        comp = getTestingPageTimestamp(a.createdAt) - getTestingPageTimestamp(b.createdAt);
      } else {
        comp = getTestingPageTimestamp(a.lastModified) - getTestingPageTimestamp(b.lastModified);
      }
      return testingSortDir === 'asc' ? comp : -comp;
    });
  }, [testingSearch, testingSortField, testingSortDir]);

  useEffect(() => {
    setTestingPage(1);
  }, [testingSearch, testingSortField, testingSortDir]);

  const totalTestingPages = Math.max(1, Math.ceil(filteredTestingPages.length / ROWS_PER_PAGE));
  const paginatedTestingPages = useMemo(() => {
    const start = (testingPage - 1) * ROWS_PER_PAGE;
    return filteredTestingPages.slice(start, start + ROWS_PER_PAGE);
  }, [filteredTestingPages, testingPage]);

  // Errors filtering & 8-row pagination
  const filteredErrors = useMemo(
    () => errors.filter((e) => (errorView === 'history' ? e.resolved : !e.resolved)),
    [errors, errorView]
  );

  useEffect(() => {
    setErrorPage(1);
  }, [errorView]);

  const totalErrorPages = Math.max(1, Math.ceil(filteredErrors.length / ROWS_PER_PAGE));
  const paginatedErrors = useMemo(() => {
    const start = (errorPage - 1) * ROWS_PER_PAGE;
    return filteredErrors.slice(start, start + ROWS_PER_PAGE);
  }, [filteredErrors, errorPage]);

  // API keys pagination (8 rows)
  const apiKeysList = Array.isArray(apiKeysData?.keys) ? apiKeysData.keys : [];
  const totalApiKeyPages = Math.max(1, Math.ceil(apiKeysList.length / ROWS_PER_PAGE));
  const paginatedApiKeys = useMemo(() => {
    const start = (apiKeysPage - 1) * ROWS_PER_PAGE;
    return apiKeysList.slice(start, start + ROWS_PER_PAGE);
  }, [apiKeysList, apiKeysPage]);

  // Actions
  const handleConfirmMaintenance = async () => {
    setConfirmMaintOpen(false);
    setTogglingMaint(true);
    try {
      const next = !maintenance;
      await setMaintenanceMode(next);
      setMaintenance(next);
      showNotice(
        'success',
        `System Maintenance Mode is now ${next ? 'ENABLED' : 'DISABLED'}.`
      );
    } catch (err) {
      showNotice('error', err?.message || 'Failed to update maintenance mode.');
    } finally {
      setTogglingMaint(false);
    }
  };

  const handleConfirmRoleChange = async () => {
    if (!confirmRoleTarget) return;
    const { id: userId, username, email, currentRole } = confirmRoleTarget;
    setConfirmRoleTarget(null);
    const newRole = currentRole === 'admin' ? 'user' : 'admin';

    setUsers((prev) => prev.map((u) => (u.id === userId ? { ...u, role: newRole } : u)));
    try {
      await updateUserRole(userId, newRole, email, username);
      showNotice(
        'success',
        `User "${username}" ${newRole === 'admin' ? 'promoted to Admin' : 'demoted to User'}.`
      );
    } catch (err) {
      setUsers((prev) => prev.map((u) => (u.id === userId ? { ...u, role: currentRole } : u)));
      showNotice('error', err?.message || `Failed to update role for "${username}".`);
    }
  };

  const handleConfirmResetPassword = async () => {
    if (!confirmResetTarget) return;
    const { email, username } = confirmResetTarget;
    setConfirmResetTarget(null);
    setSendingResetEmail(email);
    try {
      const res = await sendPasswordResetEmailToUser(email);
      showNotice('success', res?.message || `Password reset email sent to "${username}".`);
    } catch (err) {
      showNotice('error', err?.message || 'Failed to send password reset email.');
    } finally {
      setSendingResetEmail('');
    }
  };

  const handleConfirmDeleteUser = async () => {
    if (!confirmDeleteTarget) return;
    const { id: userId, username, email } = confirmDeleteTarget;
    setConfirmDeleteTarget(null);
    setDeletingUserId(userId);
    try {
      await deleteUserAccount(userId);
      setUsers((prev) => prev.filter((u) => u.id !== userId));
      showNotice('success', `Deleted account "${username}" (${email}).`);
    } catch (err) {
      showNotice('error', err?.message || 'Failed to delete user account.');
    } finally {
      setDeletingUserId('');
    }
  };

  const handleConfirmToggleResolved = async () => {
    if (!confirmResolveTarget) return;
    const { id, currentResolved } = confirmResolveTarget;
    setConfirmResolveTarget(null);
    const nextStatus = !currentResolved;
    setErrors((prev) => prev.map((e) => (e.id === id ? { ...e, resolved: nextStatus } : e)));
    try {
      await toggleErrorResolved(id, nextStatus);
      showNotice('success', nextStatus ? 'Error marked as resolved.' : 'Error reopened.');
    } catch {
      setErrors((prev) => prev.map((e) => (e.id === id ? { ...e, resolved: currentResolved } : e)));
      showNotice('error', 'Failed to update error status.');
    }
  };

  const handleConfirmPurgeErrors = async () => {
    setConfirmPurgeOpen(false);
    setPurgingErrors(true);
    try {
      const count = await purgeErrorsFromFirebase(true);
      setErrors((prev) => prev.filter((e) => !e.resolved));
      showNotice('success', `Purged ${count} resolved error log(s).`);
    } catch {
      showNotice('error', 'Failed to purge resolved error logs.');
    } finally {
      setPurgingErrors(false);
    }
  };

  const handlePingKey = async (targetId) => {
    setPingingKeyId(targetId);
    try {
      await triggerApiKeyPing(targetId);
      const updated = await fetchApiKeysStatus();
      setApiKeysData(updated);
      showNotice('success', targetId === 'all' ? 'All API keys pinged.' : 'API key ping completed.');
    } catch (err) {
      showNotice('error', err?.message || 'Failed to ping API key.');
    } finally {
      setPingingKeyId(null);
    }
  };

  const handleExportUsers = () => {
    if (users.length === 0) {
      showNotice('error', 'No registered users available to export.');
      return;
    }
    const ok = exportToCSV(
      'examfobiya_users_list',
      users.map((u) => ({
        'User ID': u.id,
        Username: u.username,
        Email: u.email,
        Role: u.role,
        'Joined Date': u.joinedDate,
      }))
    );
    if (ok) showNotice('success', 'Exported registered users to CSV.');
  };

  const handleExportAnalytics = () => {
    const ok = exportToCSV(
      'examfobiya_analytics_report',
      overviewRows.map((row) => ({
        Metric: row.metric,
        Value: row.value,
        Category: row.badge,
        Notes: row.note,
      }))
    );
    if (ok) showNotice('success', 'Exported analytics summary to CSV.');
  };

  const renderPagination = (page, totalPages, totalItems, label, onPageChange) => {
    if (totalItems <= ROWS_PER_PAGE) return null;
    const start = (page - 1) * ROWS_PER_PAGE + 1;
    const end = Math.min(page * ROWS_PER_PAGE, totalItems);
    return (
      <div className="ef-admin-pagination">
        <span className="ef-admin-page-info">
          Showing {start}–{end} of {totalItems} {label}
        </span>
        <div className="ef-admin-page-btns">
          <button
            type="button"
            className="ef-btn ef-btn-outline ef-btn-sm"
            disabled={page <= 1}
            onClick={() => onPageChange(Math.max(1, page - 1))}
          >
            Previous
          </button>
          <span className="ef-admin-page-num">
            Page {page} of {totalPages}
          </span>
          <button
            type="button"
            className="ef-btn ef-btn-outline ef-btn-sm"
            disabled={page >= totalPages}
            onClick={() => onPageChange(Math.min(totalPages, page + 1))}
          >
            Next
          </button>
        </div>
      </div>
    );
  };

  return (
    <RedesignShell>
      <div className="ef-ws-page ef-admin-page">
        <div className="ef-container-wide">
          {/* Header */}
          <header className="ef-admin-hero">
            <div className="ef-admin-hero-copy">
              <div className="ef-admin-kicker-row">
                <span className="ef-ws-kicker">Administration</span>
                <span className={`ef-admin-live-pill${maintenance ? ' is-warn' : ''}`}>
                  <span className="ef-admin-live-dot" aria-hidden="true" />
                  <span>{maintenance ? 'Maintenance Active' : 'System Operational'}</span>
                </span>
              </div>
              <h1 className="ef-ws-title">Command Center</h1>
              <p className="ef-ws-subtitle">
                Monitor platform inventory, manage user access roles, inspect client errors, and control sandbox modules.
              </p>
            </div>

            <div className="ef-admin-hero-actions">
              <button type="button" className="ef-btn ef-btn-outline ef-btn-sm" onClick={handleExportUsers}>
                Export Users
              </button>
              <button type="button" className="ef-btn ef-btn-outline ef-btn-sm" onClick={handleExportAnalytics}>
                Export Report
              </button>
              <Link to="/admin" className="ef-btn ef-btn-primary ef-btn-sm">
                Open Classic Admin
              </Link>
            </div>
          </header>

          {feedback && (
            <div
              className={`ef-admin-banner is-${feedback.type}`}
              role="status"
              aria-live="polite"
            >
              <span>{feedback.message}</span>
              <button
                type="button"
                className="ef-admin-banner-close"
                onClick={() => setFeedback(null)}
                aria-label="Dismiss notification"
              >
                &times;
              </button>
            </div>
          )}

          {/* 5-card KPI Ribbon */}
          <section className="ef-admin-kpis" aria-label="Platform key metrics">
            <article className="ef-admin-kpi is-indigo">
              <div className="ef-admin-kpi-head">
                <span className="ef-admin-kpi-label">Total Users</span>
                <span className="ef-admin-kpi-icon" aria-hidden="true">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                    <circle cx="9" cy="7" r="4" />
                    <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
                    <path d="M16 3.13a4 4 0 0 1 0 7.75" />
                  </svg>
                </span>
              </div>
              <strong className="ef-admin-kpi-value">{loadingUsers ? '—' : users.length}</strong>
              <span className="ef-admin-kpi-meta">
                {loadingUsers ? 'Syncing users...' : `${adminUsersCount} admin · ${regularUsersCount} user`}
              </span>
            </article>

            <article className="ef-admin-kpi is-blue">
              <div className="ef-admin-kpi-head">
                <span className="ef-admin-kpi-label">Total Textbooks</span>
                <span className="ef-admin-kpi-icon" aria-hidden="true">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
                    <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
                  </svg>
                </span>
              </div>
              <strong className="ef-admin-kpi-value">{books.length}</strong>
              <span className="ef-admin-kpi-meta">Catalog &amp; syllabus index</span>
            </article>

            <article className="ef-admin-kpi is-cyan">
              <div className="ef-admin-kpi-head">
                <span className="ef-admin-kpi-label">Question PDFs</span>
                <span className="ef-admin-kpi-icon" aria-hidden="true">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                    <polyline points="14 2 14 8 20 8" />
                    <line x1="16" y1="13" x2="8" y2="13" />
                    <line x1="16" y1="17" x2="8" y2="17" />
                  </svg>
                </span>
              </div>
              <strong className="ef-admin-kpi-value">{questionPdfs.length}</strong>
              <span className="ef-admin-kpi-meta">University paper bank</span>
            </article>

            <article className="ef-admin-kpi is-emerald">
              <div className="ef-admin-kpi-head">
                <span className="ef-admin-kpi-label">Code Solutions</span>
                <span className="ef-admin-kpi-icon" aria-hidden="true">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="16 18 22 12 16 6" />
                    <polyline points="8 6 2 12 8 18" />
                  </svg>
                </span>
              </div>
              <strong className="ef-admin-kpi-value">{totalSolutions}</strong>
              <span className="ef-admin-kpi-meta">C, C++, C#, Java &amp; Python</span>
            </article>

            <article className="ef-admin-kpi is-amber">
              <div className="ef-admin-kpi-head">
                <span className="ef-admin-kpi-label">Solved PYQs</span>
                <span className="ef-admin-kpi-icon" aria-hidden="true">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M9 11l3 3L22 4" />
                    <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
                  </svg>
                </span>
              </div>
              <strong className="ef-admin-kpi-value">{universitySolvedPyqs.length}</strong>
              <span className="ef-admin-kpi-meta">
                {unresolvedCount > 0 ? `${unresolvedCount} open error log(s)` : 'Verified Q&A records'}
              </span>
            </article>
          </section>

          {/* Mid Analytical Grid: Distribution + Actions/Maintenance */}
          <section className="ef-admin-mid-grid">
            <div className="ef-admin-panel">
              <div className="ef-admin-panel-head">
                <div>
                  <span className="ef-ws-kicker">Distribution</span>
                  <h2>Content Mix</h2>
                </div>
                <span className="ef-pill ef-pill-neutral">
                  {loadingStats ? 'Syncing' : 'Live Snapshot'}
                </span>
              </div>

              <div className="ef-dist-stack">
                {distributionRows.map((row) => {
                  const total = row.data.reduce((sum, item) => sum + item.value, 0);
                  return (
                    <div key={row.key} className="ef-dist-row">
                      <div className="ef-dist-head">
                        <span className="ef-dist-label">{row.label}</span>
                        <span className="ef-dist-total">{total}</span>
                      </div>
                      <div className="ef-dist-track">
                        {total === 0 ? (
                          <div className="ef-dist-empty">No records</div>
                        ) : (
                          row.data.map((item, idx) => {
                            const pct = (item.value / total) * 100;
                            if (pct < 1) return null;
                            return (
                              <div
                                key={item.name}
                                className="ef-dist-seg"
                                style={{
                                  width: `${pct}%`,
                                  backgroundColor: SEGMENT_COLORS[idx % SEGMENT_COLORS.length],
                                }}
                                title={`${item.name}: ${item.value} (${pct.toFixed(1)}%)`}
                              />
                            );
                          })
                        )}
                      </div>
                      {total > 0 && (
                        <div className="ef-dist-legend">
                          {row.data.slice(0, 6).map((item, idx) => (
                            <span key={item.name} className="ef-dist-legend-item">
                              <span
                                className="ef-dist-dot"
                                style={{ backgroundColor: SEGMENT_COLORS[idx % SEGMENT_COLORS.length] }}
                              />
                              <span>{item.name}</span>
                              <strong>{item.value}</strong>
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="ef-admin-side-stack">
              <div className="ef-admin-panel">
                <div className="ef-admin-panel-head">
                  <div>
                    <span className="ef-ws-kicker">Shortcuts</span>
                    <h2>Quick Actions</h2>
                  </div>
                </div>
                <div className="ef-admin-actions-grid">
                  <Link to={REDESIGN_ROUTES.addBook} className="ef-admin-action-card">
                    <span className="ef-admin-action-icon" aria-hidden="true">
                      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <line x1="12" y1="5" x2="12" y2="19" />
                        <line x1="5" y1="12" x2="19" y2="12" />
                      </svg>
                    </span>
                    <div>
                      <strong>Add New Book</strong>
                      <span>Textbook &amp; syllabus</span>
                    </div>
                  </Link>
                  <Link to={REDESIGN_ROUTES.uploadQuestions} className="ef-admin-action-card">
                    <span className="ef-admin-action-icon" aria-hidden="true">
                      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                        <polyline points="17 8 12 3 7 8" />
                        <line x1="12" y1="3" x2="12" y2="15" />
                      </svg>
                    </span>
                    <div>
                      <strong>Upload Question PDF</strong>
                      <span>Exam paper bank</span>
                    </div>
                  </Link>
                  <Link to={REDESIGN_ROUTES.addProgrammingSolution} className="ef-admin-action-card">
                    <span className="ef-admin-action-icon" aria-hidden="true">
                      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <polyline points="16 18 22 12 16 6" />
                        <polyline points="8 6 2 12 8 18" />
                      </svg>
                    </span>
                    <div>
                      <strong>Add Code Solution</strong>
                      <span>5 languages supported</span>
                    </div>
                  </Link>
                  <Link to="/testing/solved-pyqs" className="ef-admin-action-card">
                    <span className="ef-admin-action-icon" aria-hidden="true">
                      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M12 20h9" />
                        <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
                      </svg>
                    </span>
                    <div>
                      <strong>Manage Solved PYQs</strong>
                      <span>Open Q&amp;A editor</span>
                    </div>
                  </Link>
                </div>
              </div>

              <div className={`ef-admin-panel ef-admin-maint-panel${maintenance ? ' is-active' : ''}`}>
                <div className="ef-admin-maint-copy">
                  <div className="ef-admin-kicker-row">
                    <strong>Maintenance Mode</strong>
                    <span className={`ef-pill ${maintenance ? 'ef-pill-highlight' : 'ef-pill-success'}`}>
                      {maintenance ? 'Active' : 'Off'}
                    </span>
                  </div>
                  <p>
                    {maintenance
                      ? 'Standard users are currently routed to the maintenance notice. Admins retain access.'
                      : 'Platform is live for all visitors and students.'}
                  </p>
                </div>
                <button
                  type="button"
                  className={`ef-btn ${maintenance ? 'ef-btn-danger-outline' : 'ef-btn-outline'} ef-btn-sm`}
                  onClick={() => setConfirmMaintOpen(true)}
                  disabled={togglingMaint || !isRealAdmin}
                >
                  {togglingMaint
                    ? 'Updating...'
                    : maintenance
                      ? 'Disable Maintenance'
                      : 'Enable Maintenance'}
                </button>
              </div>
            </div>
          </section>

          {/* Bottom Tabbed Overview Console (8 rows per view) */}
          <section className="ef-admin-console" aria-label="Administrative records">
            <div className="ef-admin-console-head">
              <div className="ef-admin-tabs" role="tablist" aria-label="Dashboard sections">
                {[
                  ['overview', `Overview (${overviewRows.length})`],
                  ['users', `Users (${users.length})`],
                  ['testing', `Testing Lab (${TESTING_PAGES.length})`],
                  ['errors', `Client Errors (${unresolvedCount})`],
                  ['keys', `API Status (${apiKeysList.length})`],
                ].map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    role="tab"
                    aria-selected={tab === key}
                    className={`ef-admin-tab${tab === key ? ' is-active' : ''}`}
                    onClick={() => setTab(key)}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {tab === 'overview' && (
              <div className="ef-table-card ef-admin-table-card">
                <table className="ef-table ef-admin-table">
                  <thead>
                    <tr>
                      <th>Metric</th>
                      <th>Category</th>
                      <th>Value</th>
                      <th>Notes</th>
                    </tr>
                  </thead>
                  <tbody>
                    {overviewRows.slice(0, ROWS_PER_PAGE).map((row) => (
                      <tr key={row.metric}>
                        <td className="ef-table-subject">{row.metric}</td>
                        <td>
                          <span className={`ef-pill ${row.tone}`}>{row.badge}</span>
                        </td>
                        <td className="ef-admin-num-cell">{row.value}</td>
                        <td className="ef-table-sub">{row.note}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {tab === 'users' && (
              <div className="ef-table-card ef-admin-table-card ef-admin-table-visible">
                <div className="ef-admin-table-toolbar">
                  <div className="ef-ws-search-box ef-admin-search">
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <circle cx="11" cy="11" r="8" />
                      <line x1="21" y1="21" x2="16.65" y2="16.65" />
                    </svg>
                    <input
                      id="ef-admin-user-search"
                      type="search"
                      value={userSearch}
                      onChange={(e) => setUserSearch(e.target.value)}
                      placeholder="Search users by name, email, or role..."
                      aria-label="Search registered users"
                    />
                  </div>

                  <div className="ef-admin-sort-group" aria-label="Sort users">
                    <span className="ef-admin-sort-label">Sort:</span>
                    {[
                      ['username', 'Name'],
                      ['role', 'Role'],
                      ['joinedDate', 'Joined Date'],
                    ].map(([field, label]) => (
                      <button
                        key={field}
                        type="button"
                        className={`ef-ws-chip${userSortField === field ? ' is-active' : ''}`}
                        onClick={() => handleUserSort(field)}
                      >
                        <span>{label}</span>
                        <SortCaret active={userSortField === field} direction={userSortDir} />
                      </button>
                    ))}
                  </div>
                </div>

                <table className="ef-table ef-admin-table">
                  <thead>
                    <tr>
                      <th>
                        <button
                          type="button"
                          className={`ef-th-sort-btn${userSortField === 'username' ? ' is-active' : ''}`}
                          onClick={() => handleUserSort('username')}
                        >
                          <span>Name</span>
                          <SortCaret active={userSortField === 'username'} direction={userSortDir} />
                        </button>
                      </th>
                      <th>Email</th>
                      <th>
                        <button
                          type="button"
                          className={`ef-th-sort-btn${userSortField === 'role' ? ' is-active' : ''}`}
                          onClick={() => handleUserSort('role')}
                        >
                          <span>Role</span>
                          <SortCaret active={userSortField === 'role'} direction={userSortDir} />
                        </button>
                      </th>
                      <th>
                        <button
                          type="button"
                          className={`ef-th-sort-btn${userSortField === 'joinedDate' ? ' is-active' : ''}`}
                          onClick={() => handleUserSort('joinedDate')}
                        >
                          <span>Joined Date</span>
                          <SortCaret active={userSortField === 'joinedDate'} direction={userSortDir} />
                        </button>
                      </th>
                      <th style={{ textAlign: 'right' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {loadingUsers ? (
                      <tr>
                        <td colSpan={5} className="ef-admin-empty-cell">Loading users...</td>
                      </tr>
                    ) : paginatedUsers.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="ef-admin-empty-cell">No users matched your search.</td>
                      </tr>
                    ) : (
                      paginatedUsers.map((u, idx) => {
                        const isAdminRole = u.role === 'admin';
                        const initial = (u.username || u.email || 'U').charAt(0).toUpperCase();
                        const isDropup = idx >= paginatedUsers.length - 2 && paginatedUsers.length > 3;

                        return (
                          <tr key={u.id}>
                            <td>
                              <div className="ef-admin-user-cell">
                                <span
                                  className={`ef-admin-avatar${isAdminRole ? ' is-admin' : ''}`}
                                  aria-hidden="true"
                                >
                                  {initial}
                                </span>
                                <span className="ef-table-subject">{u.username}</span>
                              </div>
                            </td>
                            <td>{u.email}</td>
                            <td>
                              <span
                                className={`ef-pill ${isAdminRole ? 'ef-pill-highlight' : 'ef-pill-neutral'}`}
                              >
                                {isAdminRole ? 'Admin' : 'User'}
                              </span>
                            </td>
                            <td className="ef-admin-date-cell">{u.joinedDate}</td>
                            <td style={{ textAlign: 'right' }}>
                              <div className="ef-admin-action-menu-wrap">
                                <button
                                  type="button"
                                  className="ef-btn ef-btn-outline ef-btn-sm ef-admin-action-trigger"
                                  disabled={!isRealAdmin}
                                  aria-expanded={openMenuUserId === u.id}
                                  onClick={(event) => {
                                    event.stopPropagation();
                                    setOpenMenuUserId((prev) => (prev === u.id ? null : u.id));
                                  }}
                                >
                                  <span>Actions</span>
                                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                    <polyline points="6 9 12 15 18 9" />
                                  </svg>
                                </button>

                                {openMenuUserId === u.id && (
                                  <div
                                    className={`ef-admin-action-menu${isDropup ? ' is-dropup' : ''}`}
                                    role="menu"
                                  >
                                    <button
                                      type="button"
                                      role="menuitem"
                                      className="ef-admin-menu-item"
                                      onClick={() => {
                                        setOpenMenuUserId(null);
                                        setConfirmRoleTarget({
                                          id: u.id,
                                          username: u.username,
                                          email: u.email,
                                          currentRole: u.role,
                                        });
                                      }}
                                    >
                                      {isAdminRole ? 'Demote to User' : 'Promote to Admin'}
                                    </button>
                                    <button
                                      type="button"
                                      role="menuitem"
                                      className="ef-admin-menu-item"
                                      disabled={sendingResetEmail === u.email}
                                      onClick={() => {
                                        setOpenMenuUserId(null);
                                        setConfirmResetTarget({
                                          id: u.id,
                                          username: u.username,
                                          email: u.email,
                                        });
                                      }}
                                    >
                                      {sendingResetEmail === u.email
                                        ? 'Sending Reset Email...'
                                        : 'Send Reset Password Email'}
                                    </button>
                                    <div className="ef-admin-menu-sep" />
                                    <button
                                      type="button"
                                      role="menuitem"
                                      className="ef-admin-menu-item is-danger"
                                      disabled={deletingUserId === u.id}
                                      onClick={() => {
                                        setOpenMenuUserId(null);
                                        setConfirmDeleteTarget({
                                          id: u.id,
                                          username: u.username,
                                          email: u.email,
                                        });
                                      }}
                                    >
                                      {deletingUserId === u.id ? 'Deleting...' : 'Delete Account'}
                                    </button>
                                  </div>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>

                {renderPagination(userPage, totalUserPages, filteredUsers.length, 'users', setUserPage)}
              </div>
            )}

            {tab === 'testing' && (
              <div className="ef-table-card ef-admin-table-card">
                <div className="ef-admin-table-toolbar">
                  <div className="ef-ws-search-box ef-admin-search">
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <circle cx="11" cy="11" r="8" />
                      <line x1="21" y1="21" x2="16.65" y2="16.65" />
                    </svg>
                    <input
                      id="ef-admin-testing-search"
                      type="search"
                      value={testingSearch}
                      onChange={(e) => setTestingSearch(e.target.value)}
                      placeholder="Search testing pages by name, route, or tag..."
                      aria-label="Search testing lab pages"
                    />
                  </div>
                </div>

                <table className="ef-table ef-admin-table">
                  <thead>
                    <tr>
                      <th>Tag</th>
                      <th>
                        <button
                          type="button"
                          className={`ef-th-sort-btn${testingSortField === 'name' ? ' is-active' : ''}`}
                          onClick={() => handleTestingSort('name')}
                        >
                          <span>Page Name</span>
                          <SortCaret active={testingSortField === 'name'} direction={testingSortDir} />
                        </button>
                      </th>
                      <th>Route</th>
                      <th>
                        <button
                          type="button"
                          className={`ef-th-sort-btn${testingSortField === 'lastModified' ? ' is-active' : ''}`}
                          onClick={() => handleTestingSort('lastModified')}
                        >
                          <span>Last Modified</span>
                          <SortCaret active={testingSortField === 'lastModified'} direction={testingSortDir} />
                        </button>
                      </th>
                      <th style={{ textAlign: 'right' }}>Open</th>
                    </tr>
                  </thead>
                  <tbody>
                    {paginatedTestingPages.map((page) => (
                      <tr key={page.id}>
                        <td><span className="ef-pill ef-pill-accent">{page.tag}</span></td>
                        <td className="ef-table-subject">{page.name}</td>
                        <td><code className="ef-admin-code">{page.route}</code></td>
                        <td className="ef-admin-date-cell">{formatTestingPageDate(page.lastModified)}</td>
                        <td style={{ textAlign: 'right' }}>
                          <Link to={page.route} className="ef-btn ef-btn-outline ef-btn-sm">
                            Open
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                {renderPagination(
                  testingPage,
                  totalTestingPages,
                  filteredTestingPages.length,
                  'pages',
                  setTestingPage
                )}
              </div>
            )}

            {tab === 'errors' && (
              <div className="ef-table-card ef-admin-table-card">
                <div className="ef-admin-table-toolbar">
                  <div className="ef-admin-sort-group">
                    <button
                      type="button"
                      className={`ef-ws-chip${errorView === 'active' ? ' is-active' : ''}`}
                      onClick={() => setErrorView('active')}
                    >
                      Active ({unresolvedCount})
                    </button>
                    <button
                      type="button"
                      className={`ef-ws-chip${errorView === 'history' ? ' is-active' : ''}`}
                      onClick={() => setErrorView('history')}
                    >
                      History ({resolvedCount})
                    </button>
                  </div>

                  {resolvedCount > 0 && (
                    <button
                      type="button"
                      className="ef-btn ef-btn-danger-outline ef-btn-sm"
                      disabled={purgingErrors || !isRealAdmin}
                      onClick={() => setConfirmPurgeOpen(true)}
                    >
                      {purgingErrors ? 'Purging...' : `Purge Resolved (${resolvedCount})`}
                    </button>
                  )}
                </div>

                <table className="ef-table ef-admin-table">
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Type</th>
                      <th>Message</th>
                      <th>Status</th>
                      <th style={{ textAlign: 'right' }}>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {loadingErrors ? (
                      <tr><td colSpan={5} className="ef-admin-empty-cell">Loading error logs...</td></tr>
                    ) : paginatedErrors.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="ef-admin-empty-cell">
                          {errorView === 'history'
                            ? 'No resolved error history.'
                            : 'No active client errors recorded.'}
                        </td>
                      </tr>
                    ) : (
                      paginatedErrors.map((err) => {
                        const isExpanded = expandedErrorId === err.id;
                        return (
                          <React.Fragment key={err.id}>
                            <tr>
                              <td className="ef-admin-date-cell">{err.date}</td>
                              <td><span className="ef-pill ef-pill-neutral">{err.type || 'Error'}</span></td>
                              <td className="ef-table-subject">{err.message}</td>
                              <td>
                                <span
                                  className={`ef-pill ${err.resolved ? 'ef-pill-success' : 'ef-pill-highlight'}`}
                                >
                                  {err.resolved ? 'Resolved' : 'Open'}
                                </span>
                              </td>
                              <td style={{ textAlign: 'right' }}>
                                <div className="ef-table-actions">
                                  {(err.stack || err.url) && (
                                    <button
                                      type="button"
                                      className="ef-btn ef-btn-ghost ef-btn-sm"
                                      onClick={() =>
                                        setExpandedErrorId((cur) => (cur === err.id ? null : err.id))
                                      }
                                    >
                                      {isExpanded ? 'Hide' : 'Details'}
                                    </button>
                                  )}
                                  <button
                                    type="button"
                                    className="ef-btn ef-btn-outline ef-btn-sm"
                                    disabled={!isRealAdmin}
                                    onClick={() =>
                                      setConfirmResolveTarget({
                                        id: err.id,
                                        currentResolved: err.resolved,
                                        message: err.message,
                                      })
                                    }
                                  >
                                    {err.resolved ? 'Reopen' : 'Resolve'}
                                  </button>
                                </div>
                              </td>
                            </tr>
                            {isExpanded && (
                              <tr className="ef-admin-error-detail-row">
                                <td colSpan={5}>
                                  {err.url && (
                                    <div className="ef-admin-error-url">
                                      <strong>URL:</strong> {err.url}
                                    </div>
                                  )}
                                  {err.stack && (
                                    <pre className="ef-admin-error-stack">{err.stack}</pre>
                                  )}
                                </td>
                              </tr>
                            )}
                          </React.Fragment>
                        );
                      })
                    )}
                  </tbody>
                </table>

                {renderPagination(
                  errorPage,
                  totalErrorPages,
                  filteredErrors.length,
                  'logs',
                  setErrorPage
                )}
              </div>
            )}

            {tab === 'keys' && (
              <div className="ef-table-card ef-admin-table-card">
                <div className="ef-admin-table-toolbar">
                  <span className="ef-table-sub">
                    Last ping: {apiKeysData?.lastPingFormatted || 'Never'}
                  </span>
                  <button
                    type="button"
                    className="ef-btn ef-btn-outline ef-btn-sm"
                    disabled={pingingKeyId !== null || !isRealAdmin}
                    onClick={() => handlePingKey('all')}
                  >
                    {pingingKeyId === 'all' ? 'Testing All...' : 'Ping All Keys'}
                  </button>
                </div>

                <table className="ef-table ef-admin-table">
                  <thead>
                    <tr>
                      <th>Provider / Key</th>
                      <th>Env Var</th>
                      <th>Masked Key</th>
                      <th>Status</th>
                      <th>Last Checked</th>
                      <th style={{ textAlign: 'right' }}>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {loadingApiKeys ? (
                      <tr><td colSpan={6} className="ef-admin-empty-cell">Checking backend API status...</td></tr>
                    ) : paginatedApiKeys.length === 0 ? (
                      <tr><td colSpan={6} className="ef-admin-empty-cell">No API key records available.</td></tr>
                    ) : (
                      paginatedApiKeys.map((k) => {
                        const isLive = k.status === 'active';
                        const isErr = k.status === 'error';
                        const isUnconf = k.status === 'unconfigured';
                        const isPinging = pingingKeyId === k.id || pingingKeyId === 'all';
                        return (
                          <tr key={k.id}>
                            <td className="ef-table-subject">{k.name}</td>
                            <td><code className="ef-admin-code">{k.envVar}</code></td>
                            <td><code className="ef-admin-code">{k.maskedKey}</code></td>
                            <td>
                              <span
                                className={`ef-pill ${
                                  isLive ? 'ef-pill-success' : isErr ? 'ef-pill-highlight' : 'ef-pill-neutral'
                                }`}
                              >
                                {isLive ? 'Live' : isErr ? 'Error' : isUnconf ? 'Unconfigured' : 'Untested'}
                              </span>
                            </td>
                            <td className="ef-admin-date-cell">{k.lastChecked}</td>
                            <td style={{ textAlign: 'right' }}>
                              <button
                                type="button"
                                className="ef-btn ef-btn-outline ef-btn-sm"
                                disabled={isPinging || isUnconf || !isRealAdmin}
                                onClick={() => handlePingKey(k.id)}
                              >
                                {isPinging ? 'Testing...' : 'Ping'}
                              </button>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>

                {renderPagination(
                  apiKeysPage,
                  totalApiKeyPages,
                  apiKeysList.length,
                  'keys',
                  setApiKeysPage
                )}
              </div>
            )}
          </section>
        </div>
      </div>

      {/* Confirmation Modals */}
      <ConfirmationModal
        isOpen={confirmMaintOpen}
        onClose={() => setConfirmMaintOpen(false)}
        onConfirm={handleConfirmMaintenance}
        title={maintenance ? 'Disable Maintenance Mode' : 'Enable Maintenance Mode'}
        message={
          maintenance
            ? 'Turn OFF maintenance mode and restore public access for all users?'
            : 'Turn ON maintenance mode? Standard users will see the maintenance page until disabled.'
        }
        variant={maintenance ? 'primary' : 'danger'}
        confirmLabel={maintenance ? 'Disable' : 'Enable'}
      />

      <ConfirmationModal
        isOpen={Boolean(confirmRoleTarget)}
        onClose={() => setConfirmRoleTarget(null)}
        onConfirm={handleConfirmRoleChange}
        title={
          confirmRoleTarget?.currentRole === 'admin'
            ? 'Demote User Role'
            : 'Promote User to Admin'
        }
        message={`Change role for "${confirmRoleTarget?.username}" (${confirmRoleTarget?.email}) to ${
          confirmRoleTarget?.currentRole === 'admin' ? 'Standard User' : 'Administrator'
        }?`}
        variant="primary"
        confirmLabel="Confirm Role Change"
      />

      <ConfirmationModal
        isOpen={Boolean(confirmResetTarget)}
        onClose={() => setConfirmResetTarget(null)}
        onConfirm={handleConfirmResetPassword}
        title="Send Password Reset Email"
        message={`Send a password reset email to "${confirmResetTarget?.username}" (${confirmResetTarget?.email})?`}
        variant="primary"
        confirmLabel="Send Email"
      />

      <ConfirmationModal
        isOpen={Boolean(confirmDeleteTarget)}
        onClose={() => setConfirmDeleteTarget(null)}
        onConfirm={handleConfirmDeleteUser}
        title="Delete User Account"
        message={`Permanently delete "${confirmDeleteTarget?.username}" (${confirmDeleteTarget?.email})? This cannot be undone.`}
        variant="danger"
        confirmLabel="Delete Account"
      />

      <ConfirmationModal
        isOpen={Boolean(confirmResolveTarget)}
        onClose={() => setConfirmResolveTarget(null)}
        onConfirm={handleConfirmToggleResolved}
        title={confirmResolveTarget?.currentResolved ? 'Reopen Error Log' : 'Mark Error Resolved'}
        message={`Update status for: "${confirmResolveTarget?.message || ''}"?`}
        variant="primary"
        confirmLabel={confirmResolveTarget?.currentResolved ? 'Reopen' : 'Mark Resolved'}
      />

      <ConfirmationModal
        isOpen={confirmPurgeOpen}
        onClose={() => setConfirmPurgeOpen(false)}
        onConfirm={handleConfirmPurgeErrors}
        title="Purge Resolved Errors"
        message={`Permanently delete all ${resolvedCount} resolved client error log(s) from Firestore?`}
        variant="danger"
        confirmLabel="Purge Logs"
      />
    </RedesignShell>
  );
};

export default RedesignAdmin;
