import { api, ApiError } from '@/lib/api';
import { normalizeContent } from '@/lib/content';
import { type Resume } from '@/types/resume';
import { useEffect, useState } from 'react';

type State = { status: 'loading' } | { status: 'error'; message: string } | { status: 'ready'; resume: Resume };

/** Makes stored content safe for the editor and templates (see lib/content.ts). */
export function normalize<T extends Pick<Resume, 'content'> & { paper_size?: Resume['paper_size'] }>(resume: T): T {
    return { ...resume, paper_size: resume.paper_size ?? 'a4', content: normalizeContent(resume.content) };
}

/** Loads one resume by id from the API. */
export function useResume(id: string | undefined): State {
    const [state, setState] = useState<State>({ status: 'loading' });

    useEffect(() => {
        const controller = new AbortController();
        setState({ status: 'loading' });

        api.get<Resume>(`/resumes/${id}`, controller.signal)
            .then((resume) => setState({ status: 'ready', resume: normalize(resume) }))
            .catch((err) => {
                if (controller.signal.aborted) return;
                const message = err instanceof ApiError && [403, 404].includes(err.status) ? 'Resume not found.' : 'Could not load this resume.';
                setState({ status: 'error', message });
            });

        return () => controller.abort();
    }, [id]);

    return state;
}
