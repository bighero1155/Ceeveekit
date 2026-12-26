import { type ResumeForm } from '@/hooks/use-resume-form';
import { resumeLimitMessage } from '@/lib/api';
import { parseResumeText } from '@/lib/import/parse-resume';
import { ImportError, readResumeFile } from '@/lib/import/read-file';

export const IMPORT_ACCEPT = '.pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document';

/** Makes a new resume from the text of a PDF or Word file. Runs in the browser. */
export async function importResume(file: File): Promise<Pick<ResumeForm, 'title' | 'template' | 'accent_color' | 'content'>> {
    const content = parseResumeText(await readResumeFile(file));
    const name = content.personal.full_name.trim() || file.name.replace(/\.[^.]+$/, '');
    return { title: `${name} (imported)`.slice(0, 255), template: 'classic', accent_color: '#2563eb', content };
}

export const importErrorMessage = (err: unknown) =>
    err instanceof ImportError ? err.message : (resumeLimitMessage(err) ?? 'Could not import that file. Please try another one.');
