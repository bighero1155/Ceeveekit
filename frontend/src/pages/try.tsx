import { useConfirm } from '@/components/confirm-dialog';
import ImportedNotice from '@/components/resume/editor/imported-notice';
import ResumeEditorForm from '@/components/resume/editor/resume-editor-form';
import NewResumeDialog from '@/components/resume/new-resume-dialog';
import { FullPageSpinner } from '@/components/route-guards';
import { Button } from '@/components/ui/button';
import { useResumeForm, type ResumeForm } from '@/hooks/use-resume-form';
import AppLayout from '@/layouts/app-layout';
import { api, formErrors, type ValidationErrors } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { clearGuestResume, GUEST_SAVE_PATH, newGuestResume, readGuestResume, writeGuestResume } from '@/lib/guest-resume';
import { IMPORT_ACCEPT, importErrorMessage, importResume } from '@/lib/import/import-resume';
import { type Resume } from '@/types/resume';
import { FileUp, LoaderCircle, Plus, RotateCcw, Save } from 'lucide-react';
import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';

type Started = { resume: ResumeForm; imported?: string };

/**
 * Making a resume without an account. It stays in this browser until the
 * person signs in; then it is saved to their account and opens in the normal
 * editor, where they can download it.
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
            {started ? <GuestEditor started={started} onStartOver={() => setStarted(null)} /> : <GuestStart onStart={setStarted} />}
        </AppLayout>
    );
}

function GuestStart({ onStart }: { onStart: (started: Started) => void }) {
    const [picking, setPicking] = useState(false);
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
                    No account needed to start. Sign in with Google when you want to save or download it.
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
    const navigate = useNavigate();
    const { confirm } = useConfirm();
    const [params, setParams] = useSearchParams();
    const form = useResumeForm(started.resume);
    const { data } = form;
    const [errors, setErrors] = useState<ValidationErrors>({});
    const [saving, setSaving] = useState(false);
    // Whether the browser accepted the latest copy.
    const [kept, setKept] = useState(true);

    useEffect(() => setKept(writeGuestResume(data)), [data]);

    const save = async () => {
        if (!user) {
            // Signing in leaves the site, so the resume must be stored first.
            if (!kept) return;
            navigate('/login', {
                state: { from: GUEST_SAVE_PATH, notice: 'Sign in to save and download your resume. Your work is kept on this device meanwhile.' },
            });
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

    // Back from Google: finish the save they signed in for.
    const autoSaved = useRef(false);
    const shouldSave = user !== null && params.get('save') === '1';
    useEffect(() => {
        if (!shouldSave || autoSaved.current) return;
        autoSaved.current = true;
        void save();
    });

    const startOver = async () => {
        const ok = await confirm({
            title: 'Start over?',
            description: 'This resume will be removed from this device. This cannot be undone.',
            confirmLabel: 'Start over',
            tone: 'destructive',
            icon: RotateCcw,
        });
        if (!ok) return;
        clearGuestResume();
        onStartOver();
    };

    const hasErrors = Object.keys(errors).length > 0;
    const status = saving ? 'Saving…' : kept ? 'Kept on this device only' : 'Not saved';

    return (
        <ResumeEditorForm
            form={form}
            errors={errors}
            status={status}
            onSubmit={() => void save()}
            back={{ to: user ? '/resumes' : '/', label: user ? 'My resumes' : 'Home' }}
            actions={
                <>
                    <Button type="button" variant="ghost" onClick={startOver} disabled={saving}>
                        <RotateCcw /> Start over
                    </Button>
                    <Button type="submit" disabled={saving || (!user && !kept)}>
                        {saving ? <LoaderCircle className="animate-spin" /> : <Save />} {user ? 'Save to my account' : 'Sign in to save & download'}
                    </Button>
                </>
            }
        >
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
                    <p className="font-medium">Your resume could not be saved yet. It is still on this device.</p>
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
