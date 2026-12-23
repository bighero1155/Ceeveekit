// The app's font, bundled with the app (the PDF uses the same files, see pdf/shared.tsx).
import '@fontsource/instrument-sans/latin-400.css';
import '@fontsource/instrument-sans/latin-500.css';
import '@fontsource/instrument-sans/latin-600.css';
import '@fontsource/instrument-sans/latin-700.css';
import './app.css';

import App from '@/App';
import { ConfirmProvider } from '@/components/confirm-dialog';
import ErrorBoundary from '@/components/error-boundary';
import { initializeTheme } from '@/hooks/use-appearance';
import { AuthProvider } from '@/lib/auth';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';

initializeTheme();

createRoot(document.getElementById('root')!).render(
    <StrictMode>
        <ErrorBoundary>
            <BrowserRouter>
                <AuthProvider>
                    <ConfirmProvider>
                        <App />
                    </ConfirmProvider>
                </AuthProvider>
            </BrowserRouter>
        </ErrorBoundary>
    </StrictMode>,
);
