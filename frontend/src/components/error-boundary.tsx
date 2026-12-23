import { Button } from '@/components/ui/button';
import { AlertTriangle } from 'lucide-react';
import { Component, type ErrorInfo, type ReactNode } from 'react';

/**
 * Catches a crash while drawing a page, so the person sees what happened and
 * a way out instead of a blank screen. Saved work is on the server.
 */
export default class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
    state = { failed: false };

    static getDerivedStateFromError() {
        return { failed: true };
    }

    componentDidCatch(error: Error, info: ErrorInfo) {
        console.error(error, info.componentStack);
    }

    render() {
        if (!this.state.failed) return this.props.children;

        return (
            <div className="bg-background text-foreground flex min-h-screen items-center justify-center p-6">
                <div className="bg-card w-full max-w-md rounded-xl border p-6 text-center shadow-sm">
                    <div className="bg-destructive/15 text-destructive mx-auto mb-4 flex size-12 items-center justify-center rounded-full">
                        <AlertTriangle className="size-6" />
                    </div>
                    <h1 className="text-lg font-semibold">Something went wrong</h1>
                    <p className="text-muted-foreground mt-2 text-sm">
                        This page hit an unexpected error. Your saved resumes are safe. Reload to try again.
                    </p>
                    <div className="mt-6 flex justify-center gap-2">
                        <Button variant="outline" onClick={() => window.location.assign('/resumes')}>
                            My resumes
                        </Button>
                        <Button onClick={() => window.location.reload()}>Reload page</Button>
                    </div>
                </div>
            </div>
        );
    }
}
