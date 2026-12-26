/**
 * Small fetch wrapper for the Laravel API.
 *
 * In development, Vite proxies /api to the backend (see vite.config.ts).
 * The auth token from Google sign-in is kept in localStorage and sent as a
 * Bearer token on every request.
 */

const TOKEN_KEY = 'auth_token';

export const tokenStore = {
    get: () => localStorage.getItem(TOKEN_KEY),
    set: (token: string) => localStorage.setItem(TOKEN_KEY, token),
    clear: () => localStorage.removeItem(TOKEN_KEY),
};

export type ValidationErrors = Record<string, string>;

export class ApiError extends Error {
    constructor(
        public status: number,
        message: string,
        /** Laravel validation errors, first message per field (422 only). */
        public errors: ValidationErrors = {},
    ) {
        super(message);
    }
}

/** Called when the API answers 401 (e.g. expired token). Set by AuthProvider. */
let onUnauthorized: (() => void) | null = null;
export const setUnauthorizedHandler = (handler: (() => void) | null) => (onUnauthorized = handler);

function authHeaders(): Record<string, string> {
    const token = tokenStore.get();
    return token ? { Authorization: `Bearer ${token}` } : {};
}

async function request<T>(method: string, path: string, body?: unknown, signal?: AbortSignal): Promise<T> {
    const headers: Record<string, string> = { Accept: 'application/json', ...authHeaders() };
    if (body !== undefined) headers['Content-Type'] = 'application/json';

    const response = await fetch(`/api${path}`, {
        method,
        headers,
        body: body === undefined ? undefined : JSON.stringify(body),
        signal,
    });

    if (response.status === 204) return undefined as T;

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
        if (response.status === 401) onUnauthorized?.();

        const errors: ValidationErrors = {};
        for (const [field, messages] of Object.entries((data.errors ?? {}) as Record<string, string[]>)) {
            errors[field] = messages[0];
        }
        throw new ApiError(response.status, data.message ?? response.statusText, errors);
    }

    return data as T;
}

export const api = {
    get: <T>(path: string, signal?: AbortSignal) => request<T>('GET', path, undefined, signal),
    post: <T>(path: string, body?: unknown) => request<T>('POST', path, body ?? {}),
    put: <T>(path: string, body: unknown) => request<T>('PUT', path, body),
    delete: <T = void>(path: string, body?: unknown) => request<T>('DELETE', path, body),
    /** A binary response (e.g. an image); null when the request fails. */
    blob: async (path: string): Promise<Blob | null> => {
        const response = await fetch(`/api${path}`, { headers: authHeaders() }).catch(() => null);
        return response?.ok ? response.blob() : null;
    },
};

/** The server's explanation when the account already has the most resumes it can keep, else null. */
export const resumeLimitMessage = (err: unknown) => (err instanceof ApiError && err.status === 409 ? err.message : null);

/** Turns a failed request into form errors: field errors, or one message under `form`. */
export function formErrors(err: unknown): ValidationErrors {
    if (!(err instanceof ApiError)) return { form: 'Could not reach the server. Is the backend running?' };
    return Object.keys(err.errors).length ? err.errors : { form: err.message };
}
