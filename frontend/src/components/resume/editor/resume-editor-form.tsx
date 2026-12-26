import { SectionEditor, sectionHasContent, sectionHints } from '@/components/resume/editor/section-editors';
import SectionsPanel from '@/components/resume/editor/sections-panel';
import { Field } from '@/components/resume/fields';
import PhotoField from '@/components/resume/photo-field';
import ResumeDocument, { templateLabels, templateTitles } from '@/components/resume/resume-document';
import ScaledPreview from '@/components/resume/scaled-preview';
import SectionCard from '@/components/resume/section-card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { type ResumeFormState } from '@/hooks/use-resume-form';
import { type ValidationErrors } from '@/lib/api';
import { PAPER_SIZES, PAPERS } from '@/lib/paper';
import { sectionTitle } from '@/lib/sections';
import { type PaperSize, type PersonalInfo, type ResumeContent, type ResumeTemplate } from '@/types/resume';
import { ArrowLeft, Redo2, Undo2 } from 'lucide-react';
import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { flushSync } from 'react-dom';
import { Link } from 'react-router-dom';

const ACCENTS = ['#2563eb', '#0f766e', '#7c3aed', '#be123c', '#c2410c', '#334155'];
const templates = Object.keys(templateLabels) as ResumeTemplate[];

/**
 * The editor itself: toolbar, fields and live preview. Used for saved resumes
 * (pages/resumes/edit.tsx) and for guests (pages/try.tsx), which differ in
 * how they save.
 */
export default function ResumeEditorForm({
    form,
    errors,
    status,
    onSubmit,
    back,
    actions,
    allowPhoto = true,
    children,
}: {
    form: ResumeFormState;
    errors: ValidationErrors;
    /** Whether the work is saved, in a few words. */
    status: string;
    onSubmit: () => void;
    back: { to: string; label: string };
    /** Toolbar buttons after undo and redo. */
    actions: ReactNode;
    /** Photos need an account: the PDF gets them through a signed-in API. */
    allowPhoto?: boolean;
    /** Notices between the toolbar and the fields. */
    children?: ReactNode;
}) {
    const { data, setData, undo, redo, canUndo, canRedo } = form;
    const content = data.content;
    const [mobileView, setMobileView] = useState<'edit' | 'preview'>('edit');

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

    const submit = (e: FormEvent) => {
        e.preventDefault();
        onSubmit();
    };

    const setContent = (patch: Partial<ResumeContent>) => setData('content', { ...content, ...patch });

    const setPersonal = (key: keyof PersonalInfo, value: string) => setContent({ personal: { ...content.personal, [key]: value } });

    const err = (path: string): string | undefined => errors[path];
    const titles = templateTitles[data.template];
    const hidden = new Set(content.layout.hidden);

    return (
        <form
            onSubmit={submit}
            // The browser can only point at an invalid field (e.g. the email)
            // that is visible: on phones, leave the preview first.
            onInvalidCapture={() => flushSync(() => setMobileView('edit'))}
            className="flex flex-1 flex-col gap-4 p-3 sm:p-4"
        >
            <Link to={back.to} className="text-muted-foreground hover:text-foreground flex w-fit items-center gap-1 text-sm">
                <ArrowLeft className="size-4" /> {back.label}
            </Link>
            {/* Toolbar */}
            <div className="bg-card grid grid-cols-2 gap-3 rounded-xl border p-3 shadow-sm sm:flex sm:flex-wrap sm:items-end">
                <div className="col-span-2 grid gap-1.5 sm:min-w-56 sm:flex-1">
                    <Label htmlFor="title">Resume name</Label>
                    <Input id="title" value={data.title} onChange={(e) => setData('title', e.target.value)} />
                </div>

                <div className="grid content-start gap-1.5">
                    <Label htmlFor="template">Template</Label>
                    <Select value={data.template} onValueChange={(t) => setData('template', t as ResumeTemplate)}>
                        <SelectTrigger id="template" className="sm:w-48">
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

                <div className="grid content-start gap-1.5">
                    <Label htmlFor="paper">Paper</Label>
                    <Select value={data.paper_size} onValueChange={(v) => setData('paper_size', v as PaperSize)}>
                        <SelectTrigger id="paper" className="sm:w-48">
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

                <div className="col-span-2 grid gap-1.5">
                    <Label>Accent color</Label>
                    <div className="flex h-10 items-center gap-3 sm:gap-1.5">
                        {ACCENTS.map((c) => (
                            <button
                                key={c}
                                type="button"
                                onClick={() => setData('accent_color', c)}
                                className={`ring-offset-background size-7 rounded-full ring-offset-2 sm:size-6 ${data.accent_color === c ? 'ring-foreground ring-2' : ''}`}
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

                {/* Phones: the status and undo, then buttons that fill the width. */}
                <div className="col-span-2 flex flex-wrap items-center gap-2 sm:ml-auto sm:justify-end max-sm:[&>a]:grow max-sm:[&>button]:grow">
                    <span className="text-muted-foreground mr-1 text-sm max-sm:grow max-sm:basis-3/5" aria-live="polite">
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
                    {actions}
                </div>
            </div>

            {children}

            {/* Phones: switch between the form and the preview */}
            <div className="bg-muted grid grid-cols-2 gap-1 rounded-lg p-1 lg:hidden" role="tablist">
                {(['edit', 'preview'] as const).map((v) => (
                    <button
                        key={v}
                        type="button"
                        role="tab"
                        aria-selected={mobileView === v}
                        onClick={() => setMobileView(v)}
                        className={`rounded-md py-2 text-sm font-medium ${mobileView === v ? 'bg-background shadow-sm' : 'text-muted-foreground'}`}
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
                            {allowPhoto ? (
                                <PhotoField
                                    value={content.personal.photo_url}
                                    onChange={(v) => setPersonal('photo_url', v)}
                                    error={err('content.personal.photo_url')}
                                />
                            ) : (
                                <p className="text-muted-foreground text-sm sm:col-span-2">Want a photo on your resume? Sign in to add one.</p>
                            )}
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
                    <div className="bg-muted rounded-xl p-2 sm:p-4 lg:sticky lg:top-4 lg:max-h-[calc(100dvh-2rem)] lg:overflow-auto">
                        <ScaledPreview>
                            <ResumeDocument content={content} template={data.template} accent={data.accent_color} paper={data.paper_size} />
                        </ScaledPreview>
                    </div>
                </div>
            </div>
        </form>
    );
}
