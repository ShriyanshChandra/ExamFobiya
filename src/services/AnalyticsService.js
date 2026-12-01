import { getApiUrl } from '../utils/api';
import { auth } from '../firebase';

const DEFAULT_ANALYTICS = {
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

export const fetchAnalyticsData = async () => {
    try {
        const headers = await getAuthHeaders();
        const response = await fetch(getApiUrl('/api/admin/analytics'), { headers });

        if (!response.ok) {
            throw new Error('Failed to fetch analytics data.');
        }

        const data = await response.json();

        return {
            ...DEFAULT_ANALYTICS,
            ...data,
            genreData: Array.isArray(data.genreData) ? data.genreData : [],
            questionsData: Array.isArray(data.questionsData) ? data.questionsData : [],
            programmingData: Array.isArray(data.programmingData) ? data.programmingData : [],
            solvedPyqsData: Array.isArray(data.solvedPyqsData) ? data.solvedPyqsData : [],
            hasSolvedPyqsData: Array.isArray(data.solvedPyqsData)
        };
    } catch (error) {
        console.error('Error fetching analytics data:', error);
        return DEFAULT_ANALYTICS;
    }
};

export const fetchApiKeysStatus = async () => {
    try {
        const headers = await getAuthHeaders();
        const response = await fetch(getApiUrl('/api/admin/api-keys-status'), { headers });
        if (!response.ok) {
            throw new Error('Failed to fetch API keys status.');
        }
        return await response.json();
    } catch (error) {
        console.error('Error fetching API keys status:', error);
        return {
            lastPingAt: null,
            lastPingFormatted: 'Never',
            keys: []
        };
    }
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


