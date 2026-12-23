import { type ResumeContent } from '@/types/resume';

export type PdfTemplateProps = {
    content: ResumeContent;
    accent: string;
    /** The photo as a data: URL, or null when there is none or it couldn't be loaded. */
    photo: string | null;
    /** Page size in PDF points (lib/paper.ts). */
    size: [number, number];
};
