import { type ResumeForm } from '@/hooks/use-resume-form';
import { normalizeContent } from '@/lib/content';
import { clearDraft, readDraft, writeDraft } from '@/lib/drafts';
import { emptyContent } from '@/types/resume';

/**
 * The resume someone makes before signing in (/try). There is one, it lives
 * only in this browser tab (so a refresh and the trip to Google's sign-in page
 * keep it, but closing the tab doesn't), and it is sent to the server when
 * they sign in and save it.
 */
const KEY = 'guest';

/** The address that saves the guest resume once the person has signed in. */
export const GUEST_SAVE_PATH = '/try?save=1';

/** Router state for /login: come back afterwards and save the guest resume. */
export const signInToSave = { from: GUEST_SAVE_PATH, notice: 'Sign in to save your resume to your account. It is free.' };

/** Fills in what a new resume leaves out, like ResumeController::store() does. */
export function newGuestResume(parts: Partial<ResumeForm> = {}): ResumeForm {
    return { title: 'Untitled resume', template: 'classic', accent_color: '#2563eb', paper_size: 'a4', content: emptyContent(), ...parts };
}

/** False when the browser wouldn't store it (storage full or blocked). */
export const writeGuestResume = (data: ResumeForm) => writeDraft(KEY, data);

export function readGuestResume(): ResumeForm | null {
    const data = readDraft<Partial<ResumeForm>>(KEY)?.data;
    return data ? { ...newGuestResume(data), content: normalizeContent(data.content) } : null;
}

export const clearGuestResume = () => clearDraft(KEY);
