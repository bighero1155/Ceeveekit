/*
 * Pulls the text out of a resume file, one line per line of the original.
 * Both readers are large, so they are only loaded when someone imports.
 */

export class ImportError extends Error {}

export const MAX_IMPORT_BYTES = 10 * 1024 * 1024;

type PdfTextItem = { str: string; transform: number[]; width: number; height: number; hasEOL?: boolean };

/**
 * Joins PDF text pieces into lines. Pieces are taken in the order the file
 * draws them (which keeps the columns of a two-column resume apart), and a
 * new line starts when a piece moves to another height on the page.
 */
export function linesFromTextItems(items: PdfTextItem[]): string[] {
    const lines: string[] = [];
    let line = '';
    let lastY: number | null = null;
    let lastEnd = 0;

    const flush = () => {
        if (line.trim()) lines.push(line.trim());
        line = '';
    };

    for (const item of items) {
        const [, , , , x, y] = item.transform;
        if (lastY !== null && Math.abs(y - lastY) > Math.max(2, item.height * 0.4)) flush();
        if (item.str) {
            const gap = x - lastEnd;
            if (line && gap > 1 && !line.endsWith(' ') && !item.str.startsWith(' ')) line += gap > item.height * 2 ? '   ' : ' ';
            line += item.str;
            lastEnd = x + item.width;
            lastY = y;
        }
        if (item.hasEOL) flush();
    }
    flush();
    return lines;
}

async function pdfText(data: ArrayBuffer): Promise<string> {
    const pdfjs = await import('pdfjs-dist');
    const { default: workerSrc } = await import('pdfjs-dist/build/pdf.worker.min.mjs?url');
    pdfjs.GlobalWorkerOptions.workerSrc = workerSrc;

    const doc = await pdfjs.getDocument({ data: new Uint8Array(data) }).promise;
    const lines: string[] = [];
    for (let n = 1; n <= Math.min(doc.numPages, 10); n++) {
        const page = await doc.getPage(n);
        const text = await page.getTextContent();
        lines.push(...linesFromTextItems(text.items.flatMap((i) => ('str' in i ? [i] : []))));
    }
    await doc.loadingTask.destroy();
    return lines.join('\n');
}

/** Word HTML (from mammoth) to lines: paragraphs and list items, bullets kept. */
export function linesFromHtml(html: string): string {
    const entities: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'", nbsp: ' ' };
    return html
        .replace(/<li[^>]*>/gi, '\n• ')
        .replace(/<\/(p|h\d|li|tr|div)>|<br\s*\/?>/gi, '\n')
        .replace(/<\/t[dh]>/gi, '   ')
        .replace(/<[^>]+>/g, '')
        .replace(/&(#?\w+);/g, (m, name: string) => entities[name] ?? (name.startsWith('#') ? String.fromCharCode(Number(name.slice(1))) : m))
        .split('\n')
        .map((l) => l.trim())
        .filter(Boolean)
        .join('\n');
}

async function docxText(data: ArrayBuffer): Promise<string> {
    const mammoth = await import('mammoth');
    const { value } = await mammoth.convertToHtml({ arrayBuffer: data });
    return linesFromHtml(value);
}

/** The text of a PDF or Word (.docx) file. */
export async function readResumeFile(file: File): Promise<string> {
    if (file.size > MAX_IMPORT_BYTES) throw new ImportError('That file is too big. Choose one under 10 MB.');
    const name = file.name.toLowerCase();
    const data = await file.arrayBuffer();

    let text: string;
    try {
        if (name.endsWith('.pdf') || file.type === 'application/pdf') text = await pdfText(data);
        else if (name.endsWith('.docx')) text = await docxText(data);
        else throw new ImportError('Choose a PDF or Word (.docx) file. Older .doc files need to be saved as .docx first.');
    } catch (err) {
        if (err instanceof ImportError) throw err;
        console.error(err);
        throw new ImportError('Could not read that file. It may be damaged or password-protected.');
    }

    if (text.replace(/\s/g, '').length < 30) {
        throw new ImportError('No text was found in that file. A scanned resume (a picture of text) can’t be imported.');
    }
    return text;
}
