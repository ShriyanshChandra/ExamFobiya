import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
    DEFAULT_ANALYTICS,
    DEFAULT_API_KEYS_DATA,
    fetchApiKeysStatus,
    getCachedAdminDashboardData,
    isAdminUser,
    startAdminDashboardParallelLoad,
    triggerApiKeyPing
} from '../services/AnalyticsService';
import { toggleErrorResolved, purgeErrorsFromFirebase } from '../services/ErrorLoggerService';
import { updateUserRole, sendPasswordResetEmailToUser, deleteUserAccount } from '../services/UserService';
import { getCachedMaintenanceMode, setMaintenanceMode } from '../services/SystemSettingsService';
import { useAuth } from '../context/AuthContext';
import { useQuestions } from '../context/QuestionContext';
import { exportToCSV } from '../utils/csvExporter';
import { createRoutePrefetchHandlers } from '../utils/routes';
import { TESTING_PAGES, formatTestingPageDate, getTestingPageTimestamp } from '../testing/testingPages';
import ConfirmationModal from '../components/ConfirmationModal';
import CodeXmlIcon from '../components/CodeXmlIcon';
import useSEO from '../utils/useSEO';
import './AdminDashboard.css';

const SortCaret = ({ active, direction, size = 14 }) => (
    <svg
        xmlns="http://www.w3.org/2000/svg"
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={`sort-caret-indicator ${active ? `is-sorted ${direction}` : ''}`}
        aria-hidden="true"
    >
        <polyline points="18 15 12 9 6 15"></polyline>
    </svg>
);

