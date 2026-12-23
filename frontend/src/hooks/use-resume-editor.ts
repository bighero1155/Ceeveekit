import { api, ApiError, type ValidationErrors } from '@/lib/api';
import { normalizeContent } from '@/lib/content';
import { clearDraft, readDraft, writeDraft } from '@/lib/drafts';
import { type Resume } from '@/types/resume';
import { useCallback, useEffect, useRef, useState } from 'react';

export type ResumeForm = Pick<Resume, 'title' | 'template' | 'accent_color' | 'paper_size' | 'content'>;

const AUTOSAVE_DELAY_MS = 1500;
const RETRY_DELAY_MS = 10_000;
/** Changes closer together than this undo as one step (e.g. typing a word). */
const UNDO_GROUP_MS = 1000;
const UNDO_LIMIT = 100;

const pick = (r: Resume): ResumeForm => ({
    title: r.title,
    template: r.template,
    accent_color: r.accent_color,
    paper_size: r.paper_size ?? 'a4',
    content: r.content,
});

/** Changes left in this browser from an earlier visit that never reached the server, if any. */
function leftoverDraft(resume: Resume): { data: ResumeForm; savedAt: number } | null {
    const draft = readDraft<ResumeForm>(resume.id);
    if (!draft) return null;
    const data = { ...draft.data, paper_size: draft.data.paper_size ?? 'a4', content: normalizeContent(draft.data.content) };
    if (JSON.stringify(data) === JSON.stringify(pick(resume))) {
        clearDraft(resume.id);
        return null;
    }
    return { data, savedAt: draft.savedAt };
}

/**
 * Form state for the resume editor: tracks unsaved changes, autosaves after
 * the user stops typing, and keeps Laravel's validation errors.
 */
export function useResumeEditor(resume: Resume) {
    const [data, setDataState] = useState<ResumeForm>(() => pick(resume));
    const [savedJson, setSavedJson] = useState(() => JSON.stringify(pick(resume)));
    const [errors, setErrors] = useState<ValidationErrors>({});
    const [saving, setSaving] = useState(false);
    const [failed, setFailed] = useState(false);
    // Unsaved changes from last time (e.g. the sign-in expired mid-edit), waiting for the person to restore or discard.
    const [draft, setDraft] = useState(() => leftoverDraft(resume));

    const isDirty = JSON.stringify(data) !== savedJson;

    const dataRef = useRef(data);
    dataRef.current = data;
    const inFlight = useRef<Promise<boolean> | null>(null);

    /** Saves the current data. Resolves true when it was stored. */
    const save = useCallback(async (): Promise<boolean> => {
        if (inFlight.current) await inFlight.current;

        // Remember exactly what was sent: edits typed while the request is in
        // flight must still count as unsaved afterwards.
        const snapshot = dataRef.current;
        setSaving(true);

        const run = api
            .put<Resume>(`/resumes/${resume.id}`, snapshot)
            .then(() => {
                setSavedJson(JSON.stringify(snapshot));
                if (dataRef.current === snapshot) clearDraft(resume.id);
                setErrors({});
                setFailed(false);
                return true;
            })
            .catch((err) => {
                if (err instanceof ApiError && err.status === 422) setErrors(err.errors);
                else setFailed(true);
                return false;
            })
            .finally(() => {
                inFlight.current = null;
                setSaving(false);
            });

        inFlight.current = run;
        return run;
    }, [resume.id]);

    // Autosave a moment after the last change.
    useEffect(() => {
        if (!isDirty) return;
        const timer = setTimeout(() => void save(), AUTOSAVE_DELAY_MS);
        return () => clearTimeout(timer);
    }, [data, isDirty, save]);

    // Keep unsaved changes in the browser until the server has them.
    useEffect(() => {
        if (isDirty) writeDraft(resume.id, data);
        // An offered draft stays until the person restores or discards it.
        else if (!draft) clearDraft(resume.id);
    }, [data, isDirty, draft, resume.id]);

    // A save that failed (e.g. lost connection) is tried again on its own.
    useEffect(() => {
        if (!failed || !isDirty) return;
        const timer = setTimeout(() => void save(), RETRY_DELAY_MS);
        return () => clearTimeout(timer);
    }, [failed, isDirty, save]);

    // Leaving the editor inside the app (a link, Preview) unmounts it before
    // the autosave timer fires: save what's left on the way out.
    const dirtyRef = useRef(isDirty);
    dirtyRef.current = isDirty;
    useEffect(
        () => () => {
            if (dirtyRef.current) void save();
        },
        [save],
    );

    // Warn before closing the tab with unsaved changes.
    useEffect(() => {
        if (!isDirty) return;
        const handler = (e: BeforeUnloadEvent) => e.preventDefault();
        window.addEventListener('beforeunload', handler);
        return () => window.removeEventListener('beforeunload', handler);
    }, [isDirty]);

    // Undo / redo. Each entry is a whole form state; quick successive edits
    // are grouped so one undo doesn't remove a single letter.
    const [past, setPast] = useState<ResumeForm[]>([]);
    const [future, setFuture] = useState<ResumeForm[]>([]);
    const lastEdit = useRef(0);

    const apply = (next: ResumeForm) => {
        dataRef.current = next;
        setDataState(next);
    };

    /** Replaces the whole form (e.g. restoring a version) as one undoable step. */
    const replaceData = (next: ResumeForm) => {
        setPast((p) => [...p.slice(-(UNDO_LIMIT - 1)), dataRef.current]);
        setFuture([]);
        lastEdit.current = 0;
        apply(next);
    };

    const setData = <K extends keyof ResumeForm>(key: K, value: ResumeForm[K]) => {
        const current = dataRef.current;
        if (current[key] === value) return;
        const now = Date.now();
        if (now - lastEdit.current > UNDO_GROUP_MS) setPast((p) => [...p.slice(-(UNDO_LIMIT - 1)), current]);
        lastEdit.current = now;
        setFuture([]);
        apply({ ...current, [key]: value });
    };

    const undo = () => {
        const previous = past[past.length - 1];
        if (!previous) return;
        setPast(past.slice(0, -1));
        setFuture((f) => [dataRef.current, ...f]);
        lastEdit.current = 0;
        apply(previous);
    };

    const redo = () => {
        const next = future[0];
        if (!next) return;
        setFuture(future.slice(1));
        setPast((p) => [...p, dataRef.current]);
        lastEdit.current = 0;
        apply(next);
    };

    const restoreDraft = () => {
        if (!draft) return;
        replaceData(draft.data);
        setDraft(null);
    };

    const discardDraft = () => {
        clearDraft(resume.id);
        setDraft(null);
    };

    const hasErrors = Object.keys(errors).length > 0;
    const status = saving
        ? 'Saving…'
        : hasErrors
          ? 'Fix the errors to save'
          : failed
            ? "Couldn't save. Retrying…"
            : isDirty
              ? 'Unsaved changes'
              : 'All changes saved';

    return {
        draft: draft && { savedAt: draft.savedAt },
        restoreDraft,
        discardDraft,
        data,
        setData,
        replaceData,
        errors,
        saving,
        isDirty,
        status,
        save,
        undo,
        redo,
        canUndo: past.length > 0,
        canRedo: future.length > 0,
    };
}
