import { resumeFileName, saveFile } from '@/lib/download';
import { type ResumeDocumentData } from '@/types/resume';

/** Builds the resume as a Word file and saves it. The Word library loads only when needed. */
export async function downloadResumeDocx(resume: ResumeDocumentData): Promise<void> {
    const { buildResumeDocx } = await import('@/lib/word/build-docx');
    saveFile(await buildResumeDocx(resume), resumeFileName(resume, 'docx'));
}
