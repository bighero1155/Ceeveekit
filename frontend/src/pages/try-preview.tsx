import ResumeViewer from '@/components/resume/resume-viewer';
import { Button } from '@/components/ui/button';
import { useLeaveWarning } from '@/hooks/use-leave-warning';
import { useAuth } from '@/lib/auth';
import { GUEST_SAVE_PATH, readGuestResume, signInToSave } from '@/lib/guest-resume';
import { ArrowLeft, Save } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';

/** A guest's preview: downloading and printing are free, saving needs an account. */
export default function TryPreview() {
    const { user } = useAuth();
    const [resume] = useState(readGuestResume);

    useLeaveWarning(resume !== null);

    useEffect(() => {
        document.title = 'Preview - Ceeveekit';
    }, []);

    if (!resume) return <Navigate to="/try" replace />;

    return (
        <ResumeViewer
            resume={resume}
            check
            start={
                <Button variant="ghost" className="px-2 sm:px-4" asChild>
                    <Link to="/try">
                        <ArrowLeft />
                        <span>
                            Back<span className="hidden sm:inline"> to editor</span>
                        </span>
                    </Link>
                </Button>
            }
            actions={
                <Button variant="ghost" className="px-2 sm:px-4" asChild>
                    {user ? (
                        <Link to={GUEST_SAVE_PATH}>
                            <Save /> Save to my account
                        </Link>
                    ) : (
                        <Link to="/login" state={signInToSave}>
                            <Save /> Sign in to save
                        </Link>
                    )}
                </Button>
            }
            notice={!user && resume.content.personal.photo_url ? 'Your photo is added to the downloaded PDF once you sign in.' : undefined}
            fixLink={
                <Button variant="outline" asChild>
                    <Link to="/try">Fix in editor</Link>
                </Button>
            }
        />
    );
}
