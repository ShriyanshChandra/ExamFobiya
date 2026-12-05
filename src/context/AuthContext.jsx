import React, { createContext, useState, useContext, useEffect, useCallback, useMemo } from 'react';
import { auth, db, googleProvider } from '../firebase';
import { onAuthStateChanged, signInWithEmailAndPassword, signOut, createUserWithEmailAndPassword, signInWithPopup } from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { getApiUrl } from '../utils/api';
import { sendWelcomeEmail } from '../services/UserService';
import { clearAdminDashboardCache } from '../services/AnalyticsService';

const AuthContext = createContext(null);
const VIEW_MODE_STORAGE_KEY = 'examfobiya_admin_view_mode';

const readStoredViewMode = (uid) => {
    if (!uid || typeof window === 'undefined') return 'admin';
    try {
        const raw = window.sessionStorage.getItem(VIEW_MODE_STORAGE_KEY);
        if (!raw) return 'admin';
        const parsed = JSON.parse(raw);
        if (parsed && parsed.uid === uid && (parsed.mode === 'user' || parsed.mode === 'admin')) {
            return parsed.mode;
        }
    } catch {
        // Ignore sessionStorage read errors
    }
    return 'admin';
};

const writeStoredViewMode = (uid, mode) => {
    if (!uid || typeof window === 'undefined') return;
    try {
        window.sessionStorage.setItem(VIEW_MODE_STORAGE_KEY, JSON.stringify({ uid, mode }));
    } catch {
        // Ignore sessionStorage write errors
    }
};

const clearStoredViewMode = () => {
    if (typeof window === 'undefined') return;
    try {
        window.sessionStorage.removeItem(VIEW_MODE_STORAGE_KEY);
    } catch {
        // Ignore sessionStorage errors
    }
};

