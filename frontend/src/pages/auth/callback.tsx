import { tokenStore } from '@/lib/api';
import { returnTo, signInStarted, useAuth } from '@/lib/auth';
import { LoaderCircle } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';

/**
 * Where the backend sends the browser after Google sign-in:
 * /auth/callback#token=... Stores the token, loads the user, moves on.
 */
export default function AuthCallback() {
    const { refresh } = useAuth();
    const navigate = useNavigate();
    const started = useRef(false);

    useEffect(() => {
        if (started.current) return;
        started.current = true;

        const token = new URLSearchParams(window.location.hash.slice(1)).get('token');
        // Take the token out of the address bar (and history) straight away.
        window.history.replaceState(null, '', window.location.pathname);

        // Always taken, so a mark can't be left behind for a later link.
        const startedHere = signInStarted.take();
        if (!token || !startedHere) {
            navigate('/login?error=' + encodeURIComponent('Google sign-in did not complete. Please try again.'), { replace: true });
            return;
        }

        tokenStore.set(token);
        refresh()
            .then(() => navigate(returnTo.take() ?? '/resumes', { replace: true }))
            .catch(() => {
                tokenStore.clear();
                navigate('/login?error=' + encodeURIComponent('Could not finish signing in. Please try again.'), { replace: true });
            });
    }, [navigate, refresh]);

    return (
        <div className="flex min-h-screen items-center justify-center">
            <LoaderCircle className="text-muted-foreground size-6 animate-spin" />
        </div>
    );
}
