import { downloadResumePdf } from '@/components/resume/pdf/download-pdf';
import ResumeDocument, { templateTitles } from '@/components/resume/resume-document';
import ScaledPreview from '@/components/resume/scaled-preview';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { checkResume, type Issue } from '@/lib/checks';
import { mmToPx, paperOf, PAPERS, printPageCss } from '@/lib/paper';
import { downloadResumeDocx } from '@/lib/word/download-docx';
import { type ResumeDocumentData } from '@/types/resume';
import { AlertTriangle, Download, FileText, LoaderCircle, Printer } from 'lucide-react';
import { useRef, useState, type ReactNode } from 'react';

type Format = 'pdf' | 'docx';

/**
 * A full-page view of one resume with Print, Word and PDF buttons. Used by
 * the owner's preview (with checks before downloading) and by shared links.
 */
export default function ResumeViewer({
    resume,
    photoPath,
    check = false,
    start,
    actions,
    fixLink,
    notice,
    allowUse,
    onUsed,
}: {
    resume: ResumeDocumentData;
    /** API path for the photo bytes when not signed in (shared links). */
    photoPath?: string;
    /** Look for mistakes before downloading. */
    check?: boolean;
    /** Left side of the bar, e.g. a back link. */
    start?: ReactNode;
    /** Extra buttons before Print, e.g. Share. */
    actions?: ReactNode;
    /** Shown in the checks dialog to go back and fix things. */
    fixLink?: ReactNode;
    /** A line under the bar. */
    notice?: string;
    /** Asked before each download or print; false stops it (guest limit). */
    allowUse?: () => boolean;
    /** Called after each download, and as each print starts. */
    onUsed?: () => void;
}) {
    const paper = useRef<HTMLDivElement>(null);
    const [busy, setBusy] = useState<Format | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [pending, setPending] = useState<{ format: Format; issues: Issue[] } | null>(null);

    const download = async (format: Format) => {
        setPending(null);
        setBusy(format);
        setError(null);
        try {
            if (format === 'pdf') await downloadResumePdf(resume, photoPath);
            else await downloadResumeDocx(resume);
            onUsed?.();
        } catch (err) {
            console.error(err);
            setError(`Could not create the ${format === 'pdf' ? 'PDF' : 'Word file'}. Please try again.`);
        } finally {
            setBusy(null);
        }
    };

    const print = () => {
        if (allowUse && !allowUse()) return;
        onUsed?.();
        window.print();
    };

    const request = (format: Format) => {
        if (allowUse && !allowUse()) return;
        if (!check) return void download(format);
        // offsetHeight ignores the scaling, so it still tells the page count.
        const height = paper.current?.offsetHeight ?? 0;
        const pages = Math.max(1, Math.ceil(height / mmToPx(paperOf(resume.paper_size).heightMm) - 0.02));
        const issues = checkResume(resume.content, pages, templateTitles[resume.template]);
        if (issues.length) setPending({ format, issues });
        else void download(format);
    };

    // The page follows the light/dark theme; the sheet itself stays white like paper.
    return (
        <div className="bg-muted min-h-dvh print:bg-white">
            {/* Tells the browser's print dialog which paper the resume is laid out for. */}
            <style>{printPageCss(resume.paper_size)}</style>
            <div className="bg-background/90 text-foreground sticky top-0 z-10 flex flex-wrap items-center justify-between gap-2 border-b px-3 py-2 backdrop-blur sm:gap-3 sm:px-4 sm:py-3 print:hidden [@media(max-height:500px)]:static">
                <div className="flex items-center gap-3">
                    {start}
                    <span className="text-muted-foreground hidden text-sm sm:inline">{PAPERS[resume.paper_size ?? 'a4'].label}</span>
                </div>
                {actions && <div className="ml-auto flex items-center gap-1 sm:gap-2">{actions}</div>}
                {/* Phones: a row of its own, shared evenly by the three buttons. */}
                <div className="flex w-full gap-2 *:grow *:px-3 max-[359px]:gap-1 max-[359px]:*:gap-1.5 max-[359px]:*:px-2 md:ml-auto md:w-auto md:*:grow-0 md:*:px-4">
                    <Button variant="outline" onClick={print}>
                        <Printer /> Print
                    </Button>
                    <Button variant="outline" onClick={() => request('docx')} disabled={busy !== null}>
                        {busy === 'docx' ? <LoaderCircle className="animate-spin" /> : <FileText />} Word
                    </Button>
                    <Button onClick={() => request('pdf')} disabled={busy !== null}>
                        {busy === 'pdf' ? <LoaderCircle className="animate-spin" /> : <Download />}{' '}
                        {busy === 'pdf' ? 'Creating PDF…' : 'Download PDF'}
                    </Button>
                </div>
                {error && (
                    <p className="text-destructive w-full text-sm md:text-right" role="alert">
                        {error}
                    </p>
                )}
            </div>

            {notice && <p className="text-muted-foreground px-6 pt-4 text-center text-sm print:hidden">{notice}</p>}

            {/* Real size where there is room, scaled to fit the screen where there isn't. */}
            <div className="p-3 sm:p-6 print:p-0">
                <div className="mx-auto print:max-w-none!" style={{ maxWidth: `${paperOf(resume.paper_size).widthMm}mm` }}>
                    <ScaledPreview>
                        <div ref={paper}>
                            <ResumeDocument
                                content={resume.content}
                                template={resume.template}
                                accent={resume.accent_color}
                                paper={resume.paper_size}
                            />
                        </div>
                    </ScaledPreview>
                </div>
            </div>

            <Dialog open={pending !== null} onOpenChange={(open) => !open && setPending(null)}>
                <DialogContent className="sm:max-w-lg">
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2">
                            <AlertTriangle className="size-5 text-amber-500" /> Before you download
                        </DialogTitle>
                        <DialogDescription>A few things you may want to fix first.</DialogDescription>
                    </DialogHeader>
                    <ul className="space-y-3">
                        {pending?.issues.map((issue) => (
                            <li key={issue.id} className="border-l-2 border-amber-400 pl-3">
                                <p className="text-sm font-medium">{issue.message}</p>
                                {issue.detail && <p className="text-muted-foreground text-sm break-words">{issue.detail}</p>}
                            </li>
                        ))}
                    </ul>
                    <DialogFooter className="gap-2">
                        {fixLink}
                        <Button onClick={() => pending && void download(pending.format)}>Download anyway</Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}
