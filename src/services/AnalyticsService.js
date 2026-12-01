import { getApiUrl } from '../utils/api';
import { auth } from '../firebase';
import { fetchRegisteredUsers } from './UserService';
import { fetchMaintenanceMode } from './SystemSettingsService';
import { fetchRecentClientErrors } from './ErrorLoggerService';

const ADMIN_DASHBOARD_CACHE_PREFIX = 'examfobiya_admin_dashboard_cache_v1:';
const PRELOAD_REUSE_WINDOW_MS = 45 * 1000;

export const DEFAULT_ANALYTICS = {
    totalBooks: 0,
    newBooksCount: 0,
    genreData: [],
    totalQuestions: 0,
    questionsData: [],
    totalProgrammingSolutions: 0,
    programmingData: [],
    totalSolvedPyqs: 0,
    solvedPyqsData: [],
    hasSolvedPyqsData: false
};

export const DEFAULT_API_KEYS_DATA = {
    lastPingAt: null,
    lastPingFormatted: 'Never',
    keys: []
};

export const isAdminUser = (user) => Boolean(user && user.role === 'admin');

let inMemoryAdminPreload = null;

const getCacheStorageKey = (uid) => `${ADMIN_DASHBOARD_CACHE_PREFIX}${uid}`;

export const getCachedAdminDashboardData = (uid) => {
    if (!uid || typeof window === 'undefined') return null;
    try {
        const raw = window.localStorage.getItem(getCacheStorageKey(uid));
        if (!raw) return null;
        const parsed = JSON.parse(raw);
        return parsed && typeof parsed === 'object' ? parsed : null;
    } catch {
        return null;
    }
};

const updateCachedAdminDashboardData = (uid, patch) => {
    if (!uid || typeof window === 'undefined') return;
    try {
        const existing = getCachedAdminDashboardData(uid) || {};
        const nextPayload = {
            ...existing,
            ...patch,
            updatedAt: Date.now()
        };
        window.localStorage.setItem(getCacheStorageKey(uid), JSON.stringify(nextPayload));
    } catch {
        // Ignore storage quota/privacy mode errors
    }
};

export const clearAdminDashboardCache = () => {
    inMemoryAdminPreload = null;
    if (typeof window === 'undefined') return;
    try {
        const keysToRemove = [];
        for (let i = 0; i < window.localStorage.length; i += 1) {
            const key = window.localStorage.key(i);
            if (key && key.startsWith(ADMIN_DASHBOARD_CACHE_PREFIX)) {
                keysToRemove.push(key);
            }
        }
        keysToRemove.forEach((key) => window.localStorage.removeItem(key));
    } catch {
        // Ignore storage access errors
    }
};

const getAuthHeaders = async () => {
    const user = auth.currentUser;
    if (!user) return {};
    try {
        const token = await user.getIdToken();
        return { 'Authorization': `Bearer ${token}` };
    } catch (err) {
        console.error('Failed to get auth token:', err);
        return {};
    }
};

const fetchAdminJson = async (endpoint) => {
    const headers = await getAuthHeaders();
    if (!headers.Authorization) {
        throw new Error('Authentication required.');
    }
    const response = await fetch(getApiUrl(endpoint), { headers });
    if (!response.ok) {
        throw new Error(`Request to ${endpoint} failed with status ${response.status}`);
    }
    return response.json();
};

const normalizeAnalyticsData = (data = {}) => ({
    ...DEFAULT_ANALYTICS,
    ...data,
    genreData: Array.isArray(data.genreData) ? data.genreData : [],
    questionsData: Array.isArray(data.questionsData) ? data.questionsData : [],
    programmingData: Array.isArray(data.programmingData) ? data.programmingData : [],
    solvedPyqsData: Array.isArray(data.solvedPyqsData) ? data.solvedPyqsData : [],
    hasSolvedPyqsData: Array.isArray(data.solvedPyqsData)
});

const fetchCachedAdminEndpoint = async (endpoint, cacheField, transform, fallbackValue, logLabel) => {
    try {
        const raw = await fetchAdminJson(endpoint);
        const value = transform ? transform(raw) : raw;
        if (auth.currentUser?.uid) {
            updateCachedAdminDashboardData(auth.currentUser.uid, { [cacheField]: value });
        }
        return { ok: true, value };
    } catch (error) {
        console.error(`Error ${logLabel}:`, error);
        return { ok: false, value: fallbackValue };
    }
};

export const fetchAnalyticsData = async () => {
    const { value } = await fetchCachedAdminEndpoint(
        '/api/admin/analytics',
        'stats',
        normalizeAnalyticsData,
        DEFAULT_ANALYTICS,
        'fetching analytics data'
    );
    return value;
};

export const fetchApiKeysStatus = async () => {
    const { value } = await fetchCachedAdminEndpoint(
        '/api/admin/api-keys-status',
        'apiKeysData',
        null,
        DEFAULT_API_KEYS_DATA,
        'fetching API keys status'
    );
    return value;
};

/**
 * Starts all Admin Dashboard requests in parallel for verified admin users only.
 * Deduplicates recent preloaded requests for the same admin UID.
 */
export const startAdminDashboardParallelLoad = (user, { reusePreloaded = true } = {}) => {
    if (!isAdminUser(user) || !auth.currentUser || auth.currentUser.uid !== user.uid) {
        return null;
    }

    const uid = user.uid;
    const now = Date.now();
    if (
        reusePreloaded &&
        inMemoryAdminPreload &&
        inMemoryAdminPreload.uid === uid &&
        now - inMemoryAdminPreload.startedAt < PRELOAD_REUSE_WINDOW_MS
    ) {
        return inMemoryAdminPreload;
    }

    const clearIfThisBatchFailed = (res) => {
        if (!res?.ok && inMemoryAdminPreload === batch) {
            inMemoryAdminPreload = null;
        }
        return res;
    };

    const batch = {
        uid,
        startedAt: now,
        analyticsPromise: fetchCachedAdminEndpoint(
            '/api/admin/analytics',
            'stats',
            normalizeAnalyticsData,
            DEFAULT_ANALYTICS,
            'fetching analytics data'
        ).then(clearIfThisBatchFailed),
        apiKeysPromise: fetchCachedAdminEndpoint(
            '/api/admin/api-keys-status',
            'apiKeysData',
            null,
            DEFAULT_API_KEYS_DATA,
            'fetching API keys status'
        ).then(clearIfThisBatchFailed),
        usersPromise: fetchRegisteredUsers().catch((err) => {
            console.error('Failed to load users:', err);
            return [];
        }),
        maintenancePromise: fetchMaintenanceMode().catch(() => null),
        errorsPromise: fetchRecentClientErrors(50).catch((err) => {
            console.error('Failed to load client errors:', err);
            return [];
        })
    };

    inMemoryAdminPreload = batch;
    return batch;
};

/**
 * Idle preloader called only when an already signed-in admin opens the app.
 */
export const preloadAdminDashboardData = (user) => {
    return startAdminDashboardParallelLoad(user, { reusePreloaded: true });
};

export const triggerApiKeyPing = async (target = 'all') => {
    const authHeaders = await getAuthHeaders();
    const response = await fetch(getApiUrl('/api/admin/keepalive-ping'), {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            ...authHeaders
        },
        body: JSON.stringify({ target })
    });

    if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData.message || errData.error || 'Failed to ping API key.');
    }

    return await response.json();
};


