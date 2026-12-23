/*
 * Paper sizes a resume can be laid out on. The preview, PDF, Word file,
 * printing and the one-page check all take their size from here.
 * Keep the keys in sync with App\Models\Resume::PAPER_SIZES.
 */

export type PaperSize = 'a4' | 'letter' | 'folio' | 'legal';

type Paper = {
    label: string;
    /** Short note shown in the picker. */
    note: string;
    widthMm: number;
    heightMm: number;
};

const INCH = 25.4;

export const PAPERS: Record<PaperSize, Paper> = {
    a4: { label: 'A4', note: '210 × 297 mm', widthMm: 210, heightMm: 297 },
    letter: { label: 'Letter (short bond)', note: '8.5 × 11 in', widthMm: 8.5 * INCH, heightMm: 11 * INCH },
    folio: { label: 'Folio (long bond)', note: '8.5 × 13 in', widthMm: 8.5 * INCH, heightMm: 13 * INCH },
    legal: { label: 'Legal', note: '8.5 × 14 in', widthMm: 8.5 * INCH, heightMm: 14 * INCH },
};

export const PAPER_SIZES = Object.keys(PAPERS) as PaperSize[];

export const paperOf = (size: string | null | undefined): Paper => PAPERS[(size as PaperSize) ?? 'a4'] ?? PAPERS.a4;

/** CSS pixels (96 per inch), as the on-screen sheet is drawn. */
export const mmToPx = (mm: number) => (mm / INCH) * 96;

/** PDF points (72 per inch), as react-pdf wants page sizes. */
export const pdfPageSize = (size: PaperSize | undefined): [number, number] => {
    const p = paperOf(size);
    return [(p.widthMm / INCH) * 72, (p.heightMm / INCH) * 72];
};

/** Word measures pages in twips (1440 per inch). */
export const twips = (mm: number) => Math.round((mm / INCH) * 1440);

/** The CSS @page rule for printing on this paper. */
export const printPageCss = (size: PaperSize | undefined) => {
    const p = paperOf(size);
    return `@page { size: ${p.widthMm}mm ${p.heightMm}mm; margin: 0; }`;
};
