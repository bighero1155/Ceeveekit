import { clearAllDrafts } from '@/lib/drafts';
import { clearGuestResume, newGuestResume, readGuestResume, writeGuestResume } from '@/lib/guest-resume';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

/** Enough of localStorage and sessionStorage for these tests, including Object.keys(). */
function fakeStorage(): Storage {
    const store = {} as Record<string, unknown>;
    const method = (name: string, value: unknown) => Object.defineProperty(store, name, { value, enumerable: false });
    method('getItem', (k: string) => store[k] ?? null);
    method('setItem', (k: string, v: string) => (store[k] = v));
    method('removeItem', (k: string) => delete store[k]);
    return store as unknown as Storage;
}

beforeEach(() => {
    vi.stubGlobal('localStorage', fakeStorage());
    vi.stubGlobal('sessionStorage', fakeStorage());
});
afterEach(() => vi.unstubAllGlobals());

describe('guest resume', () => {
    it('comes back as it was left', () => {
        const resume = newGuestResume({ title: 'Mine', template: 'modern', paper_size: 'legal' });
        resume.content.personal.full_name = 'Jane Doe';

        expect(writeGuestResume(resume)).toBe(true);
        expect(readGuestResume()).toEqual(resume);
    });

    it('is gone after it is saved, or after logging out', () => {
        writeGuestResume(newGuestResume());
        clearGuestResume();
        expect(readGuestResume()).toBeNull();

        writeGuestResume(newGuestResume());
        clearAllDrafts();
        expect(readGuestResume()).toBeNull();
    });

    it('does not outlive the tab', () => {
        writeGuestResume(newGuestResume());
        expect(Object.keys(localStorage)).toEqual([]);
    });

    it('says so when the browser will not store it', () => {
        vi.stubGlobal('sessionStorage', {
            setItem: () => {
                throw new Error('QuotaExceededError');
            },
        });
        expect(writeGuestResume(newGuestResume())).toBe(false);
    });
});
