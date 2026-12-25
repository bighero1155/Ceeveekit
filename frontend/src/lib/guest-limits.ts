/**
 * What someone can do before signing in: make one resume, and download or
 * print it a few times. Counted in this browser only. It is a nudge to sign
 * in, not a lock: clearing the site's data starts the count again.
 */
export const FREE_DOWNLOADS = 3;

const KEY = 'guest-usage';

type Usage = { resumes: number; downloads: number };

function read(): Usage {
    try {
        const raw = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<Usage> | null;
        return { resumes: Number(raw?.resumes) || 0, downloads: Number(raw?.downloads) || 0 };
    } catch {
        return { resumes: 0, downloads: 0 };
    }
}

function write(usage: Usage) {
    try {
        localStorage.setItem(KEY, JSON.stringify(usage));
    } catch {
        // Storage blocked: nothing to count with.
    }
}

export const guestLimits = {
    canCreate: () => read().resumes < 1,
    countResume: () => write({ ...read(), resumes: read().resumes + 1 }),
    downloadsLeft: () => Math.max(0, FREE_DOWNLOADS - read().downloads),
    countDownload: () => write({ ...read(), downloads: read().downloads + 1 }),
};
