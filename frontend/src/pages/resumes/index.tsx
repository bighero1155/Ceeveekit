import { useConfirm } from '@/components/confirm-dialog';
import NewResumeDialog from '@/components/resume/new-resume-dialog';
import ResumeDocument, { templateLabels } from '@/components/resume/resume-document';
import ScaledPreview from '@/components/resume/scaled-preview';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { normalize } from '@/hooks/use-resume';
import AppLayout from '@/layouts/app-layout';
import { api, ApiError, resumeLimitMessage } from '@/lib/api';
import { clearGuestResume, readGuestResume } from '@/lib/guest-resume';
import { IMPORT_ACCEPT, importErrorMessage, importResume } from '@/lib/import/import-resume';
import { type Resume, type ResumeSummary } from '@/types/resume';
import { Copy, Eye, FileText, FileUp, LoaderCircle, MoreVertical, Pencil, Plus, Trash2 } from 'lucide-react';
import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';

function formatDate(iso: string) {
    return new Date(iso).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
}

export default function ResumesIndex() {
    const navigate = useNavigate();
    const { confirm } = useConfirm();
    const [resumes, setResumes] = useState<ResumeSummary[] | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [picking, setPicking] = useState(false);
    // Problems with Duplicate, Delete or Import, shown above the list.
    const [actionError, setActionError] = useState<string | null>(null);
    const [busyId, setBusyId] = useState<number | null>(null);
    const [importing, setImporting] = useState(false);
    // Made in this tab before signing in, and not saved to an account yet.
    const [guestResume, setGuestResume] = useState(readGuestResume);
    const fileInput = useRef<HTMLInputElement>(null);

    useEffect(() => {
        document.title = 'My resumes - Ceeveekit';
        api.get<ResumeSummary[]>('/resumes')
            .then((list) => setResumes(list.map(normalize)))
            .catch(() => setError('Could not load your resumes. Is the backend running?'));
    }, []);

    const failed = (what: string, err: unknown) =>
        setActionError(
            err instanceof ApiError && err.status === 404
                ? 'That resume no longer exists. Refresh the page.'
                : (resumeLimitMessage(err) ?? `Could not ${what}. Check your connection and try again.`),
        );

    const duplicate = async (resume: ResumeSummary) => {
        setActionError(null);
        setBusyId(resume.id);
        try {
            const copy = await api.post<Resume>(`/resumes/${resume.id}/duplicate`);
            navigate(`/resumes/${copy.id}/edit`);
        } catch (err) {
            failed(`duplicate "${resume.title}"`, err);
        } finally {
            setBusyId(null);
        }
    };

    const destroy = async (resume: ResumeSummary) => {
        const ok = await confirm({
            title: 'Delete this resume?',
            description: (
                <>
                    <span className="text-foreground font-medium">{resume.title}</span> will be permanently deleted. This cannot be undone.
                </>
            ),
            confirmLabel: 'Delete resume',
            tone: 'destructive',
            icon: Trash2,
        });
        if (!ok) return;
        setActionError(null);
        setBusyId(resume.id);
        try {
            await api.delete(`/resumes/${resume.id}`);
            setResumes((list) => list?.filter((r) => r.id !== resume.id) ?? null);
        } catch (err) {
            failed(`delete "${resume.title}"`, err);
        } finally {
            setBusyId(null);
        }
    };

    /** Reads a PDF or Word resume and makes a new resume from its text. */
    const importFile = async (e: ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        e.target.value = '';
        if (!file) return;
        setActionError(null);
        setImporting(true);
        try {
            const resume = await api.post<Resume>('/resumes', await importResume(file));
            navigate(`/resumes/${resume.id}/edit`, { state: { imported: file.name } });
        } catch (err) {
            console.error(err);
            setActionError(importErrorMessage(err));
        } finally {
            setImporting(false);
        }
    };

    return (
        <AppLayout>
            <NewResumeDialog open={picking} onOpenChange={setPicking} />
            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-semibold tracking-tight">My resumes</h1>
                        <p className="text-muted-foreground text-sm">Create, edit and download your resumes as PDF or Word.</p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                        <input ref={fileInput} type="file" accept={IMPORT_ACCEPT} className="hidden" onChange={importFile} />
                        <Button
                            variant="outline"
                            onClick={() => fileInput.current?.click()}
                            disabled={importing}
                            title="Start from a resume you already have (PDF or Word)"
                        >
                            {importing ? <LoaderCircle className="animate-spin" /> : <FileUp />} {importing ? 'Reading file…' : 'Import'}
                        </Button>
                        <Button onClick={() => setPicking(true)}>
                            <Plus /> New resume
                        </Button>
                    </div>
                </div>

                {guestResume && (
                    <div className="bg-card border-primary/40 flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3 text-sm">
                        <p>
                            <span className="font-medium">&quot;{guestResume.title}&quot; was made without signing in.</span>{' '}
                            <span className="text-muted-foreground">Open it to save it to your account.</span>
                        </p>
                        <div className="flex shrink-0 gap-2">
                            <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => {
                                    clearGuestResume();
                                    setGuestResume(null);
                                }}
                            >
                                Discard
                            </Button>
                            <Button size="sm" asChild>
                                <Link to="/try">Open</Link>
                            </Button>
                        </div>
                    </div>
                )}

                {error && <p className="border-destructive/50 text-destructive rounded-md border p-3 text-sm">{error}</p>}
                {actionError && (
                    <div
                        role="alert"
                        className="border-destructive/50 text-destructive flex items-start justify-between gap-3 rounded-md border p-3 text-sm"
                    >
                        <p>{actionError}</p>
                        <button type="button" onClick={() => setActionError(null)} className="shrink-0 underline underline-offset-4">
                            Dismiss
                        </button>
                    </div>
                )}

                {resumes === null && !error && <LoaderCircle className="text-muted-foreground mx-auto mt-12 size-6 animate-spin" />}

                {resumes?.length === 0 && (
                    <div className="flex flex-1 flex-col items-center justify-center gap-4 rounded-xl border border-dashed p-6 text-center sm:p-12">
                        <FileText className="text-muted-foreground size-10" />
                        <div>
                            <p className="font-medium">No resumes yet</p>
                            <p className="text-muted-foreground text-sm">
                                Pick a type like ATS-friendly or Fresh graduate, then type over the example text.
                            </p>
                        </div>
                        <Button onClick={() => setPicking(true)}>
                            <Plus /> Create your first resume
                        </Button>
                    </div>
                )}

                {resumes && resumes.length > 0 && (
                    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                        {resumes.map((resume) => (
                            <div
                                key={resume.id}
                                className={`bg-card flex flex-col overflow-hidden rounded-xl border transition hover:shadow-md ${busyId === resume.id ? 'opacity-60' : ''}`}
                            >
                                <Link to={`/resumes/${resume.id}/edit`} className="block" aria-label={`Edit ${resume.title}`}>
                                    {/* The top of the first page, as a thumbnail. */}
                                    <div className="bg-muted aspect-[210/150] overflow-hidden px-4 pt-4" aria-hidden>
                                        <div className="pointer-events-none shadow-sm select-none">
                                            <ScaledPreview>
                                                <ResumeDocument
                                                    content={resume.content}
                                                    template={resume.template}
                                                    accent={resume.accent_color}
                                                    paper={resume.paper_size}
                                                />
                                            </ScaledPreview>
                                        </div>
                                    </div>
                                </Link>
                                <div className="flex items-start justify-between gap-2 p-4">
                                    <Link to={`/resumes/${resume.id}/edit`} className="min-w-0">
                                        <p className="truncate font-medium">{resume.title}</p>
                                        <p className="text-muted-foreground text-xs">
                                            {templateLabels[resume.template]} · Updated {formatDate(resume.updated_at)}
                                        </p>
                                    </Link>
                                    <DropdownMenu>
                                        <DropdownMenuTrigger asChild>
                                            <Button variant="ghost" size="icon" className="size-8 shrink-0" aria-label="Resume actions">
                                                <MoreVertical />
                                            </Button>
                                        </DropdownMenuTrigger>
                                        <DropdownMenuContent align="end">
                                            <DropdownMenuItem asChild>
                                                <Link to={`/resumes/${resume.id}/edit`}>
                                                    <Pencil /> Edit
                                                </Link>
                                            </DropdownMenuItem>
                                            <DropdownMenuItem asChild>
                                                <Link to={`/resumes/${resume.id}`}>
                                                    <Eye /> Preview & download
                                                </Link>
                                            </DropdownMenuItem>
                                            <DropdownMenuItem onSelect={() => duplicate(resume)} disabled={busyId === resume.id}>
                                                <Copy /> Duplicate
                                            </DropdownMenuItem>
                                            <DropdownMenuItem
                                                onSelect={() => destroy(resume)}
                                                disabled={busyId === resume.id}
                                                className="text-destructive"
                                            >
                                                <Trash2 /> Delete
                                            </DropdownMenuItem>
                                        </DropdownMenuContent>
                                    </DropdownMenu>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </AppLayout>
    );
}
