/// <reference types="vite/client" />

interface ImportMetaEnv {
    /** Contact address shown on the Privacy and Terms pages (frontend/.env). */
    readonly VITE_CONTACT_EMAIL?: string;
}

interface ImportMeta {
    readonly env: ImportMetaEnv;
}
