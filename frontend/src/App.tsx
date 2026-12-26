import { GuestOnly, RequireAuth } from '@/components/route-guards';
import AuthCallback from '@/pages/auth/callback';
import FindJobs from '@/pages/jobs';
import { Privacy, Terms } from '@/pages/legal';
import Login from '@/pages/login';
import NotFound from '@/pages/not-found';
import EditResume from '@/pages/resumes/edit';
import ResumesIndex from '@/pages/resumes/index';
import ShowResume from '@/pages/resumes/show';
import Settings from '@/pages/settings';
import SharedResume from '@/pages/shared';
import Training from '@/pages/training';
import TryPage from '@/pages/try';
import TryPreview from '@/pages/try-preview';
import Welcome from '@/pages/welcome';
import { Route, Routes } from 'react-router-dom';

export default function App() {
    return (
        <Routes>
            <Route path="/" element={<Welcome />} />
            <Route path="/privacy" element={<Privacy />} />
            <Route path="/terms" element={<Terms />} />

            {/* Make, download and print a resume without an account; saving it needs one. */}
            <Route path="/try" element={<TryPage />} />
            <Route path="/try/preview" element={<TryPreview />} />

            <Route element={<GuestOnly />}>
                <Route path="/login" element={<Login />} />
            </Route>

            {/* Where the backend sends the browser after Google sign-in. */}
            <Route path="/auth/callback" element={<AuthCallback />} />

            {/* Public read-only share links. */}
            <Route path="/r/:token" element={<SharedResume />} />

            <Route element={<RequireAuth />}>
                <Route path="/resumes" element={<ResumesIndex />} />
                <Route path="/resumes/:id/edit" element={<EditResume />} />
                <Route path="/resumes/:id" element={<ShowResume />} />
                <Route path="/jobs" element={<FindJobs />} />
                <Route path="/training" element={<Training />} />
                <Route path="/settings" element={<Settings />} />
            </Route>

            <Route path="*" element={<NotFound />} />
        </Routes>
    );
}
