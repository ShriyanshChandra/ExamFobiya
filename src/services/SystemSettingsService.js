import { db, auth } from '../firebase';
import { doc, getDoc, setDoc, onSnapshot } from 'firebase/firestore';
import { getApiUrl } from '../utils/api';

const MAINTENANCE_CACHE_KEY = 'examfobiya_maintenance_mode';

export const getCachedMaintenanceMode = () => {
    try {
        return localStorage.getItem(MAINTENANCE_CACHE_KEY) === 'true';
    } catch {
        return false;
    }
};

const setCachedMaintenanceMode = (enabled) => {
    try {
        localStorage.setItem(MAINTENANCE_CACHE_KEY, enabled ? 'true' : 'false');
    } catch {
        // Ignore storage errors in restricted contexts
    }
};

const getAuthHeaders = async () => {
    const currentUser = auth.currentUser;
    if (!currentUser) return {};
    try {
        const token = await currentUser.getIdToken();
        return { 'Authorization': `Bearer ${token}` };
    } catch (err) {
        return {};
    }
};

/**
 * Fetches the current Maintenance Mode status (Firestore-first, backend fallback)
 */
export const fetchMaintenanceMode = async () => {
    try {
        const docRef = doc(db, 'stats', 'system_settings');
        const snap = await getDoc(docRef);
        if (snap.exists()) {
            const active = !!snap.data().maintenanceMode;
            setCachedMaintenanceMode(active);
            return active;
        }
        setCachedMaintenanceMode(false);
        return false;
    } catch (err) {
        try {
            const response = await fetch(getApiUrl('/api/maintenance-mode')).catch(() => null);
            if (response && response.ok) {
                const data = await response.json();
                const active = !!data.maintenanceMode;
                setCachedMaintenanceMode(active);
                return active;
            }
        } catch {
            // Fall through to cached state
        }
        console.error('Failed to fetch maintenance mode status:', err);
        return getCachedMaintenanceMode();
    }
};

/**
 * Toggles or sets the Maintenance Mode status via Backend API or Firestore fallback
 */
export const setMaintenanceMode = async (enabled) => {
    let backendError = null;

    try {
        const headers = await getAuthHeaders();
        const response = await fetch(getApiUrl('/api/admin/maintenance-mode'), {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                ...headers
            },
            body: JSON.stringify({ enabled: !!enabled })
        });

        if (response.ok) {
            setCachedMaintenanceMode(!!enabled);
            return true;
        }
        const errData = await response.json().catch(() => ({}));
        backendError = errData.error || `HTTP ${response.status}`;
    } catch (err) {
        console.warn('Backend maintenance-mode API failed, trying direct Firestore:', err);
        backendError = err.message;
    }

    try {
        const docRef = doc(db, 'stats', 'system_settings');
        await setDoc(docRef, { 
            maintenanceMode: !!enabled, 
            updatedAt: new Date().toISOString() 
        }, { merge: true });
        setCachedMaintenanceMode(!!enabled);
        return true;
    } catch (firestoreErr) {
        console.error('Firestore direct update for maintenance mode failed:', firestoreErr);
        throw new Error(backendError || firestoreErr.message || 'Failed to update maintenance mode.');
    }
};

/**
 * Subscribes to real-time Maintenance Mode updates
 */
export const subscribeToMaintenanceMode = (callback, onError) => {
    const docRef = doc(db, 'stats', 'system_settings');
    return onSnapshot(docRef, (snap) => {
        const active = snap.exists() ? !!snap.data().maintenanceMode : false;
        setCachedMaintenanceMode(active);
        callback(active);
    }, (err) => {
        console.error('Maintenance mode listener error:', err);
        if (onError) onError(err);
        callback(getCachedMaintenanceMode());
    });
};
