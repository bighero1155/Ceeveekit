import { useConfirm } from '@/components/confirm-dialog';
import ImportedNotice from '@/components/resume/editor/imported-notice';
import ResumeEditorForm from '@/components/resume/editor/resume-editor-form';
import NewResumeDialog from '@/components/resume/new-resume-dialog';
import { FullPageSpinner } from '@/components/route-guards';
import { Button } from '@/components/ui/button';
import { useLeaveWarning } from '@/hooks/use-leave-warning';
import { useResumeForm, type ResumeForm } from '@/hooks/use-resume-form';
import AppLayout from '@/layouts/app-layout';
import { api, formErrors, type ValidationErrors } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { clearGuestResume, newGuestResume, readGuestResume, signInToSave, writeGuestResume } from '@/lib/guest-resume';
import { IMPORT_ACCEPT, importErrorMessage, importResume } from '@/lib/import/import-resume';
import { type Resume } from '@/types/resume';
import { Eye, FileUp, LoaderCircle, Plus, Save } from 'lucide-react';
import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';

type Started = { resume: ResumeForm; imported?: string };

/**
 * Making a resume without an account: creating, previewing, downloading and
 * printing are free and unlimited, one resume at a time. It is gone when the
 * tab is closed, unless the person signs in; then it is saved to their account
 * and opens in the normal editor.
 */
export default function TryPage() {
    const { user, loading } = useAuth();
    const [started, setStarted] = useState<Started | null>(() => {
        const resume = readGuestResume();
        return resume && { resume };
    });

    useEffect(() => {
        document.title = 'Create a resume - Ceeveekit';
    }, []);

    if (loading) return <FullPageSpinner />;
    if (!started && user) return <Navigate to="/resumes" replace />;

    return (
        <AppLayout>
            {started ? (
                <GuestEditor
                    started={started}
                    onStartOver={() => {
                        clearGuestResume();
                        setStarted(null);
                    }}
                />
            ) : (
                <GuestStart onStart={setStarted} />
            )}
        </AppLayout>
    );
}

function GuestStart({ onStart }: { onStart: (started: Started) => void }) {
    const [picking, setPicking] = useState(true);
    const [importing, setImporting] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const fileInput = useRef<HTMLInputElement>(null);

    const importFile = async (e: ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        e.target.value = '';
        if (!file) return;
        setError(null);
        setImporting(true);
        try {
            onStart({ resume: newGuestResume(await importResume(file)), imported: file.name });
        } catch (err) {
            console.error(err);
            setError(importErrorMessage(err));
            setImporting(false);
        }
    };

    return (
        <div className="flex flex-1 flex-col items-center justify-center gap-6 p-6 text-center">
            <NewResumeDialog open={picking} onOpenChange={setPicking} onPick={(parts) => onStart({ resume: newGuestResume(parts) })} />
            <div className="space-y-2">
                <h1 className="text-2xl font-semibold tracking-tight">Create your resume</h1>
                <p className="text-muted-foreground max-w-md text-sm">
                    Create, preview, download and print for free, no account needed. Sign in with Google only if you want to save it.
                </p>
            </div>
            <div className="flex flex-wrap justify-center gap-2">
                <Button size="lg" onClick={() => setPicking(true)} disabled={importing}>
                    <Plus /> Choose a design
                </Button>
                <input ref={fileInput} type="file" accept={IMPORT_ACCEPT} className="hidden" onChange={importFile} />
                <Button size="lg" variant="outline" onClick={() => fileInput.current?.click()} disabled={importing}>
                    {importing ? <LoaderCircle className="animate-spin" /> : <FileUp />} {importing ? 'Reading file…' : 'Import PDF or Word'}
                </Button>
            </div>
            {error && (
                <p role="alert" className="text-destructive text-sm">
                    {error}
                </p>
            )}
        </div>
    );
}

