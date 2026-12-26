import ResumeViewer from '@/components/resume/resume-viewer';
import SignInPrompt, { signInToSave } from '@/components/sign-in-prompt';
import { Button } from '@/components/ui/button';
import { useLeaveWarning } from '@/hooks/use-leave-warning';
import { useAuth } from '@/lib/auth';
import { guestLimits } from '@/lib/guest-limits';
import { GUEST_SAVE_PATH, readGuestResume } from '@/lib/guest-resume';
import { ArrowLeft, Save } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';

/** A guest's preview: a few free downloads or prints, then sign in for more. */
export default function TryPreview() {
    const { user } = useAuth();
    const [resume] = useState(readGuestResume);
    const [left, setLeft] = useState(guestLimits.downloadsLeft);
    const [prompt, setPrompt] = useState(false);

    useLeaveWarning(resume !== null);

    useEffect(() => {
        document.title = 'Preview - Ceeveekit';
    }, []);

    if (!resume) return <Navigate to="/try" replace />;

    /** Asked before each download or print. */
    const allowUse = () => {
        // Read again: another tab may have used some.
        const now = guestLimits.downloadsLeft();
        setLeft(now);
        if (user || now > 0) return true;
        setPrompt(true);
        return false;
    };

    const countUse = () => {
        if (user) return;
        guestLimits.countDownload();
        setLeft(guestLimits.downloadsLeft());
    };

    return (
        <>
            <ResumeViewer
                resume={resume}
                check
                allowUse={allowUse}
                onUsed={countUse}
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
                    <>
                        {!user && (
                            <span className="text-muted-foreground text-sm" aria-live="polite">
                                {left === 0 ? 'No' : left} free <span className="hidden sm:inline">{left === 1 ? 'download' : 'downloads'} </span>left
                            </span>
                        )}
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
                    </>
                }
                notice={!user && resume.content.personal.photo_url ? 'Your photo is added to the downloaded PDF once you sign in.' : undefined}
                fixLink={
                    <Button variant="outline" asChild>
                        <Link to="/try">Fix in editor</Link>
                    </Button>
                }
            />
            <SignInPrompt reason={prompt ? 'downloads' : null} onClose={() => setPrompt(false)} />
        </>
    );
}
