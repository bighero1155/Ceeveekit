import { type Resume } from '@/types/resume';

/** "Jane Doe - Resume.pdf": the person's name if set, else the resume's title. */
export function resumeFileName(resume: Pick<Resume, 'title' | 'content'>, extension: 'pdf' | 'docx'): string {
    const name = resume.content.personal.full_name.trim();
    const base = name ? `${name} - Resume` : resume.title.trim() || 'Resume';
    return `${base.replace(/[\\/:*?"<>|]+/g, '').slice(0, 100)}.${extension}`;
}

/** Saves a file through the browser's normal download (no dialog). */
export function saveFile(blob: Blob, name: string) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = name;
    document.body.appendChild(link);
    link.click();
    link.remove();
    // Give the browser a moment to start the download before freeing it.
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
