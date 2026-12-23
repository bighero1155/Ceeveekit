/// <reference types="vitest/config" />
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath, URL } from 'node:url';
import { defineConfig, loadEnv } from 'vite';

export default defineConfig(({ mode }) => {
    const env = loadEnv(mode, process.cwd(), '');

    return {
        plugins: [react(), tailwindcss()],
        resolve: {
            alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
        },
        server: {
            port: 5173,
            // Forward /api requests to the Laravel backend, so the browser
            // only ever talks to one origin (no CORS setup needed).
            proxy: {
                '/api': { target: env.BACKEND_URL || 'http://127.0.0.1:8000', changeOrigin: true },
            },
        },
        // `npm test`: unit tests next to the code they test (*.test.ts).
        test: {
            environment: 'node',
            include: ['src/**/*.test.ts'],
        },
    };
});
