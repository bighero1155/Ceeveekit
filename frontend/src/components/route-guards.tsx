import { useAuth } from '@/lib/auth';
import { LoaderCircle } from 'lucide-react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';

export function FullPageSpinner() {
    return (
        <div className="flex min-h-screen items-center justify-center">
            <LoaderCircle className="text-muted-foreground size-6 animate-spin" />
        </div>
    );
}

/** Only for signed-in users; others go to /login and come back afterwards. */
export function RequireAuth() {
    const { user, loading } = useAuth();
    const location = useLocation();

    if (loading) return <FullPageSpinner />;
    if (!user) return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
    return <Outlet />;
}

/** Only for guests (the sign-in page); signed-in users go to their resumes. */
export function GuestOnly() {
    const { user, loading } = useAuth();

    if (loading) return <FullPageSpinner />;
    if (user) return <Navigate to="/resumes" replace />;
    return <Outlet />;
}
