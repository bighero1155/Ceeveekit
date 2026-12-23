import { templateTitles } from '@/components/resume/resume-document';
import { paperOf, twips } from '@/lib/paper';
import { inlineParts, textBlocks, toHref } from '@/lib/rich-text';
import { buildSections, contactItems, type Entry, type Section } from '@/lib/sections';
import { type ResumeDocumentData } from '@/types/resume';
import { AlignmentType, BorderStyle, Document, ExternalHyperlink, Packer, Paragraph, TabStopType, TextRun, type ParagraphChild } from 'docx';

/*
 * The Word version is one clean column whatever template is picked: it is
 * meant to be edited further, and simple Word files go through application
 * tracking systems best. It uses the same sections, order and headings as
 * the other versions (lib/sections.ts).
 */

const FONT = 'Calibri';
const TEXT = '222222';
const MUTED = '595959';
// 0.75 inch margins, in twips (1440 per inch).
const MARGIN = 1080;

/** Sizes are in half-points, as Word stores them. */
const pt = (n: number) => n * 2;

function runs(line: string, options: { bold?: boolean; color?: string; size?: number; italics?: boolean } = {}): ParagraphChild[] {
    return inlineParts(line).map((part) => {
        const run = new TextRun({
            text: part.text,
            bold: options.bold || part.bold,
            italics: options.italics,
            color: part.href ? undefined : options.color,
            size: options.size,
            style: part.href ? 'Hyperlink' : undefined,
        });
        return part.href ? new ExternalHyperlink({ link: part.href, children: [run] }) : run;
    });
}

/** A description: paragraphs and bullet points. */
function richText(text: string, indent = 0): Paragraph[] {
    return textBlocks(text).flatMap((block) =>
        block.type === 'p'
            ? [new Paragraph({ children: runs(block.text), spacing: { after: 60 }, indent: indent ? { left: indent } : undefined })]
            : block.items.map((item) => new Paragraph({ children: runs(item), bullet: { level: 0 }, spacing: { after: 40 } })),
    );
}

function heading(title: string, color: string): Paragraph {
    return new Paragraph({
        children: [new TextRun({ text: title.toUpperCase(), bold: true, color, size: pt(11), characterSpacing: 20 })],
        spacing: { before: 240, after: 100 },
        border: { bottom: { style: BorderStyle.SINGLE, size: 6, color, space: 2 } },
        keepNext: true,
    });
}

function entry(e: Entry, contentWidth: number): Paragraph[] {
    const out: Paragraph[] = [];
    // Title on the left, dates pushed to the right margin.
    const top: ParagraphChild[] = e.title ? runs(e.title, { bold: true }) : runs(e.subtitle, { bold: true });
    if (e.dates) top.push(new TextRun({ text: `\t${e.dates}`, color: MUTED, size: pt(10) }));
    out.push(
        new Paragraph({ children: top, tabStops: [{ type: TabStopType.RIGHT, position: contentWidth }], keepNext: true, spacing: { before: 120 } }),
    );

    const second = [e.title ? e.subtitle : '', e.location].filter(Boolean).join(' | ');
    if (second) out.push(new Paragraph({ children: runs(second, { color: MUTED, italics: true }), keepNext: !!e.description || !!e.url }));
    if (e.url) {
        const href = toHref(e.url);
        out.push(
            new Paragraph({
                children: href
                    ? [new ExternalHyperlink({ link: href, children: [new TextRun({ text: e.url, style: 'Hyperlink', size: pt(10) })] })]
                    : runs(e.url),
            }),
        );
    }
    if (e.description) out.push(...richText(e.description));
    return out;
}

function section(s: Section, accent: string, contentWidth: number): Paragraph[] {
    const out = [heading(s.title, accent)];
    if (s.kind === 'text') out.push(...richText(s.text));
    if (s.kind === 'entries') out.push(...s.entries.flatMap((e) => entry(e, contentWidth)));
    if (s.kind === 'groups') {
        for (const g of s.groups) {
            const children: ParagraphChild[] = g.label ? [new TextRun({ text: `${g.label}: `, bold: true })] : [];
            children.push(...runs(g.items.join(', ')));
            out.push(new Paragraph({ children, spacing: { after: 60 } }));
        }
    }
    return out;
}

/** The resume as a .docx file. */
export async function buildResumeDocx(resume: ResumeDocumentData): Promise<Blob> {
    const { content } = resume;
    const { personal } = content;
    const paper = paperOf(resume.paper_size);
    const width = twips(paper.widthMm);
    const contentWidth = width - MARGIN * 2;
    const accent = resume.template === 'ats' ? TEXT : resume.accent_color.replace('#', '');

    const header: Paragraph[] = [
        new Paragraph({
            children: [
                new TextRun({ text: personal.full_name || 'Your Name', bold: true, size: pt(22), color: resume.template === 'ats' ? TEXT : accent }),
            ],
            alignment: AlignmentType.CENTER,
        }),
    ];
    if (personal.headline) {
        header.push(
            new Paragraph({ children: [new TextRun({ text: personal.headline, size: pt(12), color: MUTED })], alignment: AlignmentType.CENTER }),
        );
    }
    const contacts = contactItems(personal);
    if (contacts.length) {
        const children: ParagraphChild[] = [];
        contacts.forEach((c, i) => {
            if (i > 0) children.push(new TextRun({ text: '  |  ', color: MUTED }));
            const href = toHref(c);
            const run = new TextRun({ text: c, size: pt(10), style: href ? 'Hyperlink' : undefined, color: href ? undefined : MUTED });
            children.push(href ? new ExternalHyperlink({ link: href, children: [run] }) : run);
        });
        header.push(new Paragraph({ children, alignment: AlignmentType.CENTER, spacing: { before: 60 } }));
    }

    const doc = new Document({
        creator: 'Ceeveekit',
        title: resume.title,
        styles: {
            default: { document: { run: { font: FONT, size: pt(10.5), color: TEXT }, paragraph: { spacing: { line: 264 } } } },
        },
        sections: [
            {
                properties: {
                    page: { size: { width, height: twips(paper.heightMm) }, margin: { top: MARGIN, bottom: MARGIN, left: MARGIN, right: MARGIN } },
                },
                children: [...header, ...buildSections(content, templateTitles[resume.template]).flatMap((s) => section(s, accent, contentWidth))],
            },
        ],
    });

    return Packer.toBlob(doc);
}
