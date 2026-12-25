import { useEffect } from 'react';

/** While `active`, the browser asks before closing the tab or leaving the site. */
export function useLeaveWarning(active: boolean) {
    useEffect(() => {
        if (!active) return;
        const handler = (e: BeforeUnloadEvent) => e.preventDefault();
        window.addEventListener('beforeunload', handler);
        return () => window.removeEventListener('beforeunload', handler);
    }, [active]);
}
