import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import { AlertTriangle, HelpCircle, Link2, type LucideIcon } from 'lucide-react';
import { createContext, useCallback, useContext, useRef, useState, type FormEvent, type ReactNode } from 'react';

type Tone = 'default' | 'destructive';

export interface ConfirmOptions {
    title: string;
    description?: ReactNode;
    confirmLabel?: string;
    cancelLabel?: string;
    tone?: Tone;
    icon?: LucideIcon;
}

export interface PromptOptions extends Omit<ConfirmOptions, 'tone'> {
    label?: string;
    defaultValue?: string;
    placeholder?: string;
    type?: 'text' | 'url' | 'email';
}

type Request =
    | { kind: 'confirm'; options: ConfirmOptions; resolve: (ok: boolean) => void }
    | { kind: 'prompt'; options: PromptOptions; resolve: (value: string | null) => void };

interface DialogApi {
    /** Resolves to true when the person confirms, false when they cancel or dismiss. */
    confirm: (options: ConfirmOptions) => Promise<boolean>;
    /** Resolves to the entered text, or null when cancelled. */
    prompt: (options: PromptOptions) => Promise<string | null>;
}

const DialogContext = createContext<DialogApi | null>(null);

/** Styled replacement for window.confirm / window.prompt. Use via useConfirm(). */
export function ConfirmProvider({ children }: { children: ReactNode }) {
    const [request, setRequest] = useState<Request | null>(null);
    const [open, setOpen] = useState(false);
    const [value, setValue] = useState('');
    const settled = useRef(false);

    const show = useCallback((next: Request) => {
        settled.current = false;
        setRequest(next);
        setValue(next.kind === 'prompt' ? (next.options.defaultValue ?? '') : '');
        // Wait a frame so a closing dropdown menu can hand back focus first.
        requestAnimationFrame(() => setOpen(true));
    }, []);

    const api = useRef<DialogApi>({
        confirm: (options) => new Promise((resolve) => show({ kind: 'confirm', options, resolve })),
        prompt: (options) => new Promise((resolve) => show({ kind: 'prompt', options, resolve })),
    }).current;

    const finish = (ok: boolean) => {
        if (!request || settled.current) return;
        settled.current = true;
        if (request.kind === 'confirm') request.resolve(ok);
        else request.resolve(ok ? value : null);
        setOpen(false);
    };

    const submit = (e: FormEvent) => {
        e.preventDefault();
        finish(true);
    };

    const options = request?.options;
    const tone: Tone = request?.kind === 'confirm' ? (request.options.tone ?? 'default') : 'default';
    const destructive = tone === 'destructive';
    const Icon = options?.icon ?? (request?.kind === 'prompt' ? Link2 : destructive ? AlertTriangle : HelpCircle);

    return (
        <DialogContext.Provider value={api}>
            {children}
            <DialogPrimitive.Root open={open} onOpenChange={(o) => !o && finish(false)}>
                <DialogPrimitive.Portal>
                    <DialogPrimitive.Overlay className="data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 fixed inset-0 z-50 bg-black/60 backdrop-blur-[2px]" />
                    <DialogPrimitive.Content
                        role="alertdialog"
                        onAnimationEnd={() => !open && setRequest(null)}
                        className="bg-card text-card-foreground data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 data-[state=open]:slide-in-from-top-2 fixed top-1/2 left-1/2 z-50 w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-xl border shadow-2xl duration-200 focus:outline-none"
                    >
                        {options && (
                            <form onSubmit={submit} noValidate>
                                <div className="flex gap-4 p-6">
                                    <div
                                        className={cn(
                                            'flex size-10 shrink-0 items-center justify-center rounded-full',
                                            destructive ? 'bg-destructive/15 text-destructive' : 'bg-muted text-foreground',
                                        )}
                                    >
                                        <Icon className="size-5" />
                                    </div>
                                    <div className="min-w-0 flex-1 space-y-2 pt-0.5">
                                        <DialogPrimitive.Title className="text-base leading-tight font-semibold">
                                            {options.title}
                                        </DialogPrimitive.Title>
                                        {options.description ? (
                                            <DialogPrimitive.Description className="text-muted-foreground text-sm leading-relaxed break-words">
                                                {options.description}
                                            </DialogPrimitive.Description>
                                        ) : (
                                            <DialogPrimitive.Description className="sr-only">{options.title}</DialogPrimitive.Description>
                                        )}
                                        {request?.kind === 'prompt' && (
                                            <div className="grid gap-1.5 pt-2">
                                                {request.options.label && (
                                                    <label htmlFor="confirm-dialog-input" className="text-sm font-medium">
                                                        {request.options.label}
                                                    </label>
                                                )}
                                                <Input
                                                    id="confirm-dialog-input"
                                                    type={request.options.type ?? 'text'}
                                                    autoFocus
                                                    autoComplete="off"
                                                    placeholder={request.options.placeholder}
                                                    value={value}
                                                    onChange={(e) => setValue(e.target.value)}
                                                    onFocus={(e) => e.target.select()}
                                                />
                                            </div>
                                        )}
                                    </div>
                                </div>
                                <div className="bg-muted/50 flex flex-col-reverse gap-2 border-t px-6 py-4 sm:flex-row sm:justify-end">
                                    <Button type="button" variant="outline" onClick={() => finish(false)}>
                                        {options.cancelLabel ?? 'Cancel'}
                                    </Button>
                                    <Button
                                        type="submit"
                                        variant={destructive ? 'destructive' : 'default'}
                                        // Destructive actions start focused on Cancel; others on the main button.
                                        autoFocus={request?.kind === 'confirm' && !destructive}
                                    >
                                        {options.confirmLabel ?? (request?.kind === 'prompt' ? 'Save' : 'Confirm')}
                                    </Button>
                                </div>
                            </form>
                        )}
                    </DialogPrimitive.Content>
                </DialogPrimitive.Portal>
            </DialogPrimitive.Root>
        </DialogContext.Provider>
    );
}

export function useConfirm(): DialogApi {
    const ctx = useContext(DialogContext);
    if (!ctx) throw new Error('useConfirm must be used inside <ConfirmProvider>');
    return ctx;
}
