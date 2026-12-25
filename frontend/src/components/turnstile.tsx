import { useEffect, useRef, useState } from 'react';

/** Without a site key (frontend/.env) the widget is off, and so is the wait for it. */
export const TURNSTILE_SITE_KEY = import.meta.env.VITE_TURNSTILE_SITE_KEY?.trim();

type TurnstileApi = {
    render: (container: HTMLElement, options: Record<string, unknown>) => string | undefined;
    reset: (widgetId: string) => void;
    remove: (widgetId: string) => void;
};

declare global {
    interface Window {
        turnstile?: TurnstileApi;
    }
}

const SCRIPT_URL = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
let loading: Promise<TurnstileApi> | null = null;

/** Loads Cloudflare's script once, and only on pages that show the widget. */
function loadTurnstile(): Promise<TurnstileApi> {
    loading ??= new Promise<TurnstileApi>((resolve, reject) => {
        const script = document.createElement('script');
        const fail = () => {
            // Let a later visit to the page try again.
            loading = null;
            script.remove();
            reject(new Error('Turnstile did not load'));
        };
        script.src = SCRIPT_URL;
        script.async = true;
        script.onload = () => (window.turnstile ? resolve(window.turnstile) : fail());
        script.onerror = fail;
        document.head.appendChild(script);
    });
    return loading;
}

/**
 * Cloudflare Turnstile, the "are you human" check. Put it inside a <form>: it
 * adds a hidden `cf-turnstile-response` field, which the backend verifies.
 */
export default function Turnstile({ siteKey, onReady }: { siteKey: string; onReady: (ready: boolean) => void }) {
    const container = useRef<HTMLDivElement>(null);
    const [failed, setFailed] = useState(false);

    useEffect(() => {
        let cancelled = false;
        let api: TurnstileApi | undefined;
        let widgetId: string | undefined;

        loadTurnstile()
            .then((turnstile) => {
                if (cancelled || !container.current) return;
                api = turnstile;
                widgetId = turnstile.render(container.current, {
                    sitekey: siteKey,
                    size: 'flexible',
                    theme: document.documentElement.classList.contains('dark') ? 'dark' : 'light',
                    callback: () => {
                        setFailed(false);
                        onReady(true);
                    },
                    // Turnstile gets a new token by itself after this.
                    'expired-callback': () => onReady(false),
                    'error-callback': () => {
                        setFailed(true);
                        onReady(false);
                    },
                });
            })
            .catch(() => {
                if (!cancelled) setFailed(true);
            });

        // Coming back from Google with the Back button can restore this page
        // as it was, with a token that has already been used.
        const onPageShow = (event: PageTransitionEvent) => {
            if (!event.persisted || !api || !widgetId) return;
            onReady(false);
            api.reset(widgetId);
        };
        window.addEventListener('pageshow', onPageShow);

        return () => {
            cancelled = true;
            window.removeEventListener('pageshow', onPageShow);
            if (api && widgetId) api.remove(widgetId);
        };
    }, [siteKey, onReady]);

    return (
        <div className="grid gap-2">
            <div ref={container} />
            {failed && (
                <p role="alert" className="text-destructive text-center text-sm">
                    The security check could not finish. Turn off any ad blocker for this site, then reload the page.
                </p>
            )}
        </div>
    );
}