export const AuthProvider = ({ children }) => {
    const [rawUser, setRawUser] = useState(null);
    const [viewMode, setViewModeState] = useState('admin');
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, async (item) => {
            if (item) {
                // User is signed in, fetch additional data (role) from Firestore
                try {
                    const userDoc = await getDoc(doc(db, "users", item.uid));
                    if (userDoc.exists()) {
                        const userData = userDoc.data();
                        const resolvedUser = { ...item, ...userData };
                        setRawUser(resolvedUser);
                        if (userData?.role === 'admin') {
                            setViewModeState(readStoredViewMode(item.uid));
                        } else {
                            clearStoredViewMode();
                            setViewModeState('admin');
                        }
                    } else {
                        // User exists in Auth but not Firestore (e.g. created in Console)
                        // Create default user doc
                        await setDoc(doc(db, "users", item.uid), {
                            email: item.email,
                            role: 'user',
                            username: item.email.split('@')[0],
                            createdAt: new Date()
                        });
                        clearStoredViewMode();
                        setViewModeState('admin');
                        setRawUser({ ...item, role: 'user' });
                    }
                } catch (error) {
                    console.error("Error fetching/creating user data:", error);
                    clearStoredViewMode();
                    setViewModeState('admin');
                    setRawUser(item);
                }
            } else {
                clearAdminDashboardCache();
                clearStoredViewMode();
                setViewModeState('admin');
                setRawUser(null);
            }
            setLoading(false);
        });

        return () => unsubscribe();
    }, []);

    const login = useCallback((email, password) => {
        return signInWithEmailAndPassword(auth, email, password);
    }, []);

    const checkAccountExists = useCallback(async (email) => {
        const normalizedEmail = email.trim().toLowerCase();
        const currentUser = auth.currentUser;
        if (!currentUser || currentUser.email?.toLowerCase() !== normalizedEmail) {
            throw new Error('Not authorized to verify this account.');
        }
        const token = await currentUser.getIdToken();
        const response = await fetch(getApiUrl('/api/check-account-exists'), {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` }
        });

        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            throw new Error(errorData.error || 'Failed to verify account.');
        }

        const result = await response.json();
        return result.exists === true;
    }, []);

    const register = useCallback(async (email, password, _role, username) => {
        const normalizedEmail = email.trim().toLowerCase();
        let result;

        try {
            result = await createUserWithEmailAndPassword(auth, normalizedEmail, password);
        } catch (error) {
            if (error.code === 'auth/email-already-in-use') {
                throw new Error('Account already exists. Please login.');
            }

            throw error;
        }

        // Public registration always creates a standard user. Administrator access
        // must be granted through an existing administrator's workflow.
        await setDoc(doc(db, "users", result.user.uid), {
            email: normalizedEmail,
            role: 'user',
            username,
            createdAt: new Date()
        });

        // Trigger welcome email asynchronously
        sendWelcomeEmail(normalizedEmail, username);

        return result;
    }, []);


    const updateUsername = useCallback(async (newUsername) => {
        if (!rawUser?.uid) throw new Error('Not authenticated.');
        const trimmed = newUsername.trim();
        await setDoc(doc(db, 'users', rawUser.uid), { username: trimmed }, { merge: true });
        setRawUser((current) => (current ? { ...current, username: trimmed } : current));
    }, [rawUser?.uid]);

    const loginWithGoogle = useCallback(async () => {
        let result;
        try {
            result = await signInWithPopup(auth, googleProvider);
        } catch (error) {
            // Popup closed by user or blocked — surface a clean error
            if (error.code === 'auth/popup-closed-by-user' || error.code === 'auth/cancelled-popup-request') {
                throw new Error('Sign-in cancelled. Please try again.');
            }
            if (error.code === 'auth/popup-blocked') {
                throw new Error('Popup was blocked by your browser. Please allow popups for this site and try again.');
            }
            if (error.code === 'auth/network-request-failed') {
                throw new Error('Network error. Please check your connection and try again.');
            }
            throw new Error(error.message.replace('Firebase: ', '') || 'Google sign-in failed. Please try again.');
        }

        const { user } = result;
        // Upsert Firestore user doc — preserves existing role if already set
        try {
            const userDocRef = doc(db, 'users', user.uid);
            const existingDoc = await getDoc(userDocRef);
            if (!existingDoc.exists()) {
                const userDisplayName = user.displayName || user.email.split('@')[0];
                // New user — create doc with default role
                await setDoc(userDocRef, {
                    email: user.email,
                    username: userDisplayName,
                    photoURL: user.photoURL || '',
                    role: 'user',
                    createdAt: new Date(),
                    provider: 'google'
                });
                // Send welcome email for first-time Google sign up
                sendWelcomeEmail(user.email, userDisplayName);
            } else {
                // Returning user — just update photoURL/username if present
                await setDoc(userDocRef, {
                    photoURL: user.photoURL || existingDoc.data().photoURL || '',
                    username: existingDoc.data().username || user.displayName || user.email.split('@')[0]
                }, { merge: true });
            }
        } catch (firestoreError) {
            console.error('[AuthContext] Firestore upsert failed after Google sign-in:', firestoreError);
            // Don't block the user — auth succeeded even if Firestore fails
        }

        return result;
    }, []);

    const actualRole = rawUser?.role || null;
    const isActualAdmin = actualRole === 'admin';
    const activeViewRole = isActualAdmin ? viewMode : actualRole;

    const setViewMode = useCallback((nextMode) => {
        if (!isActualAdmin || !rawUser?.uid) return;
        const normalized = nextMode === 'user' ? 'user' : 'admin';
        setViewModeState(normalized);
        writeStoredViewMode(rawUser.uid, normalized);
    }, [isActualAdmin, rawUser?.uid]);

    const toggleViewMode = useCallback(() => {
        if (!isActualAdmin) return;
        setViewMode(viewMode === 'admin' ? 'user' : 'admin');
    }, [isActualAdmin, setViewMode, viewMode]);

    const user = useMemo(() => {
        if (!rawUser) return null;
        if (!isActualAdmin || viewMode === 'admin') {
            return rawUser;
        }
        // Simulate standard user role in UI state only; Firestore account role remains 'admin'
        return {
            ...rawUser,
            role: 'user',
            actualRole: 'admin'
        };
    }, [rawUser, isActualAdmin, viewMode]);

    const logout = useCallback(() => {
        clearAdminDashboardCache();
        clearStoredViewMode();
        setViewModeState('admin');
        return signOut(auth);
    }, []);

    const value = useMemo(() => ({
        user,
        rawUser,
        actualRole,
        isActualAdmin,
        viewMode: activeViewRole,
        setViewMode,
        toggleViewMode,
        login,
        register,
        logout,
        loading,
        checkAccountExists,
        updateUsername,
        loginWithGoogle
    }), [user, rawUser, actualRole, isActualAdmin, activeViewRole, setViewMode, toggleViewMode, login, register, logout, loading, checkAccountExists, updateUsername, loginWithGoogle]);

    return (
        <AuthContext.Provider value={value}>
            {children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => useContext(AuthContext);
