import ImportedNotice from '@/components/resume/editor/imported-notice';
import ResumeEditorForm from '@/components/resume/editor/resume-editor-form';
import HistoryDialog from '@/components/resume/history-dialog';
import { Button } from '@/components/ui/button';
import { useResume } from '@/hooks/use-resume';
import { useResumeEditor } from '@/hooks/use-resume-editor';
import AppLayout from '@/layouts/app-layout';
import { api } from '@/lib/api';
import NotFound from '@/pages/not-found';
import { type Resume } from '@/types/resume';
import { Eye, LoaderCircle, RotateCcw } from 'lucide-react';
import { useEffect } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';

const formatWhen = (ms: number) => new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(ms));

/** Loads the resume, then shows the editor. */
export default function EditResumePage() {
    const { id } = useParams();
    const state = useResume(id);

    return (
        <AppLayout>
            {state.status === 'loading' && <LoaderCircle className="text-muted-foreground mx-auto mt-24 size-6 animate-spin" />}
            {state.status === 'error' && <NotFound message={state.message} />}
            {state.status === 'ready' && <ResumeEditor key={state.resume.id} resume={state.resume} />}
        </AppLayout>
    );
}

function ResumeEditor({ resume }: { resume: Resume }) {
    const navigate = useNavigate();
    const { draft, restoreDraft, discardDraft, form, errors, saving, isDirty, status, save } = useResumeEditor(resume);
    const { data, replaceData } = form;
    // Set when the resume was just made from an uploaded file.
    const importedFrom = (useLocation().state as { imported?: string } | null)?.imported;

    useEffect(() => {
        document.title = `Edit ${data.title} - Ceeveekit`;
    }, [data.title]);

    /** Before restoring an old version: save, and keep a copy of how it is now. */
    const beforeRestore = async () => {
        if (isDirty && !(await save())) return false;
        await api.post(`/resumes/${resume.id}/versions`);
        return true;
    };

    const openPreview = async () => {
        if (isDirty && !(await save())) return;
        navigate(`/resumes/${resume.id}`);
    };

    return (
        <ResumeEditorForm
            form={form}
            errors={errors}
            status={status}
            onSubmit={() => void save()}
            back={{ to: '/resumes', label: 'My resumes' }}
            actions={
                <>
                    <HistoryDialog resumeId={resume.id} beforeRestore={beforeRestore} onRestore={replaceData} />
                    <Button type="submit" variant="outline" disabled={saving || !isDirty}>
                        Save
                    </Button>
                    <Button type="button" disabled={saving} onClick={openPreview}>
                        <Eye /> Preview & download
                    </Button>
                </>
            }
        >
            {draft && (
                <div
                    role="status"
                    className="bg-card border-primary/40 flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3 text-sm dark:border-blue-800"
                >
                    <div className="flex items-start gap-3">
                        <RotateCcw className="text-primary mt-0.5 size-4 shrink-0 dark:text-blue-400" />
                        <p>
                            <span className="font-medium">You have unsaved changes from {formatWhen(draft.savedAt)}.</span>{' '}
                            <span className="text-muted-foreground">
                                They were kept on this device because they couldn&apos;t be saved (for example, you were signed out).
                            </span>
                        </p>
                    </div>
                    <div className="flex shrink-0 gap-2">
                        <Button type="button" variant="ghost" size="sm" onClick={discardDraft}>
                            Discard
                        </Button>
                        <Button type="button" size="sm" onClick={restoreDraft}>
                            Restore changes
                        </Button>
                    </div>
                </div>
            )}

            {Object.keys(errors).length > 0 && (
                <div role="alert" className="border-destructive/50 text-destructive rounded-xl border p-3 text-sm">
                    <p className="font-medium">Your latest changes are not saved yet. Fix these first:</p>
                    <ul className="mt-1 list-disc pl-5">
                        {[...new Set(Object.values(errors))].map((message) => (
                            <li key={message}>{message}</li>
                        ))}
                    </ul>
                </div>
            )}

            {importedFrom && <ImportedNotice fileName={importedFrom} />}
        </ResumeEditorForm>
    );
}
