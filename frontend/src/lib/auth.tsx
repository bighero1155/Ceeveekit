import { api, ApiError, setUnauthorizedHandler, tokenStore } from '@/lib/api';
import { clearAllDrafts } from '@/lib/drafts';
import { type User } from '@/types/user';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

type AuthContextValue = {
    user: User | null;
    /** True while checking a saved token on first load. */
    loading: boolean;
    logout: () => Promise<void>;
    /** Replaces the signed-in user, e.g. after editing the profile. */
    setUser: (user: User) => void;
    /** Loads the signed-in user for the saved token (after Google sign-in). */
    refresh: () => Promise<void>;
    /** Forgets the token locally, after the server already revoked it. */
    signOutLocally: () => void;
};

const AuthContext = createContext<AuthContextValue | null>(null);

const NOTICE_KEY = 'signin_notice';
const RETURN_KEY = 'signin_return_to';

/** Why the person was sent to sign in, shown once on the sign-in page. */
export const signInNotice = {
    peek: () => sessionStorage.getItem(NOTICE_KEY),
    clear: () => sessionStorage.removeItem(NOTICE_KEY),
};

/** The page to go back to after Google sign-in (which leaves the app, so router state is lost). */
export const returnTo = {
    set: (path: string) => sessionStorage.setItem(RETURN_KEY, path),
    take: () => {
        const path = sessionStorage.getItem(RETURN_KEY);
        sessionStorage.removeItem(RETURN_KEY);
        // Only paths inside this app.
        return path && path.startsWith('/') && !path.startsWith('//') ? path : null;
    },
};

const STARTED_KEY = 'signin_started';
const STARTED_MAX_MS = 60 * 60 * 1000;

/**
 * Remembers that a sign-in began in this browser. Without it, a link someone
 * sends (/auth/callback#token=…) could quietly sign you in to their account.
 */
export const signInStarted = {
    mark: () => localStorage.setItem(STARTED_KEY, String(Date.now())),
    take: () => {
        const at = Number(localStorage.getItem(STARTED_KEY));
        localStorage.removeItem(STARTED_KEY);
        return at > 0 && Date.now() - at < STARTED_MAX_MS;
    },
};

/** Waits between tries to restore a sign-in while the server can't be reached (it may be waking up). */
const RESTORE_RETRY_MS = [2000, 4000, 8000];

export function AuthProvider({ children }: { children: ReactNode }) {
    const [user, setUser] = useState<User | null>(null);
    const [loading, setLoading] = useState(() => tokenStore.get() !== null);

    const signOutLocally = useCallback(() => {
        tokenStore.clear();
        setUser(null);
    }, []);

    // Restore the session from a saved token.
    useEffect(() => {
        setUnauthorizedHandler(() => {
            // A saved sign-in stopped working (unused too long, or revoked elsewhere).
            if (tokenStore.get()) {
                sessionStorage.setItem(NOTICE_KEY, 'You were signed out. Sign in again to carry on. Any unsaved changes are kept on this device.');
            }
            signOutLocally();
        });

        let cancelled = false;
        const restore = async () => {
            for (let attempt = 0; !cancelled; attempt++) {
                try {
                    const restored = await api.get<User>('/user');
                    if (!cancelled) setUser(restored);
                    break;
                } catch (err) {
                    // Refused: the handler above has already signed them out.
                    if (err instanceof ApiError && err.status === 401) break;
                    // Anything else says nothing about the sign-in, so keep it.
                    if (attempt >= RESTORE_RETRY_MS.length) {
                        if (!cancelled) {
                            sessionStorage.setItem(
                                NOTICE_KEY,
                                'Ceeveekit could not be reached. You may still be signed in: reload this page in a minute.',
                            );
                        }
                        break;
                    }
                    await new Promise((resolve) => setTimeout(resolve, RESTORE_RETRY_MS[attempt]));
                }
            }
            if (!cancelled) setLoading(false);
        };
        if (tokenStore.get()) void restore();

        return () => {
            cancelled = true;
            setUnauthorizedHandler(null);
        };
    }, [signOutLocally]);

    const value = useMemo<AuthContextValue>(() => {
        return {
            user,
            loading,
            logout: async () => {
                await api.post('/logout').catch(() => undefined);
                clearAllDrafts();
                signOutLocally();
            },
            setUser,
            refresh: async () => {
                if (tokenStore.get()) setUser(await api.get<User>('/user'));
            },
            signOutLocally,
        };
    }, [user, loading, signOutLocally]);

    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
    const ctx = useContext(AuthContext);
    if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
    return ctx;
}
