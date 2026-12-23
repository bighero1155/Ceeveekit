import GoogleButton from '@/components/google-button';
import AuthLayout from '@/layouts/auth-layout';
import { returnTo, signInNotice } from '@/lib/auth';
import { useEffect, useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';

/** Sign-in is only through Google; a new Google account gets a Ceeveekit account automatically. */
export default function Login() {
    const location = useLocation();
    const [params] = useSearchParams();
    // Set by the backend when Google sign-in fails or is cancelled.
    const error = params.get('error');
    const state = location.state as { notice?: string; from?: string } | null;
    const [stored] = useState(signInNotice.peek);
    const notice = state?.notice ?? stored;

    // Shown once; and remember the page that sent them here, to return to it
    // after Google sign-in.
    useEffect(() => {
        signInNotice.clear();
        if (state?.from) returnTo.set(state.from);
    }, [state?.from]);

    useEffect(() => {
        document.title = 'Sign in - Ceeveekit';
    }, []);

    return (
        <AuthLayout title="Sign in to Ceeveekit" description="Use your Google account. First time here? Your account is created automatically.">
            <div className="grid gap-5">
                {notice && <p className="bg-muted rounded-md border px-3 py-2 text-center text-sm">{notice}</p>}
                {error && <p className="border-destructive/40 text-destructive rounded-md border px-3 py-2 text-center text-sm">{error}</p>}
                <GoogleButton />
                <p className="text-muted-foreground text-center text-xs">
                    We only get your name and email address from Google. By continuing you agree to the{' '}
                    <Link to="/terms" className="hover:text-foreground underline underline-offset-4">
                        terms
                    </Link>{' '}
                    and{' '}
                    <Link to="/privacy" className="hover:text-foreground underline underline-offset-4">
                        privacy policy
                    </Link>
                    .
                </p>
            </div>
        </AuthLayout>
    );
}
