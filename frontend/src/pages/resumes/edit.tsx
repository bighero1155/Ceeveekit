import { SectionEditor, sectionHasContent, sectionHints } from '@/components/resume/editor/section-editors';
import SectionsPanel from '@/components/resume/editor/sections-panel';
import { Field } from '@/components/resume/fields';
import HistoryDialog from '@/components/resume/history-dialog';
import PhotoField from '@/components/resume/photo-field';
import ResumeDocument, { templateLabels, templateTitles } from '@/components/resume/resume-document';
import ScaledPreview from '@/components/resume/scaled-preview';
import SectionCard from '@/components/resume/section-card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useResume } from '@/hooks/use-resume';
import { useResumeEditor } from '@/hooks/use-resume-editor';
import AppLayout from '@/layouts/app-layout';
import { api } from '@/lib/api';
import { PAPER_SIZES, PAPERS } from '@/lib/paper';
import { sectionTitle } from '@/lib/sections';
import NotFound from '@/pages/not-found';
import { type PaperSize, type PersonalInfo, type Resume, type ResumeContent, type ResumeTemplate } from '@/types/resume';
import { ArrowLeft, Eye, LoaderCircle, Redo2, RotateCcw, Undo2 } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';

const ACCENTS = ['#2563eb', '#0f766e', '#7c3aed', '#be123c', '#c2410c', '#334155'];
const templates = Object.keys(templateLabels) as ResumeTemplate[];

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
    const { draft, restoreDraft, discardDraft, data, setData, replaceData, errors, saving, isDirty, status, save, undo, redo, canUndo, canRedo } =
        useResumeEditor(resume);
    const content = data.content;
    const [mobileView, setMobileView] = useState<'edit' | 'preview'>('edit');
    // Set when the resume was just made from an uploaded file.
    const importedFrom = (useLocation().state as { imported?: string } | null)?.imported;
    const [showImported, setShowImported] = useState(Boolean(importedFrom));

    useEffect(() => {
        document.title = `Edit ${data.title} - Ceeveekit`;
    }, [data.title]);

    // Ctrl+Z / Ctrl+Shift+Z (or Ctrl+Y) undo and redo across the whole
    // resume, also while typing in a field.
    useEffect(() => {
        const onKey = (e: KeyboardEvent) => {
            if (!(e.ctrlKey || e.metaKey) || e.altKey) return;
            const key = e.key.toLowerCase();
            if (key === 'z' && !e.shiftKey) {
                e.preventDefault();
                undo();
            } else if ((key === 'z' && e.shiftKey) || key === 'y') {
                e.preventDefault();
                redo();
            }
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [undo, redo]);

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

    const submit = (e: FormEvent) => {
        e.preventDefault();
        void save();
    };

    const setContent = (patch: Partial<ResumeContent>) => setData('content', { ...content, ...patch });

    const setPersonal = (key: keyof PersonalInfo, value: string) => setContent({ personal: { ...content.personal, [key]: value } });

    const err = (path: string): string | undefined => errors[path];
    const titles = templateTitles[data.template];
    const hidden = new Set(content.layout.hidden);

    return (
        <form onSubmit={submit} className="flex flex-1 flex-col gap-4 p-4">
            <Link to="/resumes" className="text-muted-foreground hover:text-foreground flex w-fit items-center gap-1 text-sm">
                <ArrowLeft className="size-4" /> My resumes
            </Link>
            {/* Toolbar */}
            <div className="bg-card flex flex-wrap items-end gap-3 rounded-xl border border-neutral-200 p-3 shadow-sm dark:border-neutral-800 dark:bg-neutral-900/70">
                <div className="grid min-w-56 flex-1 gap-1.5">
                    <Label htmlFor="title">Resume name</Label>
                    <Input id="title" value={data.title} onChange={(e) => setData('title', e.target.value)} />
                </div>

                <div className="grid gap-1.5">
                    <Label htmlFor="template">Template</Label>
                    <Select value={data.template} onValueChange={(t) => setData('template', t as ResumeTemplate)}>
                        <SelectTrigger id="template" className="w-48">
                            <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                            {templates.map((t) => (
                                <SelectItem key={t} value={t}>
                                    {templateLabels[t]}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                    {data.template === 'ats' && (
                        <p className="text-muted-foreground max-w-48 text-xs">
                            ATS-friendly leaves out the photo and colour so application software can read it.
                        </p>
                    )}
                </div>

                <div className="grid gap-1.5">
                    <Label htmlFor="paper">Paper</Label>
                    <Select value={data.paper_size} onValueChange={(v) => setData('paper_size', v as PaperSize)}>
                        <SelectTrigger id="paper" className="w-48">
                            <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                            {PAPER_SIZES.map((size) => (
                                <SelectItem key={size} value={size}>
                                    {PAPERS[size].label} <span className="text-muted-foreground">· {PAPERS[size].note}</span>
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>

                <div className="grid gap-1.5">
                    <Label>Accent color</Label>
                    <div className="flex h-10 items-center gap-1.5">
                        {ACCENTS.map((c) => (
                            <button
                                key={c}
                                type="button"
                                onClick={() => setData('accent_color', c)}
                                className={`ring-offset-background size-6 rounded-full ring-offset-2 ${data.accent_color === c ? 'ring-foreground ring-2' : ''}`}
                                style={{ backgroundColor: c }}
                                aria-label={`Accent ${c}`}
                            />
                        ))}
                        <input
                            type="color"
                            value={data.accent_color}
                            onChange={(e) => setData('accent_color', e.target.value)}
                            className="size-7 cursor-pointer rounded border-0 bg-transparent p-0"
                            aria-label="Custom accent color"
                        />
                    </div>
                </div>

                <div className="ml-auto flex flex-wrap items-center justify-end gap-2">
                    <span className="text-muted-foreground mr-1 text-sm" aria-live="polite">
                        {status}
                    </span>
                    <div className="flex">
                        <Button type="button" variant="ghost" size="icon" onClick={undo} disabled={!canUndo} aria-label="Undo" title="Undo (Ctrl+Z)">
                            <Undo2 />
                        </Button>
                        <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={redo}
                            disabled={!canRedo}
                            aria-label="Redo"
                            title="Redo (Ctrl+Shift+Z)"
                        >
                            <Redo2 />
                        </Button>
                    </div>
                    <HistoryDialog resumeId={resume.id} beforeRestore={beforeRestore} onRestore={replaceData} />
                    <Button type="submit" variant="outline" disabled={saving || !isDirty}>
                        Save
                    </Button>
                    <Button type="button" disabled={saving} onClick={openPreview}>
                        <Eye /> Preview & download
                    </Button>
                </div>
            </div>

            {draft && (
                <div
                    role="status"
                    className="bg-card flex flex-wrap items-center justify-between gap-3 rounded-xl border border-blue-300 p-3 text-sm dark:border-blue-800"
                >
                    <div className="flex items-start gap-3">
                        <RotateCcw className="mt-0.5 size-4 shrink-0 text-blue-600 dark:text-blue-400" />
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

            {showImported && (
                <div
                    role="status"
                    className="flex items-start justify-between gap-3 rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900 dark:border-amber-700 dark:bg-amber-950 dark:text-amber-100"
                >
                    <p>
                        Imported from <strong>{importedFrom}</strong>. Every resume is laid out differently, so go through each section and fix
                        anything that landed in the wrong place. Text that couldn&apos;t be placed is under &quot;Other&quot;.
                    </p>
                    <button type="button" onClick={() => setShowImported(false)} className="shrink-0 underline underline-offset-4">
                        Got it
                    </button>
                </div>
            )}

            {/* Phones: switch between the form and the preview */}
            <div className="bg-muted grid grid-cols-2 gap-1 rounded-lg p-1 lg:hidden" role="tablist">
                {(['edit', 'preview'] as const).map((v) => (
                    <button
                        key={v}
                        type="button"
                        role="tab"
                        aria-selected={mobileView === v}
                        onClick={() => setMobileView(v)}
                        className={`rounded-md py-1.5 text-sm font-medium ${mobileView === v ? 'bg-background shadow-sm' : 'text-muted-foreground'}`}
                    >
                        {v === 'edit' ? 'Edit' : 'Preview'}
                    </button>
                ))}
            </div>

            <div className="grid flex-1 gap-4 lg:grid-cols-2">
                {/* Editor */}
                <div className={`space-y-4 ${mobileView === 'preview' ? 'hidden lg:block' : ''}`}>
                    <SectionCard title="Personal details" description="Your name and how to reach you">
                        <div className="grid gap-3 sm:grid-cols-2">
                            <Field
                                label="Full name"
                                value={content.personal.full_name}
                                onChange={(v) => setPersonal('full_name', v)}
                                error={err('content.personal.full_name')}
                            />
                            <Field
                                label="Headline"
                                value={content.personal.headline}
                                onChange={(v) => setPersonal('headline', v)}
                                placeholder="Senior Software Engineer"
                                error={err('content.personal.headline')}
                            />
                            <Field
                                label="Email"
                                type="email"
                                value={content.personal.email}
                                onChange={(v) => setPersonal('email', v)}
                                error={err('content.personal.email')}
                            />
                            <Field
                                label="Phone"
                                value={content.personal.phone}
                                onChange={(v) => setPersonal('phone', v)}
                                error={err('content.personal.phone')}
                            />
                            <Field
                                label="Location"
                                value={content.personal.location}
                                onChange={(v) => setPersonal('location', v)}
                                placeholder="City, Country"
                                error={err('content.personal.location')}
                            />
                            <Field
                                label="Website"
                                value={content.personal.website}
                                onChange={(v) => setPersonal('website', v)}
                                placeholder="yoursite.com"
                                error={err('content.personal.website')}
                            />
                            <Field
                                label="LinkedIn"
                                value={content.personal.linkedin}
                                onChange={(v) => setPersonal('linkedin', v)}
                                placeholder="linkedin.com/in/you"
                                className="sm:col-span-2"
                                error={err('content.personal.linkedin')}
                            />
                            <PhotoField
                                value={content.personal.photo_url}
                                onChange={(v) => setPersonal('photo_url', v)}
                                error={err('content.personal.photo_url')}
                            />
                        </div>
                    </SectionCard>

                    <SectionCard title="Sections" description="Reorder, hide, rename or add sections" defaultOpen={false}>
                        <SectionsPanel content={content} onChange={setContent} templateTitles={titles} />
                    </SectionCard>

                    {content.layout.order.map((key) => (
                        <SectionCard
                            key={key}
                            title={sectionTitle(content, key, titles)}
                            description={sectionHints[key]}
                            badge={hidden.has(key) ? 'Hidden' : undefined}
                            defaultOpen={sectionHasContent(content, key)}
                        >
                            <SectionEditor sectionKey={key} content={content} onChange={setContent} err={err} />
                        </SectionCard>
                    ))}
                </div>

                {/* Live preview */}
                <div className={mobileView === 'preview' ? 'block' : 'hidden lg:block'}>
                    <div className="bg-muted rounded-xl p-2 sm:p-4 lg:sticky lg:top-4 lg:max-h-[calc(100vh-2rem)] lg:overflow-auto">
                        <ScaledPreview>
                            <ResumeDocument content={content} template={data.template} accent={data.accent_color} paper={data.paper_size} />
                        </ScaledPreview>
                    </div>
                </div>
            </div>
        </form>
    );
}