const AdminDashboard = () => {
    useSEO({
        title: 'Admin Dashboard - Site Analytics & Management',
        description: 'Admin dashboard for managing ExamFobiya content, users, and analytics.',
        path: '/admin',
        noindex: true
    });

    const { user, loading: authLoading } = useAuth();
    const { solvedPyqs } = useQuestions();
    const initialCachedDashboard = useMemo(
        () => (isAdminUser(user) ? getCachedAdminDashboardData(user.uid) : null),
        [user]
    );

    const [stats, setStats] = useState(() => initialCachedDashboard?.stats || DEFAULT_ANALYTICS);
    const [loadingStats, setLoadingStats] = useState(() => !initialCachedDashboard?.stats);
    const [clientErrors, setClientErrors] = useState([]);
    const [loadingErrors, setLoadingErrors] = useState(true);
    const [expandedErrorId, setExpandedErrorId] = useState(null);
    const [errorView, setErrorView] = useState('active'); // 'active' (unresolved) or 'history' (resolved)
    const [confirmResolveTarget, setConfirmResolveTarget] = useState(null);
    const [confirmPurgeErrorsTarget, setConfirmPurgeErrorsTarget] = useState(false);
    const [purgingErrors, setPurgingErrors] = useState(false);

    const [maintenanceMode, setMaintenanceModeState] = useState(() => getCachedMaintenanceMode());
    const [togglingMaintenance, setTogglingMaintenance] = useState(false);
    const [confirmMaintenanceTarget, setConfirmMaintenanceTarget] = useState(false);

    const [apiKeysData, setApiKeysData] = useState(() => initialCachedDashboard?.apiKeysData || DEFAULT_API_KEYS_DATA);
    const [loadingApiKeys, setLoadingApiKeys] = useState(() => !initialCachedDashboard?.apiKeysData);
    const [pingingKeyId, setPingingKeyId] = useState(null);
    const [pingFeedback, setPingFeedback] = useState(null);

    const [users, setUsers] = useState([]);
    const [loadingUsers, setLoadingUsers] = useState(true);
    const [userSearchQuery, setUserSearchQuery] = useState('');
    const [userSortField, setUserSortField] = useState(null);
    const [userSortDirection, setUserSortDirection] = useState('asc');
    const [userPage, setUserPage] = useState(1);
    const [confirmRoleChangeTarget, setConfirmRoleChangeTarget] = useState(null);

    const [testingSearchQuery, setTestingSearchQuery] = useState('');
    const [testingSortField, setTestingSortField] = useState(null);
    const [testingSortDirection, setTestingSortDirection] = useState('asc');
    const [testingPage, setTestingPage] = useState(1);

    const [openDropdownId, setOpenDropdownId] = useState(null);
    const [confirmResetPasswordTarget, setConfirmResetPasswordTarget] = useState(null);
    const [confirmDeleteUserTarget, setConfirmDeleteUserTarget] = useState(null);
    const [userFeedback, setUserFeedback] = useState(null);
    const [sendingResetId, setSendingResetId] = useState(null);
    const [deletingUserId, setDeletingUserId] = useState(null);

    useEffect(() => {
        const handleOutsideClick = (e) => {
            if (!e.target.closest('.action-dropdown-wrapper')) {
                setOpenDropdownId(null);
            }
        };
        document.addEventListener('click', handleOutsideClick);
        return () => document.removeEventListener('click', handleOutsideClick);
    }, []);

    const loadApiKeysStatus = async () => {
        if (!isAdminUser(user)) return;
        try {
            const data = await fetchApiKeysStatus();
            setApiKeysData(data);
        } catch (err) {
            console.error("Failed to load API keys status:", err);
        } finally {
            setLoadingApiKeys(false);
        }
    };

    useEffect(() => {
        // Only run parallel dashboard loading when auth is settled and confirmed as admin
        if (authLoading || !isAdminUser(user)) {
            return undefined;
        }

        const cached = getCachedAdminDashboardData(user.uid);
        if (cached?.stats) {
            setStats(cached.stats);
            setLoadingStats(false);
        }
        if (cached?.apiKeysData) {
            setApiKeysData(cached.apiKeysData);
            setLoadingApiKeys(false);
        }

        const parallelBatch = startAdminDashboardParallelLoad(user);
        if (!parallelBatch) {
            return undefined;
        }

        let isMounted = true;

        parallelBatch.analyticsPromise.then((res) => {
            if (!isMounted) return;
            if (res?.ok || !cached?.stats) {
                setStats(res?.value || DEFAULT_ANALYTICS);
            }
            setLoadingStats(false);
        });

        parallelBatch.apiKeysPromise.then((res) => {
            if (!isMounted) return;
            if (res?.ok || !cached?.apiKeysData) {
                setApiKeysData(res?.value || DEFAULT_API_KEYS_DATA);
            }
            setLoadingApiKeys(false);
        });

        parallelBatch.usersPromise.then((data) => {
            if (!isMounted) return;
            setUsers(Array.isArray(data) ? data : []);
            setLoadingUsers(false);
        });

        parallelBatch.maintenancePromise.then((isMaint) => {
            if (!isMounted || isMaint === null) return;
            setMaintenanceModeState(isMaint);
        });

        parallelBatch.errorsPromise.then((errors) => {
            if (!isMounted) return;
            setClientErrors(Array.isArray(errors) ? errors : []);
            setLoadingErrors(false);
        });

        return () => {
            isMounted = false;
        };
    }, [authLoading, user]);

    const handlePingKey = async (targetId) => {
        setPingingKeyId(targetId);
        setPingFeedback(null);
        try {
            const res = await triggerApiKeyPing(targetId);
            const statusRecord = res.result || {};
            const brevo = statusRecord.brevoStatus;
            const gemini = statusRecord.geminiStatus;

            let failedKeys = [];
            if ((targetId === 'all' || targetId === 'brevo') && brevo && !brevo.success) {
                failedKeys.push(`Brevo: ${brevo.error || brevo.reason || 'Failed'}`);
            }
            if ((targetId === 'all' || targetId === 'gemini') && gemini && !gemini.success) {
                failedKeys.push(`Gemini: ${gemini.error || gemini.reason || 'Failed'}`);
            }

            if (failedKeys.length > 0) {
                setPingFeedback({
                    type: 'error',
                    message: `Ping issue: ${failedKeys.join(' | ')}`
                });
            } else {
                setPingFeedback({
                    type: 'success',
                    message: targetId === 'all' ? 'All API key pings completed successfully.' : 'API key ping completed successfully.'
                });
            }
            await loadApiKeysStatus();
        } catch (err) {
            console.error("Failed to ping API key:", err);
            setPingFeedback({
                type: 'error',
                message: err.message || 'Failed to ping API key.'
            });
        } finally {
            setPingingKeyId(null);
            setTimeout(() => setPingFeedback(null), 8000);
        }
    };



    const handleConfirmRoleChange = async () => {
        if (!confirmRoleChangeTarget) return;
        const { id: userId, username, email, currentRole } = confirmRoleChangeTarget;
        setConfirmRoleChangeTarget(null);
        setUserFeedback(null);

        const newRole = currentRole === 'admin' ? 'user' : 'admin';
        // Optimistic UI update
        setUsers(prev => prev.map(u => u.id === userId ? { ...u, role: newRole } : u));

        try {
            await updateUserRole(userId, newRole, email, username);
            setUserFeedback({
                type: 'success',
                message: `User "${username}" was successfully ${newRole === 'admin' ? 'promoted to Administrator' : 'demoted to Standard User'}. Notification email sent.`
            });
        } catch (err) {
            // Revert state on error
            setUsers(prev => prev.map(u => u.id === userId ? { ...u, role: currentRole } : u));
            setUserFeedback({
                type: 'error',
                message: `Failed to update role for "${username}": ${err.message}`
            });
        } finally {
            setTimeout(() => setUserFeedback(null), 8000);
        }
    };

    const handleConfirmSendResetEmail = async () => {
        if (!confirmResetPasswordTarget) return;
        const { email, username } = confirmResetPasswordTarget;
        setConfirmResetPasswordTarget(null);
        setUserFeedback(null);
        setSendingResetId(email);

        try {
            const result = await sendPasswordResetEmailToUser(email);
            setUserFeedback({
                type: 'success',
                message: result.message || `Password reset email sent to "${username}" (${email}).`
            });
        } catch (err) {
            setUserFeedback({
                type: 'error',
                message: err.message || 'Failed to send password reset email.'
            });
        } finally {
            setSendingResetId(null);
            setTimeout(() => setUserFeedback(null), 8000);
        }
    };

    const handleConfirmDeleteUser = async () => {
        if (!confirmDeleteUserTarget) return;
        const { id: userId, username, email } = confirmDeleteUserTarget;
        setConfirmDeleteUserTarget(null);
        setUserFeedback(null);
        setDeletingUserId(userId);

        try {
            await deleteUserAccount(userId);
            setUsers(prev => prev.filter(u => u.id !== userId));
            setUserFeedback({
                type: 'success',
                message: `User account "${username}" (${email}) deleted successfully.`
            });
        } catch (err) {
            setUserFeedback({
                type: 'error',
                message: err.message || 'Failed to delete user account.'
            });
        } finally {
            setDeletingUserId(null);
            setTimeout(() => setUserFeedback(null), 8000);
        }
    };

    const onRequestToggleResolved = (err) => {
        setConfirmResolveTarget({
            id: err.id,
            currentResolved: err.resolved,
            message: err.message
        });
    };

    const handleConfirmToggleResolved = async () => {
        if (!confirmResolveTarget) return;
        const { id: errorId, currentResolved } = confirmResolveTarget;
        setConfirmResolveTarget(null);

        const newStatus = !currentResolved;
        // Optimistic UI update
        setClientErrors(prev =>
            prev.map(item => item.id === errorId ? { ...item, resolved: newStatus } : item)
        );

        try {
            await toggleErrorResolved(errorId, newStatus);
        } catch (err) {
            // Revert state on error
            setClientErrors(prev =>
                prev.map(item => item.id === errorId ? { ...item, resolved: currentResolved } : item)
            );
        }
    };

    const handleToggleMaintenance = async () => {
        setConfirmMaintenanceTarget(false);
        setTogglingMaintenance(true);
        setUserFeedback(null);
        try {
            const nextState = !maintenanceMode;
            await setMaintenanceMode(nextState);
            setMaintenanceModeState(nextState);
            setUserFeedback({
                type: 'success',
                message: `System Maintenance Mode is now ${nextState ? 'ENABLED (active)' : 'DISABLED (normal operations)'}.`
            });
        } catch (err) {
            setUserFeedback({
                type: 'error',
                message: 'Failed to update system maintenance mode.'
            });
        } finally {
            setTogglingMaintenance(false);
            setTimeout(() => setUserFeedback(null), 8000);
        }
    };

    const handleConfirmPurgeErrors = async () => {
        setConfirmPurgeErrorsTarget(false);
        setPurgingErrors(true);
        setUserFeedback(null);
        try {
            const count = await purgeErrorsFromFirebase(true);
            setClientErrors(prev => prev.filter(e => !e.resolved));
            setUserFeedback({
                type: 'success',
                message: `Successfully purged ${count} resolved error log(s).`
            });
        } catch (err) {
            setUserFeedback({
                type: 'error',
                message: 'Failed to purge error logs.'
            });
        } finally {
            setPurgingErrors(false);
            setTimeout(() => setUserFeedback(null), 8000);
        }
    };

    const handleExportUsersCSV = () => {
        if (!users || users.length === 0) {
            setUserFeedback({ type: 'error', message: 'No registered user data available to export.' });
            setTimeout(() => setUserFeedback(null), 4000);
            return;
        }
        const exportData = users.map(u => ({
            'User ID': u.id,
            'Username': u.username,
            'Email Address': u.email,
            'Account Role': u.role,
            'Joined Date': u.joinedDate
        }));
        const success = exportToCSV('examfobiya_users_list', exportData);
        if (success) {
            setUserFeedback({ type: 'success', message: 'Exported registered users list to CSV.' });
            setTimeout(() => setUserFeedback(null), 4000);
        }
    };

    const handleExportAnalyticsCSV = () => {
        const exportData = [
            { Metric: 'Total Registered Users', Value: users.length },
            { Metric: 'Admin Accounts Count', Value: adminUsersCount },
            { Metric: 'Standard Users Count', Value: regularUsersCount },
            { Metric: 'Total Books in Inventory', Value: stats.totalBooks },
            { Metric: 'Total Question Papers / PDFs', Value: stats.totalQuestions },
            { Metric: 'Total Programming Solutions', Value: stats.totalProgrammingSolutions },
            { Metric: "Total Solved PYQ's", Value: resolvedTotalSolvedPyqs },
            { Metric: 'Active Client Errors', Value: clientErrors.filter(e => !e.resolved).length },
            { Metric: 'Resolved Client Errors', Value: clientErrors.filter(e => e.resolved).length },
            { Metric: 'System Maintenance Mode', Value: maintenanceMode ? 'ENABLED' : 'DISABLED' },
            { Metric: 'Report Generated At', Value: new Date().toLocaleString() }
        ];
        const success = exportToCSV('examfobiya_analytics_report', exportData);
        if (success) {
            setUserFeedback({ type: 'success', message: 'Exported platform analytics report to CSV.' });
            setTimeout(() => setUserFeedback(null), 4000);
        }
    };

    const toggleExpandError = (errorId) => {
        setExpandedErrorId(prev => prev === errorId ? null : errorId);
    };

    const unresolvedCount = useMemo(() => {
        return clientErrors.filter(e => !e.resolved).length;
    }, [clientErrors]);

    const resolvedCount = useMemo(() => {
        return clientErrors.filter(e => e.resolved).length;
    }, [clientErrors]);

    const displayedErrors = useMemo(() => {
        if (errorView === 'history') {
            return clientErrors.filter(e => e.resolved);
        }
        return clientErrors.filter(e => !e.resolved);
    }, [clientErrors, errorView]);

    const handleUserSort = (field) => {
        if (userSortField === field) {
            setUserSortDirection(prev => (prev === 'asc' ? 'desc' : 'asc'));
        } else {
            setUserSortField(field);
            setUserSortDirection(field === 'joinedDate' ? 'desc' : 'asc');
        }
    };

    const filteredUsers = useMemo(() => {
        const q = userSearchQuery.trim().toLowerCase();
        const list = users.filter(u => {
            return !q || (
                (u.username && u.username.toLowerCase().includes(q)) ||
                (u.email && u.email.toLowerCase().includes(q))
            );
        });

        if (!userSortField) {
            return list;
        }

        return [...list].sort((a, b) => {
            let comp = 0;
            if (userSortField === 'username') {
                const nameA = (a.username || a.email || '').trim().toLowerCase();
                const nameB = (b.username || b.email || '').trim().toLowerCase();
                comp = nameA.localeCompare(nameB);
            } else if (userSortField === 'role') {
                const roleA = (a.role || 'user').trim().toLowerCase();
                const roleB = (b.role || 'user').trim().toLowerCase();
                comp = roleA.localeCompare(roleB);
            } else if (userSortField === 'joinedDate') {
                const dateA = typeof a.createdAt === 'number' && a.createdAt > 0
                    ? a.createdAt
                    : (a.joinedDate && a.joinedDate !== 'N/A' ? new Date(a.joinedDate).getTime() : 0);
                const dateB = typeof b.createdAt === 'number' && b.createdAt > 0
                    ? b.createdAt
                    : (b.joinedDate && b.joinedDate !== 'N/A' ? new Date(b.joinedDate).getTime() : 0);
                comp = (isNaN(dateA) ? 0 : dateA) - (isNaN(dateB) ? 0 : dateB);
            }
            return userSortDirection === 'asc' ? comp : -comp;
        });
    }, [users, userSearchQuery, userSortField, userSortDirection]);

    useEffect(() => {
        setUserPage(1);
    }, [userSearchQuery, userSortField, userSortDirection]);

    const USERS_PER_PAGE = 6;
    const totalUserPages = Math.ceil(filteredUsers.length / USERS_PER_PAGE) || 1;
    const paginatedUsers = useMemo(() => {
        const start = (userPage - 1) * USERS_PER_PAGE;
        return filteredUsers.slice(start, start + USERS_PER_PAGE);
    }, [filteredUsers, userPage]);

    const adminUsersCount = useMemo(() => users.filter(u => u.role === 'admin').length, [users]);
    const regularUsersCount = useMemo(() => users.filter(u => u.role === 'user').length, [users]);

    const handleTestingSort = (field) => {
        if (testingSortField === field) {
            setTestingSortDirection(prev => (prev === 'asc' ? 'desc' : 'asc'));
        } else {
            setTestingSortField(field);
            setTestingSortDirection(field === 'createdAt' || field === 'lastModified' ? 'desc' : 'asc');
        }
    };

    const filteredTestingPages = useMemo(() => {
        const q = testingSearchQuery.trim().toLowerCase();
        const list = TESTING_PAGES.filter((page) => (
            !q ||
            page.name.toLowerCase().includes(q) ||
            page.route.toLowerCase().includes(q) ||
            (page.tag && page.tag.toLowerCase().includes(q))
        ));

        if (!testingSortField) {
            return list;
        }

        return [...list].sort((a, b) => {
            let comp = 0;
            if (testingSortField === 'name') {
                comp = a.name.trim().toLowerCase().localeCompare(b.name.trim().toLowerCase());
            } else if (testingSortField === 'createdAt') {
                comp = getTestingPageTimestamp(a.createdAt) - getTestingPageTimestamp(b.createdAt);
            } else if (testingSortField === 'lastModified') {
                comp = getTestingPageTimestamp(a.lastModified) - getTestingPageTimestamp(b.lastModified);
            }
            return testingSortDirection === 'asc' ? comp : -comp;
        });
    }, [testingSearchQuery, testingSortField, testingSortDirection]);

    useEffect(() => {
        setTestingPage(1);
    }, [testingSearchQuery, testingSortField, testingSortDirection]);

    const TESTING_PER_PAGE = 6;
    const totalTestingPages = Math.ceil(filteredTestingPages.length / TESTING_PER_PAGE) || 1;
    const paginatedTestingPages = useMemo(() => {
        const start = (testingPage - 1) * TESTING_PER_PAGE;
        return filteredTestingPages.slice(start, start + TESTING_PER_PAGE);
    }, [filteredTestingPages, testingPage]);

    const fallbackSolvedPyqsData = useMemo(() => {
        const counts = {};
        solvedPyqs.forEach((item) => {
            const course = (item.course || '').trim() || 'Other';
            counts[course] = (counts[course] || 0) + 1;
        });
        return Object.entries(counts).map(([name, value]) => ({ name, value }));
    }, [solvedPyqs]);

    const resolvedSolvedPyqsData = stats.hasSolvedPyqsData ? stats.solvedPyqsData : fallbackSolvedPyqsData;
    const resolvedTotalSolvedPyqs = typeof stats.totalSolvedPyqs === 'number' && stats.hasSolvedPyqsData
        ? stats.totalSolvedPyqs
        : solvedPyqs.length;

    const SEGMENT_COLORS = [
        'var(--primary-color)', 'var(--secondary-color)', 'var(--accent-color)',
        '#ee7c4f', '#7a5af8', '#e8517d',
        '#0891b2', '#dc2626', '#16a34a', '#9333ea'
    ];

    const renderSegmentedBar = (data, label) => {
        const total = data.reduce((sum, item) => sum + item.value, 0);
        if (total === 0) {
            return (
                <div className="segmented-bar-row">
                    <div className="segmented-bar-label">{label}</div>
                    <div className="segmented-bar-track">
                        <div className="segmented-bar-empty">
                            {loadingStats ? 'Loading distribution...' : 'No data'}
                        </div>
                    </div>
                </div>
            );
        }
        return (
            <div className="segmented-bar-row">
                <div className="segmented-bar-label">{label}</div>
                <div className="segmented-bar-track">
                    {data.map((item, index) => {
                        const pct = (item.value / total) * 100;
                        if (pct < 1) return null;
                        return (
                            <div
                                key={item.name}
                                className="segmented-bar-segment"
                                style={{
                                    width: `${pct}%`,
                                    backgroundColor: SEGMENT_COLORS[index % SEGMENT_COLORS.length]
                                }}
                                title={`${item.name}: ${item.value} (${pct.toFixed(1)}%)`}
                            >
                                {pct > 8 && (
                                    <span className="segment-text">
                                        {item.name}
                                    </span>
                                )}
                            </div>
                        );
                    })}
                </div>
                <div className="segmented-bar-legend">
                    {data.map((item, index) => (
                        <div key={item.name} className="segmented-legend-item">
                            <span
                                className="segmented-legend-dot"
                                style={{ backgroundColor: SEGMENT_COLORS[index % SEGMENT_COLORS.length] }}
                            ></span>
                            <span className="segmented-legend-name">{item.name}</span>
                            <span className="segmented-legend-value">{item.value}</span>
                        </div>
                    ))}
                </div>
            </div>
        );
    };

    const summaryCards = useMemo(() => {
        const formatValue = (val, isCardLoading) => (
            isCardLoading ? <span className="dashboard-stat-skeleton" aria-label="Loading" /> : val
        );
        const solvedPyqsStillLoading = loadingStats && !stats.hasSolvedPyqsData && solvedPyqs.length === 0;

        return [
            {
                label: 'Total Users',
                value: formatValue(users.length, loadingUsers),
                accentClass: 'accent-accent',
                iconClass: 'icon-accent',
                icon: (
                    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
                        <circle cx="9" cy="7" r="4"></circle>
                        <path d="M23 21v-2a4 4 0 0 0-3-3.87"></path>
                        <path d="M16 3.13a4 4 0 0 1 0 7.75"></path>
                    </svg>
                )
            },
            {
                label: 'Total Books',
                value: formatValue(stats.totalBooks, loadingStats),
                accentClass: 'accent-secondary',
                iconClass: 'icon-secondary',
                icon: (
                    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"></path>
                        <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"></path>
                    </svg>
                )
            },
            {
                label: 'Questions',
                value: formatValue(stats.totalQuestions, loadingStats),
                accentClass: 'accent-primary',
                iconClass: 'icon-primary',
                icon: (
                    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
                        <polyline points="14 2 14 8 20 8"></polyline>
                        <line x1="16" y1="13" x2="8" y2="13"></line>
                        <line x1="16" y1="17" x2="8" y2="17"></line>
                        <polyline points="10 9 9 9 8 9"></polyline>
                    </svg>
                )
            },
            {
                label: 'Programming Solutions',
                value: formatValue(stats.totalProgrammingSolutions, loadingStats),
                accentClass: 'accent-secondary',
                iconClass: 'icon-secondary',
                icon: <CodeXmlIcon size="1.5rem" />
            },
            {
                label: "Solved PYQ's",
                value: formatValue(resolvedTotalSolvedPyqs, solvedPyqsStillLoading),
                accentClass: 'accent-primary',
                iconClass: 'icon-primary',
                icon: (
                    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
                        <polyline points="14 2 14 8 20 8"></polyline>
                        <polyline points="9 15 11 17 15 13"></polyline>
                    </svg>
                )
            }
        ];
    }, [stats, users.length, loadingUsers, loadingStats, resolvedTotalSolvedPyqs, solvedPyqs.length]);

    return (
        <div className="admin-dashboard-container">
            <div className="dashboard-content-wrapper container">
                <div className="dashboard-hero">
                    <div className="dashboard-hero-copy">
                        <span className="dashboard-eyebrow">Admin dashboard</span>
                        <h1 className="dashboard-title">Track growth, activity, and category mix at a glance.</h1>
                    </div>
                </div>

                <div className="dashboard-stats-grid">
                    {summaryCards.map((card) => (
                        <div key={card.label} className={`stats-card ${card.accentClass}`}>
                            <div className={`stats-icon-wrapper ${card.iconClass}`}>
                                {card.icon}
                            </div>
                            <div className="stats-label">{card.label}</div>
                            <div className="stats-value">{card.value}</div>
                        </div>
                    ))}
                </div>

                <div className="dashboard-chart-stack">
                    {/* Segmented distribution bars */}
                    <section className="chart-container segmented-bars-section">
                        <div className="chart-header">
                            <div>
                                <span className="chart-kicker">Distribution</span>
                                <h4 className="chart-title">Content Breakdown</h4>
                            </div>
                        </div>
                        <div className="segmented-bars-wrapper">
                            {renderSegmentedBar(stats.genreData, 'Books')}
                            {renderSegmentedBar(stats.questionsData, 'Questions')}
                            {renderSegmentedBar(stats.programmingData, 'Programming Solutions')}
                            {renderSegmentedBar(resolvedSolvedPyqsData, "Solved PYQ's")}
                        </div>
                    </section>

                    {/* API Key Health & Status Section */}
                    <section className="chart-container api-keys-section">
                        <div className="chart-header api-keys-header">
                            <div>
                                <span className="chart-kicker api-kicker">Security & Infrastructure</span>
                                <h4 className="chart-title">API Keys Health & Auto-Keepalive</h4>
                            </div>
                            <button
                                className="ping-all-btn"
                                disabled={pingingKeyId !== null}
                                onClick={() => handlePingKey('all')}
                            >
                                {pingingKeyId === 'all' ? 'Testing All Keys...' : 'Ping All API Keys'}
                            </button>
                        </div>

                        {pingFeedback && (
                            <div className={`ping-feedback-banner ${pingFeedback.type}`}>
                                {pingFeedback.message}
                            </div>
                        )}

                        {loadingApiKeys ? (
                            <div className="api-keys-loading">Loading API Key statuses...</div>
                        ) : apiKeysData.keys.length === 0 ? (
                            <div className="api-keys-empty">No API keys registered.</div>
                        ) : (
                            <div className="api-keys-grid">
                                {apiKeysData.keys.map((keyItem) => {
                                    const isPinging = pingingKeyId === keyItem.id || pingingKeyId === 'all';
                                    const isLive = keyItem.status === 'active';
                                    const isError = keyItem.status === 'error';
                                    const isUnconfigured = keyItem.status === 'unconfigured';

                                    return (
                                        <div key={keyItem.id} className={`api-key-card status-${keyItem.status}`}>
                                            <div className="api-key-card-header">
                                                <div className="api-key-info">
                                                    <h5 className="api-key-name">{keyItem.name}</h5>
                                                    <span className="api-key-env">Env: {keyItem.envVar}</span>
                                                </div>
                                                <div className={`api-status-badge status-${keyItem.status}`}>
                                                    <span className="status-dot"></span>
                                                    <span className="status-label">
                                                        {isLive ? 'Live & Active' : isError ? 'Error / Inactive' : isUnconfigured ? 'Unconfigured' : 'Untested'}
                                                    </span>
                                                </div>
                                            </div>

                                            <div className="api-key-details">
                                                <div className="api-detail-row">
                                                    <span className="detail-label">Masked Key:</span>
                                                    <code className="detail-value key-code">{keyItem.maskedKey}</code>
                                                </div>
                                                <div className="api-detail-row">
                                                    <span className="detail-label">Last Checked:</span>
                                                    <span className="detail-value">{keyItem.lastChecked}</span>
                                                </div>
                                                {keyItem.lastError && (
                                                    <div className="api-detail-row error-msg-row">
                                                        <span className="detail-label">Last Error:</span>
                                                        <span className="detail-value error-text">{keyItem.lastError}</span>
                                                    </div>
                                                )}
                                            </div>

                                            <div className="api-key-actions">
                                                <button
                                                    className="test-ping-btn"
                                                    disabled={isPinging || isUnconfigured}
                                                    onClick={() => handlePingKey(keyItem.id)}
                                                >
                                                    {isPinging ? 'Testing...' : 'Test & Ping Key'}
                                                </button>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </section>

                    {/* System Maintenance & Data Exports Section */}
                    <section className="chart-container system-controls-section">
                        <div className="chart-header">
                            <div>
                                <span className="chart-kicker system-kicker">System Controls & Exports</span>
                                <h4 className="chart-title">Maintenance Mode & Data Reports</h4>
                            </div>
                        </div>

                        <div className="system-controls-grid">
                            {/* Maintenance Toggle Card */}
                            <div className={`system-control-card ${maintenanceMode ? 'active-warning' : ''}`}>
                                <div className="control-card-info">
                                    <div className="control-card-header">
                                        <h5 className="control-card-title">System Maintenance Mode</h5>
                                        <span className={`system-status-badge ${maintenanceMode ? 'status-active' : 'status-normal'}`}>
                                            <span className="status-dot"></span>
                                            {maintenanceMode ? 'Maintenance ACTIVE' : 'Normal Operations'}
                                        </span>
                                    </div>
                                    <p className="control-card-desc">
                                        When active, non-admin visitors are automatically redirected to the Maintenance page. Admins maintain full access.
                                    </p>
                                </div>
                                <div className="control-card-action">
                                    <button
                                        type="button"
                                        className={`maintenance-toggle-btn ${maintenanceMode ? 'btn-active' : ''}`}
                                        disabled={togglingMaintenance}
                                        onClick={() => setConfirmMaintenanceTarget(true)}
                                    >
                                        {togglingMaintenance ? 'Updating...' : maintenanceMode ? 'Turn OFF Maintenance Mode' : 'Turn ON Maintenance Mode'}
                                    </button>
                                </div>
                            </div>

                            {/* CSV Data Exports Card */}
                            <div className="system-control-card">
                                <div className="control-card-info">
                                    <div className="control-card-header">
                                        <h5 className="control-card-title">Data Exports & Reports</h5>
                                        <span className="system-status-badge status-normal">
                                            CSV Format
                                        </span>
                                    </div>
                                    <p className="control-card-desc">
                                        Export structured CSV reports for registered users or platform analytics.
                                    </p>
                                </div>
                                <div className="control-card-actions-group">
                                    <button
                                        type="button"
                                        className="export-data-btn"
                                        onClick={handleExportUsersCSV}
                                    >
                                        Export Users List (CSV)
                                    </button>
                                    <button
                                        type="button"
                                        className="export-data-btn analytics-export-btn"
                                        onClick={handleExportAnalyticsCSV}
                                    >
                                        Export Analytics Report (CSV)
                                    </button>
                                </div>
                            </div>
                        </div>
                    </section>

                    {/* Registered Users Section */}
                    <section className="chart-container users-section">
                        <div className="chart-header users-header">
                            <div>
                                <span className="chart-kicker users-kicker">User Management</span>
                                <h4 className="chart-title">Registered Users & Access Roles</h4>
                            </div>
                            <div className="users-stat-badges">
                                <span className="stat-pill total-pill">Total: {users.length}</span>
                                <span className="stat-pill admin-pill">Admins: {adminUsersCount}</span>
                                <span className="stat-pill user-pill">Users: {regularUsersCount}</span>
                            </div>
                        </div>

                        {userFeedback && (
                            <div className={`ping-feedback-banner ${userFeedback.type}`}>
                                {userFeedback.message}
                            </div>
                        )}

                        <div className="users-controls-bar">
                            <div className="users-search-box">
                                <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>
                                <input
                                    type="text"
                                    placeholder="Search by username or email..."
                                    value={userSearchQuery}
                                    onChange={(e) => setUserSearchQuery(e.target.value)}
                                    className="users-search-input"
                                />
                            </div>
                            {/* Mobile / Tablet sort bar — visible only when thead is hidden */}
                            <div className="users-mobile-sort-bar">
                                <span className="mobile-sort-label">Sort by:</span>
                                <div className="mobile-sort-pills">
                                    <button
                                        type="button"
                                        className={`mobile-sort-pill ${userSortField === 'username' ? 'is-active' : ''}`}
                                        onClick={() => handleUserSort('username')}
                                    >
                                        User
                                        <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className={`sort-caret-indicator ${userSortField === 'username' ? `is-sorted ${userSortDirection}` : ''}`} aria-hidden="true"><polyline points="18 15 12 9 6 15"></polyline></svg>
                                    </button>
                                    <button
                                        type="button"
                                        className={`mobile-sort-pill ${userSortField === 'role' ? 'is-active' : ''}`}
                                        onClick={() => handleUserSort('role')}
                                    >
                                        Role
                                        <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className={`sort-caret-indicator ${userSortField === 'role' ? `is-sorted ${userSortDirection}` : ''}`} aria-hidden="true"><polyline points="18 15 12 9 6 15"></polyline></svg>
                                    </button>
                                    <button
                                        type="button"
                                        className={`mobile-sort-pill ${userSortField === 'joinedDate' ? 'is-active' : ''}`}
                                        onClick={() => handleUserSort('joinedDate')}
                                    >
                                        Joined Date
                                        <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className={`sort-caret-indicator ${userSortField === 'joinedDate' ? `is-sorted ${userSortDirection}` : ''}`} aria-hidden="true"><polyline points="18 15 12 9 6 15"></polyline></svg>
                                    </button>
                                </div>
                            </div>
                        </div>

                        {loadingUsers ? (
                            <div className="users-loading">Loading users list...</div>
                        ) : filteredUsers.length === 0 ? (
                            <div className="users-empty">No users found.</div>
                        ) : (
                            <div className="users-table-wrapper">
                                <table className="users-table">
                                    <colgroup>
                                        <col />
                                        <col />
                                        <col />
                                        <col />
                                        <col />
                                    </colgroup>
                                    <thead>
                                        <tr>
                                            <th>
                                                <button
                                                    type="button"
                                                    className={`users-th-sort-btn ${userSortField === 'username' ? 'is-active' : ''}`}
                                                    onClick={() => handleUserSort('username')}
                                                    title={`Sort by Username (${userSortField === 'username' ? (userSortDirection === 'asc' ? 'A to Z' : 'Z to A') : 'Click to sort'})`}
                                                    aria-label={`Sort by Username, currently ${userSortField === 'username' ? userSortDirection + 'ending' : 'unsorted'}`}
                                                >
                                                    <span>User</span>
                                                    <svg
                                                        xmlns="http://www.w3.org/2000/svg"
                                                        width="14"
                                                        height="14"
                                                        viewBox="0 0 24 24"
                                                        fill="none"
                                                        stroke="currentColor"
                                                        strokeWidth="2.5"
                                                        strokeLinecap="round"
                                                        strokeLinejoin="round"
                                                        className={`sort-caret-indicator ${userSortField === 'username' ? `is-sorted ${userSortDirection}` : ''}`}
                                                        aria-hidden="true"
                                                    >
                                                        <polyline points="18 15 12 9 6 15"></polyline>
                                                    </svg>
                                                </button>
                                            </th>
                                            <th>Email</th>
                                            <th>
                                                <button
                                                    type="button"
                                                    className={`users-th-sort-btn ${userSortField === 'role' ? 'is-active' : ''}`}
                                                    onClick={() => handleUserSort('role')}
                                                    title={`Sort by Role (${userSortField === 'role' ? (userSortDirection === 'asc' ? 'Admin first' : 'User first') : 'Click to sort'})`}
                                                    aria-label={`Sort by Role, currently ${userSortField === 'role' ? userSortDirection + 'ending' : 'unsorted'}`}
                                                >
                                                    <span>Role</span>
                                                    <svg
                                                        xmlns="http://www.w3.org/2000/svg"
                                                        width="14"
                                                        height="14"
                                                        viewBox="0 0 24 24"
                                                        fill="none"
                                                        stroke="currentColor"
                                                        strokeWidth="2.5"
                                                        strokeLinecap="round"
                                                        strokeLinejoin="round"
                                                        className={`sort-caret-indicator ${userSortField === 'role' ? `is-sorted ${userSortDirection}` : ''}`}
                                                        aria-hidden="true"
                                                    >
                                                        <polyline points="18 15 12 9 6 15"></polyline>
                                                    </svg>
                                                </button>
                                            </th>
                                            <th>
                                                <button
                                                    type="button"
                                                    className={`users-th-sort-btn ${userSortField === 'joinedDate' ? 'is-active' : ''}`}
                                                    onClick={() => handleUserSort('joinedDate')}
                                                    title={`Sort by Joining Date (${userSortField === 'joinedDate' ? (userSortDirection === 'asc' ? 'Oldest first' : 'Newest first') : 'Click to sort'})`}
                                                    aria-label={`Sort by Joining Date, currently ${userSortField === 'joinedDate' ? userSortDirection + 'ending' : 'unsorted'}`}
                                                >
                                                    <span>Joined Date</span>
                                                    <svg
                                                        xmlns="http://www.w3.org/2000/svg"
                                                        width="14"
                                                        height="14"
                                                        viewBox="0 0 24 24"
                                                        fill="none"
                                                        stroke="currentColor"
                                                        strokeWidth="2.5"
                                                        strokeLinecap="round"
                                                        strokeLinejoin="round"
                                                        className={`sort-caret-indicator ${userSortField === 'joinedDate' ? `is-sorted ${userSortDirection}` : ''}`}
                                                        aria-hidden="true"
                                                    >
                                                        <polyline points="18 15 12 9 6 15"></polyline>
                                                    </svg>
                                                </button>
                                            </th>
                                            <th style={{ textAlign: 'right' }}>Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {paginatedUsers.map((u) => {
                                            const isAdminRole = u.role === 'admin';
                                            const initial = (u.username || u.email || 'U').charAt(0).toUpperCase();

                                            return (
                                                <tr key={u.id}>
                                                    <td>
                                                        <div className="user-cell-info">
                                                            <div className={`user-avatar ${isAdminRole ? 'avatar-admin' : 'avatar-user'}`}>
                                                                {initial}
                                                            </div>
                                                            <span className="user-name">{u.username}</span>
                                                        </div>
                                                    </td>
                                                    <td className="user-email-cell">{u.email}</td>
                                                    <td>
                                                        <span className={`user-role-badge role-${u.role}`}>
                                                            <span className="role-dot"></span>
                                                            {isAdminRole ? 'Admin' : 'User'}
                                                        </span>
                                                    </td>
                                                    <td className="user-date-cell">{u.joinedDate}</td>
                                                    <td style={{ textAlign: 'right' }}>
                                                        <div className={`action-dropdown-wrapper ${openDropdownId === u.id ? 'active' : ''}`}>
                                                            <button
                                                                type="button"
                                                                className="action-dropdown-trigger"
                                                                onClick={(e) => {
                                                                    e.stopPropagation();
                                                                    setOpenDropdownId(prev => prev === u.id ? null : u.id);
                                                                }}
                                                                aria-expanded={openDropdownId === u.id}
                                                            >
                                                                <span>Actions</span>
                                                                <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className={`dropdown-chevron ${openDropdownId === u.id ? 'open' : ''}`}><polyline points="6 9 12 15 18 9"></polyline></svg>
                                                            </button>

                                                            {openDropdownId === u.id && (
                                                                <div className="action-dropdown-menu">
                                                                    <button
                                                                        type="button"
                                                                        className="dropdown-menu-item"
                                                                        onClick={() => {
                                                                            setOpenDropdownId(null);
                                                                            setConfirmRoleChangeTarget({ id: u.id, username: u.username, email: u.email, currentRole: u.role });
                                                                        }}
                                                                    >
                                                                        <svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg>
                                                                        <span>{isAdminRole ? 'Demote to User' : 'Promote to Admin'}</span>
                                                                    </button>

                                                                    <button
                                                                        type="button"
                                                                        className="dropdown-menu-item reset-password-item"
                                                                        disabled={sendingResetId === u.email}
                                                                        onClick={() => {
                                                                            setOpenDropdownId(null);
                                                                            setConfirmResetPasswordTarget({ id: u.id, username: u.username, email: u.email });
                                                                        }}
                                                                    >
                                                                        <svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect><path d="M7 11V7a5 5 0 0 1 10 0v4"></path></svg>
                                                                        <span>{sendingResetId === u.email ? 'Sending Email...' : 'Send Reset Password Email'}</span>
                                                                    </button>

                                                                    <div className="dropdown-divider"></div>

                                                                    <button
                                                                        type="button"
                                                                        className="dropdown-menu-item delete-account-item"
                                                                        disabled={deletingUserId === u.id}
                                                                        onClick={() => {
                                                                            setOpenDropdownId(null);
                                                                            setConfirmDeleteUserTarget({ id: u.id, username: u.username, email: u.email });
                                                                        }}
                                                                    >
                                                                        <svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path><line x1="10" y1="11" x2="10" y2="17"></line><line x1="14" y1="11" x2="14" y2="17"></line></svg>
                                                                        <span>{deletingUserId === u.id ? 'Deleting...' : 'Delete Account'}</span>
                                                                    </button>
                                                                </div>
                                                            )}
                                                        </div>
                                                    </td>
                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                </table>

                                {filteredUsers.length > USERS_PER_PAGE && (
                                    <div className="users-pagination">
                                        <span className="pagination-info">
                                            Showing {((userPage - 1) * USERS_PER_PAGE) + 1}-{Math.min(userPage * USERS_PER_PAGE, filteredUsers.length)} of {filteredUsers.length} users
                                        </span>
                                        <div className="pagination-controls">
                                            <button
                                                type="button"
                                                className="pagination-btn"
                                                disabled={userPage === 1}
                                                onClick={() => setUserPage(prev => Math.max(prev - 1, 1))}
                                            >
                                                Previous
                                            </button>
                                            <span className="pagination-page-num">Page {userPage} of {totalUserPages}</span>
                                            <button
                                                type="button"
                                                className="pagination-btn"
                                                disabled={userPage >= totalUserPages}
                                                onClick={() => setUserPage(prev => Math.min(prev + 1, totalUserPages))}
                                            >
                                                Next
                                            </button>
                                        </div>
                                    </div>
                                )}
                            </div>
                        )}
                    </section>

                    {/* Testing Lab Section */}
                    <section className="chart-container users-section testing-lab-section">
                        <div className="chart-header users-header">
                            <div>
                                <span className="chart-kicker testing-kicker">Testing Lab</span>
                                <h4 className="chart-title">Testing &amp; Sandbox Pages</h4>
                            </div>
                            <div className="users-stat-badges">
                                <span className="stat-pill total-pill">Total: {TESTING_PAGES.length}</span>
                                <span className="stat-pill testing-scope-pill">Internal Sandbox</span>
                            </div>
                        </div>

                        <div className="users-controls-bar">
                            <div className="users-search-box">
                                <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>
                                <input
                                    id="testing-pages-search"
                                    name="testingSearch"
                                    type="text"
                                    placeholder="Search by page name or route..."
                                    value={testingSearchQuery}
                                    onChange={(e) => setTestingSearchQuery(e.target.value)}
                                    className="users-search-input"
                                    aria-label="Search testing pages"
                                />
                            </div>
                            {/* Mobile / Tablet sort bar — visible only when thead is hidden */}
                            <div className="users-mobile-sort-bar">
                                <span className="mobile-sort-label">Sort by:</span>
                                <div className="mobile-sort-pills">
                                    <button
                                        type="button"
                                        className={`mobile-sort-pill ${testingSortField === 'name' ? 'is-active' : ''}`}
                                        onClick={() => handleTestingSort('name')}
                                    >
                                        Page Name
                                        <SortCaret active={testingSortField === 'name'} direction={testingSortDirection} size={12} />
                                    </button>
                                    <button
                                        type="button"
                                        className={`mobile-sort-pill ${testingSortField === 'createdAt' ? 'is-active' : ''}`}
                                        onClick={() => handleTestingSort('createdAt')}
                                    >
                                        Date Created
                                        <SortCaret active={testingSortField === 'createdAt'} direction={testingSortDirection} size={12} />
                                    </button>
                                    <button
                                        type="button"
                                        className={`mobile-sort-pill ${testingSortField === 'lastModified' ? 'is-active' : ''}`}
                                        onClick={() => handleTestingSort('lastModified')}
                                    >
                                        Last Modified
                                        <SortCaret active={testingSortField === 'lastModified'} direction={testingSortDirection} size={12} />
                                    </button>
                                </div>
                            </div>
                        </div>

                        {filteredTestingPages.length === 0 ? (
                            <div className="users-empty">No testing pages found.</div>
                        ) : (
                            <div className="users-table-wrapper">
                                <table className="users-table testing-pages-table">
                                    <colgroup>
                                        <col />
                                        <col />
                                        <col />
                                        <col />
                                    </colgroup>
                                    <thead>
                                        <tr>
                                            <th>
                                                <button
                                                    type="button"
                                                    className={`users-th-sort-btn ${testingSortField === 'name' ? 'is-active' : ''}`}
                                                    onClick={() => handleTestingSort('name')}
                                                    title={`Sort by Page Name (${testingSortField === 'name' ? (testingSortDirection === 'asc' ? 'A to Z' : 'Z to A') : 'Click to sort'})`}
                                                    aria-label={`Sort by Page Name, currently ${testingSortField === 'name' ? testingSortDirection + 'ending' : 'unsorted'}`}
                                                >
                                                    <span>Page Name</span>
                                                    <SortCaret active={testingSortField === 'name'} direction={testingSortDirection} />
                                                </button>
                                            </th>
                                            <th>
                                                <button
                                                    type="button"
                                                    className={`users-th-sort-btn ${testingSortField === 'createdAt' ? 'is-active' : ''}`}
                                                    onClick={() => handleTestingSort('createdAt')}
                                                    title={`Sort by Date Created (${testingSortField === 'createdAt' ? (testingSortDirection === 'asc' ? 'Oldest first' : 'Newest first') : 'Click to sort'})`}
                                                    aria-label={`Sort by Date Created, currently ${testingSortField === 'createdAt' ? testingSortDirection + 'ending' : 'unsorted'}`}
                                                >
                                                    <span>Date Created</span>
                                                    <SortCaret active={testingSortField === 'createdAt'} direction={testingSortDirection} />
                                                </button>
                                            </th>
                                            <th>
                                                <button
                                                    type="button"
                                                    className={`users-th-sort-btn ${testingSortField === 'lastModified' ? 'is-active' : ''}`}
                                                    onClick={() => handleTestingSort('lastModified')}
                                                    title={`Sort by Last Modified (${testingSortField === 'lastModified' ? (testingSortDirection === 'asc' ? 'Oldest first' : 'Newest first') : 'Click to sort'})`}
                                                    aria-label={`Sort by Last Modified, currently ${testingSortField === 'lastModified' ? testingSortDirection + 'ending' : 'unsorted'}`}
                                                >
                                                    <span>Last Modified</span>
                                                    <SortCaret active={testingSortField === 'lastModified'} direction={testingSortDirection} />
                                                </button>
                                            </th>
                                            <th style={{ textAlign: 'right' }}>Redirect Link</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {paginatedTestingPages.map((page) => {
                                            const initial = (page.name || 'T').charAt(0).toUpperCase();
                                            const pagePrefetch = createRoutePrefetchHandlers(page.route);

                                            return (
                                                <tr key={page.id}>
                                                    <td>
                                                        <div className="user-cell-info">
                                                            <div className="user-avatar avatar-testing" aria-hidden="true">
                                                                {initial}
                                                            </div>
                                                            <div className="testing-page-name-group">
                                                                <span className="user-name">{page.name}</span>
                                                                <code className="testing-page-route">{page.route}</code>
                                                            </div>
                                                        </div>
                                                    </td>
                                                    <td className="testing-date-cell testing-created-cell">
                                                        {formatTestingPageDate(page.createdAt)}
                                                    </td>
                                                    <td className="testing-date-cell testing-modified-cell">
                                                        {formatTestingPageDate(page.lastModified)}
                                                    </td>
                                                    <td style={{ textAlign: 'right' }}>
                                                        <Link
                                                            to={page.route}
                                                            className="action-dropdown-trigger testing-redirect-btn"
                                                            {...pagePrefetch}
                                                        >
                                                            <span>Open Page</span>
                                                            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                                                <line x1="5" y1="12" x2="19" y2="12"></line>
                                                                <polyline points="12 5 19 12 12 19"></polyline>
                                                            </svg>
                                                        </Link>
                                                    </td>
                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                </table>

                                {filteredTestingPages.length > TESTING_PER_PAGE && (
                                    <div className="users-pagination">
                                        <span className="pagination-info">
                                            Showing {((testingPage - 1) * TESTING_PER_PAGE) + 1}-{Math.min(testingPage * TESTING_PER_PAGE, filteredTestingPages.length)} of {filteredTestingPages.length} pages
                                        </span>
                                        <div className="pagination-controls">
                                            <button
                                                type="button"
                                                className="pagination-btn"
                                                disabled={testingPage === 1}
                                                onClick={() => setTestingPage(prev => Math.max(prev - 1, 1))}
                                            >
                                                Previous
                                            </button>
                                            <span className="pagination-page-num">Page {testingPage} of {totalTestingPages}</span>
                                            <button
                                                type="button"
                                                className="pagination-btn"
                                                disabled={testingPage >= totalTestingPages}
                                                onClick={() => setTestingPage(prev => Math.min(prev + 1, totalTestingPages))}
                                            >
                                                Next
                                            </button>
                                        </div>
                                    </div>
                                )}
                            </div>
                        )}
                    </section>

                    {/* Error Log Section */}

                    <section className="chart-container error-log-section">
                        <div className="chart-header error-log-header">
                            <div>
                                <div className="error-title-wrapper">
                                    <span className="chart-kicker error-kicker">Error Monitor</span>
                                    {unresolvedCount > 0 && (
                                        <span className="error-unresolved-badge">
                                            {unresolvedCount} Active
                                        </span>
                                    )}
                                </div>
                                <h4 className="chart-title">Client Error Logs</h4>
                            </div>

                            <div className="error-filter-pills">
                                <button
                                    className={`filter-btn ${errorView === 'active' ? 'active' : ''}`}
                                    onClick={() => setErrorView('active')}
                                >
                                    Active Errors ({unresolvedCount})
                                </button>
                                <button
                                    className={`filter-btn ${errorView === 'history' ? 'active' : ''}`}
                                    onClick={() => setErrorView('history')}
                                >
                                    History ({resolvedCount})
                                </button>
                                {resolvedCount > 0 && (
                                    <button
                                        type="button"
                                        className="purge-errors-btn"
                                        disabled={purgingErrors}
                                        onClick={() => setConfirmPurgeErrorsTarget(true)}
                                    >
                                        {purgingErrors ? 'Purging...' : `Purge Resolved (${resolvedCount})`}
                                    </button>
                                )}
                            </div>
                        </div>

                        {loadingErrors ? (
                            <div className="error-log-loading">Loading error logs...</div>
                        ) : displayedErrors.length === 0 ? (
                            <div className="error-log-empty">
                                <p>{errorView === 'history' ? 'No resolved error history available.' : 'No active client errors recorded.'}</p>
                            </div>
                        ) : (
                            <div className="error-list-wrapper">
                                {displayedErrors.map((err) => {
                                    const isExpanded = expandedErrorId === err.id;
                                    return (
                                        <div key={err.id} className={`error-item-card ${err.resolved ? 'is-resolved' : 'is-unresolved'}`}>
                                            <div className="error-item-main">
                                                <div className="error-meta">
                                                    <span className="error-date-badge">{err.date}</span>
                                                    <span className={`error-type-badge ${err.type || 'error'}`}>{err.type || 'Error'}</span>
                                                </div>

                                                <div className="error-message-box">
                                                    <div className="error-message-text">{err.message}</div>
                                                    {err.url && (
                                                        <div className="error-url-text">
                                                            <span>URL:</span> {err.url}
                                                        </div>
                                                    )}
                                                </div>

                                                <div className="error-actions-group">
                                                    <button
                                                        className={`resolve-toggle-btn ${err.resolved ? 'btn-resolved' : 'btn-unresolved'}`}
                                                        onClick={() => onRequestToggleResolved(err)}
                                                    >
                                                        {err.resolved ? '✓ Resolved' : 'Mark Resolved'}
                                                    </button>

                                                    {(err.stack || err.componentStack) && (
                                                        <button
                                                            className="details-toggle-btn"
                                                            onClick={() => toggleExpandError(err.id)}
                                                        >
                                                            {isExpanded ? 'Hide Details' : 'View Stack'}
                                                        </button>
                                                    )}
                                                </div>
                                            </div>

                                            {isExpanded && (
                                                <div className="error-details-drawer">
                                                    {err.userEmail && err.userEmail !== 'anonymous' && (
                                                        <div className="error-detail-field">
                                                            <strong>User:</strong> {err.userEmail} ({err.userId})
                                                        </div>
                                                    )}
                                                    {err.userAgent && (
                                                        <div className="error-detail-field">
                                                            <strong>User Agent:</strong> {err.userAgent}
                                                        </div>
                                                    )}
                                                    {err.stack && (
                                                        <div className="error-stack-block">
                                                            <div className="stack-title">Stack Trace:</div>
                                                            <pre>{err.stack}</pre>
                                                        </div>
                                                    )}
                                                    {err.componentStack && (
                                                        <div className="error-stack-block">
                                                            <div className="stack-title">Component Stack:</div>
                                                            <pre>{err.componentStack}</pre>
                                                        </div>
                                                    )}
                                                </div>
                                            )}
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </section>
                </div>
            </div>

            <ConfirmationModal
                isOpen={!!confirmResolveTarget}
                onClose={() => setConfirmResolveTarget(null)}
                onConfirm={handleConfirmToggleResolved}
                title={confirmResolveTarget?.currentResolved ? 'Reopen Error Log' : 'Mark Error as Resolved'}
                message={
                    confirmResolveTarget?.currentResolved
                        ? 'Are you sure you want to move this error back to active errors?'
                        : 'Are you sure you want to mark this error as resolved? It will be moved to History.'
                }
                variant={confirmResolveTarget?.currentResolved ? 'yellow' : 'approve'}
                confirmLabel={confirmResolveTarget?.currentResolved ? 'Yes, Reopen' : 'Yes, Mark Resolved'}
                cancelLabel="Cancel"
            />

            <ConfirmationModal
                isOpen={!!confirmRoleChangeTarget}
                onClose={() => setConfirmRoleChangeTarget(null)}
                onConfirm={handleConfirmRoleChange}
                title={confirmRoleChangeTarget?.currentRole === 'admin' ? 'Revoke Admin Privileges' : 'Grant Admin Privileges'}
                message={
                    confirmRoleChangeTarget?.currentRole === 'admin'
                        ? `Are you sure you want to change "${confirmRoleChangeTarget?.username}" from Admin to Standard User?`
                        : `Are you sure you want to promote "${confirmRoleChangeTarget?.username}" to Admin?`
                }
                variant={confirmRoleChangeTarget?.currentRole === 'admin' ? 'yellow' : 'approve'}
                confirmLabel={confirmRoleChangeTarget?.currentRole === 'admin' ? 'Yes, Demote' : 'Yes, Make Admin'}
                cancelLabel="Cancel"
            />

            <ConfirmationModal
                isOpen={!!confirmResetPasswordTarget}
                onClose={() => setConfirmResetPasswordTarget(null)}
                onConfirm={handleConfirmSendResetEmail}
                title="Send Password Reset Email"
                message={`Are you sure you want to send a password reset email to "${confirmResetPasswordTarget?.username}" (${confirmResetPasswordTarget?.email})? They will receive an email with a reset button and fallback link.`}
                variant="approve"
                confirmLabel="Send Reset Email"
                cancelLabel="Cancel"
            />

            <ConfirmationModal
                isOpen={!!confirmDeleteUserTarget}
                onClose={() => setConfirmDeleteUserTarget(null)}
                onConfirm={handleConfirmDeleteUser}
                title="Delete User Account"
                message={`Are you sure you want to permanently delete the account for "${confirmDeleteUserTarget?.username}" (${confirmDeleteUserTarget?.email})? This action cannot be undone.`}
                variant="danger"
                confirmLabel="Permanently Delete"
                cancelLabel="Cancel"
            />

            <ConfirmationModal
                isOpen={confirmPurgeErrorsTarget}
                onClose={() => setConfirmPurgeErrorsTarget(false)}
                onConfirm={handleConfirmPurgeErrors}
                title="Purge Resolved Error Logs"
                message={`Are you sure you want to permanently purge all (${resolvedCount}) resolved client error logs from Firebase Firestore? Active errors will remain.`}
                variant="danger"
                confirmLabel="Purge Resolved Errors"
                cancelLabel="Cancel"
            />

            <ConfirmationModal
                isOpen={confirmMaintenanceTarget}
                onClose={() => setConfirmMaintenanceTarget(false)}
                onConfirm={handleToggleMaintenance}
                title={maintenanceMode ? 'Turn OFF Maintenance Mode' : 'Turn ON Maintenance Mode'}
                message={
                    maintenanceMode
                        ? 'Are you sure you want to turn OFF Maintenance Mode and restore normal public access to the platform?'
                        : 'Are you sure you want to turn ON Maintenance Mode? Regular users will be redirected to the Maintenance page until turned off.'
                }
                variant={maintenanceMode ? 'approve' : 'danger'}
                confirmLabel={maintenanceMode ? 'Turn OFF Maintenance' : 'Turn ON Maintenance'}
                cancelLabel="Cancel"
            />
        </div>
    );
};

export default AdminDashboard;

