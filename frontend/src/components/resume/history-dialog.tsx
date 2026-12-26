import ResumeDocument, { templateLabels } from '@/components/resume/resume-document';
import ScaledPreview from '@/components/resume/scaled-preview';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { api } from '@/lib/api';
import { normalizeContent } from '@/lib/content';
import { type ResumeDocumentData, type ResumeTemplate } from '@/types/resume';
import { History, LoaderCircle } from 'lucide-react';
import { useEffect, useState } from 'react';

type VersionSummary = { id: number; title: string; template: ResumeTemplate; saved_at: string | null; created_at: string };
type Version = VersionSummary & ResumeDocumentData;

const when = (v: VersionSummary) =>
    new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(v.saved_at ?? v.created_at));

/**
 * Earlier versions of the resume. A copy is kept when an editing session
 * starts; restoring one goes through the editor, so it can be undone.
 */
export default function HistoryDialog({
    resumeId,
    onRestore,
    beforeRestore,
}: {
    resumeId: number;
    onRestore: (version: ResumeDocumentData) => void;
    /** Saves pending changes and keeps a copy of the current state. False to stop. */
    beforeRestore: () => Promise<boolean>;
}) {
    const [open, setOpen] = useState(false);
    const [list, setList] = useState<VersionSummary[] | null>(null);
    const [selected, setSelected] = useState<Version | null>(null);
    const [loadingId, setLoadingId] = useState<number | null>(null);
    const [restoring, setRestoring] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const select = async (id: number) => {
        setLoadingId(id);
        setError(null);
        try {
            const v = await api.get<Version>(`/resumes/${resumeId}/versions/${id}`);
            setSelected({ ...v, paper_size: v.paper_size ?? 'a4', content: normalizeContent(v.content) });
        } catch {
            setError('Could not load that version.');
        } finally {
            setLoadingId(null);
        }
    };

    useEffect(() => {
        if (!open) return;
        setList(null);
        setSelected(null);
        setError(null);
        api.get<VersionSummary[]>(`/resumes/${resumeId}/versions`)
            .then((versions) => {
                setList(versions);
                if (versions[0]) void select(versions[0].id);
            })
            .catch(() => setError('Could not load the history.'));
        // eslint-disable-next-line react-hooks/exhaustive-deps -- reload each time the dialog opens
    }, [open, resumeId]);

    const restore = async () => {
        if (!selected) return;
        setRestoring(true);
        setError(null);
        try {
            if (!(await beforeRestore())) {
                setError('Save your current changes first (fix any errors), then try again.');
                return;
            }
            onRestore({
                title: selected.title,
                template: selected.template,
                accent_color: selected.accent_color,
                paper_size: selected.paper_size,
                content: selected.content,
            });
            setOpen(false);
        } catch {
            setError('Could not restore. Please try again.');
        } finally {
            setRestoring(false);
        }
    };

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button type="button" variant="outline">
                    <History /> History
                </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-4xl">
                <DialogHeader>
                    <DialogTitle>Version history</DialogTitle>
                    <DialogDescription>
                        A copy is kept each time you start editing (the last 30). Restoring replaces what you have now; you can undo it.
                    </DialogDescription>
                </DialogHeader>

                {list === null && !error && <LoaderCircle className="text-muted-foreground mx-auto my-8 size-6 animate-spin" />}
                {list?.length === 0 && (
                    <p className="text-muted-foreground py-8 text-center text-sm">No earlier versions yet. Come back after your next edit.</p>
                )}

                {list && list.length > 0 && (
                    <div className="grid min-h-0 grid-cols-1 gap-4 sm:grid-cols-[14rem_1fr]">
                        <ul className="max-h-[25dvh] space-y-1 overflow-auto pr-1 sm:max-h-[60dvh]">
                            {list.map((v) => (
                                <li key={v.id}>
                                    <button
                                        type="button"
                                        onClick={() => void select(v.id)}
                                        className={`w-full rounded-md px-3 py-2 text-left text-sm ${selected?.id === v.id ? 'bg-accent' : 'hover:bg-accent/50'}`}
                                    >
                                        <span className="block font-medium">{when(v)}</span>
                                        <span className="text-muted-foreground block truncate text-xs">
                                            {v.title} · {templateLabels[v.template] ?? v.template}
                                        </span>
                                    </button>
                                </li>
                            ))}
                        </ul>
                        <div className="flex min-h-0 flex-col gap-3">
                            <div className="bg-muted relative max-h-[52dvh] overflow-auto rounded-lg p-3">
                                {loadingId !== null && <LoaderCircle className="text-muted-foreground absolute top-3 right-3 size-5 animate-spin" />}
                                {selected && (
                                    <ScaledPreview>
                                        <ResumeDocument
                                            content={selected.content}
                                            template={selected.template}
                                            accent={selected.accent_color}
                                            paper={selected.paper_size}
                                        />
                                    </ScaledPreview>
                                )}
                            </div>
                            <Button
                                type="button"
                                onClick={restore}
                                disabled={!selected || restoring || loadingId !== null}
                                className="w-full sm:w-auto sm:self-end"
                            >
                                {restoring && <LoaderCircle className="animate-spin" />} Restore this version
                            </Button>
                        </div>
                    </div>
                )}

                {error && (
                    <p className="text-destructive text-sm" role="alert">
                        {error}
                    </p>
                )}
            </DialogContent>
        </Dialog>
    );
}
