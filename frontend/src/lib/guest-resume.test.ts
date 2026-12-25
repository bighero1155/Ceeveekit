import { clearAllDrafts } from '@/lib/drafts';
import { FREE_DOWNLOADS, guestLimits } from '@/lib/guest-limits';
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

describe('guest limits', () => {
    it('allows one resume', () => {
        expect(guestLimits.canCreate()).toBe(true);
        guestLimits.countResume();
        expect(guestLimits.canCreate()).toBe(false);
    });

    it('allows a few downloads, counted apart from resumes', () => {
        guestLimits.countResume();
        for (let left = FREE_DOWNLOADS; left > 0; left--) {
            expect(guestLimits.downloadsLeft()).toBe(left);
            guestLimits.countDownload();
        }
        expect(guestLimits.downloadsLeft()).toBe(0);
        expect(guestLimits.canCreate()).toBe(false);
    });

    it('survives damaged data', () => {
        localStorage.setItem('guest-usage', 'nonsense');
        expect(guestLimits.downloadsLeft()).toBe(FREE_DOWNLOADS);
    });
});
