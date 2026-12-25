import { clearAllDrafts } from '@/lib/drafts';
import { clearGuestResume, newGuestResume, readGuestResume, writeGuestResume } from '@/lib/guest-resume';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

/** Enough of localStorage for these tests, including Object.keys(localStorage). */
function fakeStorage(): Storage {
    const store = {} as Record<string, unknown>;
    const method = (name: string, value: unknown) => Object.defineProperty(store, name, { value, enumerable: false });
    method('getItem', (k: string) => store[k] ?? null);
    method('setItem', (k: string, v: string) => (store[k] = v));
    method('removeItem', (k: string) => delete store[k]);
    return store as unknown as Storage;
}

describe('guest resume', () => {
    beforeEach(() => vi.stubGlobal('localStorage', fakeStorage()));
    afterEach(() => {
        vi.useRealTimers();
        vi.unstubAllGlobals();
    });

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

    it('is dropped after 30 days', () => {
        vi.useFakeTimers();
        writeGuestResume(newGuestResume());
        vi.advanceTimersByTime(31 * 24 * 60 * 60 * 1000);
        expect(readGuestResume()).toBeNull();
    });

    it('says so when the browser will not store it', () => {
        vi.stubGlobal('localStorage', {
            setItem: () => {
                throw new Error('QuotaExceededError');
            },
        });
        expect(writeGuestResume(newGuestResume())).toBe(false);
    });
});
