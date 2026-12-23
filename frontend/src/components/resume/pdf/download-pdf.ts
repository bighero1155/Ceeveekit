import { api } from '@/lib/api';
import { resumeFileName, saveFile } from '@/lib/download';
import { driveFileId } from '@/lib/drive';
import { type ResumeDocumentData } from '@/types/resume';

/**
 * Builds the resume as a real PDF (selectable text) and saves it as a file.
 * Separate from printing, which goes through the browser's print dialog.
 */
export async function downloadResumePdf(resume: ResumeDocumentData, photoPath?: string): Promise<void> {
    // The PDF library is large; only load it when someone actually downloads.
    const [{ renderResumePdf }, photo] = await Promise.all([
        import('@/components/resume/pdf/render'),
        loadPhoto(resume.content.personal.photo_url, photoPath),
    ]);

    const blob = await renderResumePdf(resume, photo);
    saveFile(blob, resumeFileName(resume, 'pdf'));
}

/**
 * The photo as a data: URL, fetched through our backend (Drive doesn't let
 * the browser read it directly). A missing or private photo is left out
 * rather than failing the whole download.
 */
async function loadPhoto(link: string, path?: string): Promise<string | null> {
    const id = driveFileId(link);
    if (!id) return null;

    // `path` lets a shared link fetch the photo without signing in.
    const blob = await api.blob(path ?? `/drive-photos/${id}`);
    if (!blob) return null;

    return new Promise((resolve) => {
        const reader = new FileReader();
        reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : null);
        reader.onerror = () => resolve(null);
        reader.readAsDataURL(blob);
    });
}
