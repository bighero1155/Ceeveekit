import { type Resume } from '@/types/resume';
import { useRef, useState } from 'react';

export type ResumeForm = Pick<Resume, 'title' | 'template' | 'accent_color' | 'paper_size' | 'content'>;

/** Changes closer together than this undo as one step (e.g. typing a word). */
const UNDO_GROUP_MS = 1000;
const UNDO_LIMIT = 100;

/** The resume being edited, with undo and redo. Saving it is up to the caller. */
export function useResumeForm(initial: ResumeForm | (() => ResumeForm)) {
    const [data, setDataState] = useState<ResumeForm>(initial);
    /** Always the latest data, for code that runs outside a render. */
    const dataRef = useRef(data);
    dataRef.current = data;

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

    return { data, dataRef, setData, replaceData, undo, redo, canUndo: past.length > 0, canRedo: future.length > 0 };
}

export type ResumeFormState = ReturnType<typeof useResumeForm>;
