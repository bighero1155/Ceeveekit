import ResumeDocument from '@/components/resume/resume-document';
import ScaledPreview from '@/components/resume/scaled-preview';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { type ResumeForm } from '@/hooks/use-resume-form';
import { api, resumeLimitMessage } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { resumeTypes, type ResumeType } from '@/lib/resume-types';
import { type Resume } from '@/types/resume';
import { FilePlus2, LoaderCircle } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';

/**
 * "New resume": pick a type and get its layout with example text to type
 * over, or start blank. Each card shows a live thumbnail of what you'll get.
 * Creates the resume and opens it, unless `onPick` takes over (guests).
 */
export default function NewResumeDialog({
    open,
    onOpenChange,
    onPick,
}: {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    onPick?: (parts: Partial<ResumeForm>) => void;
}) {
    const { user } = useAuth();
    const navigate = useNavigate();
    const [creating, setCreating] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);

    const me = useMemo(() => ({ name: user?.name ?? '', email: user?.email ?? '' }), [user]);
    // Example content for the thumbnails, built once.
    const previews = useMemo(() => Object.fromEntries(resumeTypes.map((t) => [t.template, t.starter(me)])), [me]);

    const create = async (key: string, body: Partial<ResumeForm>) => {
        if (onPick) return onPick(body);
        setCreating(key);
        setError(null);
        try {
            const resume = await api.post<Resume>('/resumes', body);
            navigate(`/resumes/${resume.id}/edit`);
        } catch (err) {
            setError(resumeLimitMessage(err) ?? 'Could not create the resume. Please try again.');
            setCreating(null);
        }
    };

    const pick = (type: ResumeType) =>
        create(type.template, { title: `${type.label} resume`, template: type.template, accent_color: type.accent, content: type.starter(me) });

    return (
        <Dialog open={open} onOpenChange={(o) => !creating && onOpenChange(o)}>
            <DialogContent className="max-w-5xl">
                <DialogHeader>
                    <DialogTitle>Choose a resume type</DialogTitle>
                    <DialogDescription>
                        Each one comes filled with example text. Type over anything in [square brackets]. You can switch the design any time.
                    </DialogDescription>
                </DialogHeader>

                {error && <p className="border-destructive/50 text-destructive rounded-md border p-3 text-sm">{error}</p>}

                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    {resumeTypes.map((type) => (
                        <button
                            key={type.template}
                            type="button"
                            disabled={creating !== null}
                            onClick={() => pick(type)}
                            className="group bg-card hover:border-primary focus-visible:ring-ring flex flex-col overflow-hidden rounded-xl border text-left transition hover:shadow-md focus-visible:ring-2 focus-visible:outline-none disabled:opacity-60"
                        >
                            {/* Top part of the first page, as a thumbnail. */}
                            <div className="pointer-events-none relative aspect-[210/180] overflow-hidden border-b bg-neutral-100" aria-hidden="true">
                                <ScaledPreview>
                                    <ResumeDocument content={previews[type.template]} template={type.template} accent={type.accent} />
                                </ScaledPreview>
                                {creating === type.template && (
                                    <div className="absolute inset-0 flex items-center justify-center bg-white/60">
                                        <LoaderCircle className="size-6 animate-spin text-neutral-700" />
                                    </div>
                                )}
                            </div>
                            <div className="space-y-1 p-3">
                                <p className="font-semibold">{type.label}</p>
                                <p className="text-muted-foreground text-xs">{type.description}</p>
                                <p className="text-primary text-xs font-medium">Best for: {type.bestFor}</p>
                            </div>
                        </button>
                    ))}

                    <button
                        type="button"
                        disabled={creating !== null}
                        onClick={() => create('blank', {})}
                        className="hover:border-primary focus-visible:ring-ring flex min-h-40 flex-col items-center justify-center gap-2 rounded-xl border border-dashed p-6 text-center transition focus-visible:ring-2 focus-visible:outline-none disabled:opacity-60"
                    >
                        {creating === 'blank' ? (
                            <LoaderCircle className="size-8 animate-spin" />
                        ) : (
                            <FilePlus2 className="text-muted-foreground size-8" />
                        )}
                        <p className="font-semibold">Blank resume</p>
                        <p className="text-muted-foreground text-xs">Start from empty fields with the Classic design.</p>
                    </button>
                </div>
            </DialogContent>
        </Dialog>
    );
}
