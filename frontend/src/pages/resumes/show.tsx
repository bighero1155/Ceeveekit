import ResumeViewer from '@/components/resume/resume-viewer';
import ShareDialog from '@/components/resume/share-dialog';
import { Button } from '@/components/ui/button';
import { useResume } from '@/hooks/use-resume';
import NotFound from '@/pages/not-found';
import { ArrowLeft, Briefcase, LoaderCircle } from 'lucide-react';
import { useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';

/**
 * The owner's preview of one resume: download as PDF or Word (after a quick
 * check for leftovers), print, or share a read-only link.
 */
export default function ShowResume() {
    const { id } = useParams();
    const state = useResume(id);

    useEffect(() => {
        if (state.status === 'ready') document.title = state.resume.title;
    }, [state]);

    if (state.status === 'loading') return <LoaderCircle className="text-muted-foreground mx-auto mt-24 size-6 animate-spin" />;
    if (state.status === 'error') return <NotFound message={state.message} />;

    const { resume } = state;
    const editLink = `/resumes/${resume.id}/edit`;

    return (
        <ResumeViewer
            resume={resume}
            check
            start={
                <Button variant="ghost" className="px-2 sm:px-4" asChild>
                    <Link to={editLink}>
                        <ArrowLeft />
                        <span>
                            Back<span className="hidden sm:inline"> to editor</span>
                        </span>
                    </Link>
                </Button>
            }
            actions={
                <>
                    <Button variant="ghost" className="px-2 sm:px-4" asChild title="Where to apply with this resume">
                        <Link to="/jobs">
                            <Briefcase /> Find jobs
                        </Link>
                    </Button>
                    <ShareDialog resumeId={resume.id} token={resume.share_token ?? null} />
                </>
            }
            fixLink={
                <Button variant="outline" asChild>
                    <Link to={editLink}>Fix in editor</Link>
                </Button>
            }
        />
    );
}
