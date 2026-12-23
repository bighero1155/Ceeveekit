import ResumeViewer from '@/components/resume/resume-viewer';
import { normalize } from '@/hooks/use-resume';
import { api, ApiError } from '@/lib/api';
import NotFound from '@/pages/not-found';
import { type ResumeDocumentData } from '@/types/resume';
import { LoaderCircle } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';

type State = { status: 'loading' } | { status: 'error'; message: string } | { status: 'ready'; resume: ResumeDocumentData };

/** A resume opened from a public share link (/r/:token). No sign-in needed. */
export default function SharedResume() {
    const { token } = useParams();
    const [state, setState] = useState<State>({ status: 'loading' });

    useEffect(() => {
        const controller = new AbortController();
        api.get<ResumeDocumentData>(`/shared/${token}`, controller.signal)
            .then((resume) => setState({ status: 'ready', resume: normalize(resume) }))
            .catch((err) => {
                if (controller.signal.aborted) return;
                setState({
                    status: 'error',
                    message: err instanceof ApiError && err.status === 404 ? 'This link is no longer available.' : 'Could not load this resume.',
                });
            });
        return () => controller.abort();
    }, [token]);

    // Keep shared resumes out of search results.
    useEffect(() => {
        const meta = document.createElement('meta');
        meta.name = 'robots';
        meta.content = 'noindex';
        document.head.appendChild(meta);
        return () => meta.remove();
    }, []);

    useEffect(() => {
        if (state.status === 'ready') document.title = state.resume.content.personal.full_name || state.resume.title;
    }, [state]);

    if (state.status === 'loading') return <LoaderCircle className="text-muted-foreground mx-auto mt-24 size-6 animate-spin" />;
    if (state.status === 'error') return <NotFound message={state.message} />;

    return (
        <ResumeViewer
            resume={state.resume}
            photoPath={`/shared/${token}/photo`}
            start={
                <Link to="/" className="text-muted-foreground hover:text-foreground text-sm font-medium">
                    Made with Ceeveekit
                </Link>
            }
        />
    );
}
