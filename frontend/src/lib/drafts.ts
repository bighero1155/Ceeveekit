/**
 * Unsaved editor changes, kept in this browser until the server has them.
 * If a save can't happen (sign-in expired, connection lost, tab closed),
 * the editor offers to bring the changes back next time the resume opens.
 */

const PREFIX = 'resume-draft:';
/** Drafts older than this are dropped rather than offered. */
const MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000;

export type Draft<T> = { data: T; savedAt: number };

/** A resume's id, or the one made before signing in (see lib/guest-resume.ts). */
type DraftKey = number | 'guest';

/** The guest one lasts only as long as the tab: keeping a resume needs an account. */
const storageFor = (resumeId: DraftKey) => (resumeId === 'guest' ? sessionStorage : localStorage);

const key = (resumeId: DraftKey) => `${PREFIX}${resumeId}`;

/** False when the browser wouldn't store it. */
export function writeDraft<T>(resumeId: DraftKey, data: T): boolean {
    try {
        storageFor(resumeId).setItem(key(resumeId), JSON.stringify({ data, savedAt: Date.now() } satisfies Draft<T>));
        return true;
    } catch {
        // Storage full or blocked (private mode): autosave still works.
        return false;
    }
}

export function readDraft<T>(resumeId: DraftKey): Draft<T> | null {
    try {
        const raw = storageFor(resumeId).getItem(key(resumeId));
        if (!raw) return null;
        const draft = JSON.parse(raw) as Draft<T>;
        if (!draft?.data || typeof draft.savedAt !== 'number' || Date.now() - draft.savedAt > MAX_AGE_MS) {
            clearDraft(resumeId);
            return null;
        }
        return draft;
    } catch {
        clearDraft(resumeId);
        return null;
    }
}

export function clearDraft(resumeId: DraftKey) {
    try {
        storageFor(resumeId).removeItem(key(resumeId));
    } catch {
        // Nothing to do.
    }
}

/** On logging out or deleting the account, so the next person on this device can't see them. */
export function clearAllDrafts() {
    try {
        for (const storage of [localStorage, sessionStorage]) {
            for (const k of Object.keys(storage)) if (k.startsWith(PREFIX)) storage.removeItem(k);
        }
    } catch {
        // Nothing to do.
    }
}
