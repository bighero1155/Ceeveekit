/**
 * Unsaved editor changes, kept in this browser until the server has them.
 * If a save can't happen (sign-in expired, connection lost, tab closed),
 * the editor offers to bring the changes back next time the resume opens.
 */

const PREFIX = 'resume-draft:';
/** Drafts older than this are dropped rather than offered. */
const MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000;

export type Draft<T> = { data: T; savedAt: number };

const key = (resumeId: number) => `${PREFIX}${resumeId}`;

export function writeDraft<T>(resumeId: number, data: T) {
    try {
        localStorage.setItem(key(resumeId), JSON.stringify({ data, savedAt: Date.now() } satisfies Draft<T>));
    } catch {
        // Storage full or blocked (private mode): autosave still works.
    }
}

export function readDraft<T>(resumeId: number): Draft<T> | null {
    try {
        const raw = localStorage.getItem(key(resumeId));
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

export function clearDraft(resumeId: number) {
    try {
        localStorage.removeItem(key(resumeId));
    } catch {
        // Nothing to do.
    }
}

/** On logging out or deleting the account, so the next person on this device can't see them. */
export function clearAllDrafts() {
    try {
        for (const k of Object.keys(localStorage)) if (k.startsWith(PREFIX)) localStorage.removeItem(k);
    } catch {
        // Nothing to do.
    }
}
