import { normalize } from '@/hooks/use-resume';
import { api } from '@/lib/api';
import { type ResumeSummary } from '@/types/resume';
import { useEffect, useState } from 'react';

/** Starter text like "[Your job title]" isn't worth searching for. */
export const cleanField = (text: string) => (/^\s*\[.*\]\s*$/.test(text) ? '' : text.trim());

/**
 * The most recently edited resume, to fill in searches on Find jobs and
 * Training. undefined while loading, null when there is none.
 */
export function useLatestResume(): ResumeSummary | null | undefined {
    const [latest, setLatest] = useState<ResumeSummary | null | undefined>(undefined);

    useEffect(() => {
        const controller = new AbortController();
        api.get<ResumeSummary[]>('/resumes', controller.signal)
            // The API lists the most recently edited first.
            .then((list) => setLatest(list[0] ? normalize(list[0]) : null))
            .catch(() => !controller.signal.aborted && setLatest(null));
        return () => controller.abort();
    }, []);

    return latest;
}
