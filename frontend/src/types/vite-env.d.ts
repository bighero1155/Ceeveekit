/// <reference types="vite/client" />

interface ImportMetaEnv {
    /** Contact address shown on the Privacy and Terms pages (frontend/.env). */
    readonly VITE_CONTACT_EMAIL?: string;
    /** Cloudflare Turnstile site key (public). Empty turns the bot check off. */
    readonly VITE_TURNSTILE_SITE_KEY?: string;
}

interface ImportMeta {
    readonly env: ImportMetaEnv;
}