function GuestEditor({ started, onStartOver }: { started: Started; onStartOver: () => void }) {
    const { user } = useAuth();
    const { confirm } = useConfirm();
    const navigate = useNavigate();
    const [params, setParams] = useSearchParams();
    const form = useResumeForm(started.resume);
    const { data } = form;
    const [errors, setErrors] = useState<ValidationErrors>({});
    const [saving, setSaving] = useState(false);
    // Whether the browser accepted the latest copy.
    const [kept, setKept] = useState(true);

    useEffect(() => setKept(writeGuestResume(data)), [data]);
    useLeaveWarning(!saving);

    const save = async () => {
        if (!user) {
            // Signing in leaves the site, so the resume must be stored first.
            if (!kept) return;
            navigate('/login', { state: signInToSave });
            return;
        }
        setSaving(true);
        setErrors({});
        try {
            const resume = await api.post<Resume>('/resumes', data);
            clearGuestResume();
            navigate(`/resumes/${resume.id}/edit`, { replace: true });
        } catch (err) {
            // Still in this browser: fix what's wrong, or just try again.
            setErrors(formErrors(err));
            setSaving(false);
            setParams({}, { replace: true });
        }
    };

    /** Only one resume is kept without an account, so a new one replaces it. */
    const startOver = async () => {
        const ok = await confirm({
            title: 'Start a new resume?',
            description: 'This replaces the resume you are working on. Download it first, or sign in to save it, if you want to keep it.',
            confirmLabel: 'Start new resume',
            tone: 'destructive',
        });
        if (ok) onStartOver();
    };

    // Back from Google: finish the save they signed in for.
    const autoSaved = useRef(false);
    const shouldSave = user !== null && params.get('save') === '1';
    useEffect(() => {
        if (!shouldSave || autoSaved.current) return;
        autoSaved.current = true;
        void save();
    });

    const hasErrors = Object.keys(errors).length > 0;
    const status = saving ? 'Saving…' : kept ? 'Not saved to an account' : 'Not kept';

    return (
        <ResumeEditorForm
            form={form}
            errors={errors}
            status={status}
            allowPhoto={user !== null}
            onSubmit={() => void save()}
            back={{ to: user ? '/resumes' : '/', label: user ? 'My resumes' : 'Home' }}
            actions={
                <>
                    {!user && (
                        <Button type="button" variant="ghost" onClick={() => void startOver()}>
                            <Plus /> New resume
                        </Button>
                    )}
                    <Button type="button" variant="outline" disabled={saving || !kept} onClick={() => navigate('/try/preview')}>
                        <Eye /> Preview & download
                    </Button>
                    <Button type="submit" disabled={saving || (!user && !kept)}>
                        {saving ? <LoaderCircle className="animate-spin" /> : <Save />} {user ? 'Save to my account' : 'Sign in to save'}
                    </Button>
                </>
            }
        >
            {!user && kept && (
                <p className="text-muted-foreground bg-card rounded-xl border p-3 text-sm">
                    Downloading and printing are free. This resume is lost when you close this tab, so sign in if you want to save it.
                </p>
            )}
            {!kept && (
                <p role="alert" className="border-destructive/50 text-destructive rounded-xl border p-3 text-sm">
                    This browser isn&apos;t letting Ceeveekit keep your resume, so it would be lost when you sign in. Allow site data (or leave
                    private mode), or{' '}
                    <Link to="/login" className="underline underline-offset-4">
                        sign in first
                    </Link>{' '}
                    and then create it.
                </p>
            )}
            {hasErrors && (
                <div role="alert" className="border-destructive/50 text-destructive rounded-xl border p-3 text-sm">
                    <p className="font-medium">Your resume could not be saved yet. It is still open in this tab.</p>
                    <ul className="mt-1 list-disc pl-5">
                        {[...new Set(Object.values(errors))].map((message) => (
                            <li key={message}>{message}</li>
                        ))}
                    </ul>
                </div>
            )}
            {started.imported && <ImportedNotice fileName={started.imported} />}
        </ResumeEditorForm>
    );
}
