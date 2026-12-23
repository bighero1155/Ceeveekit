import { ChevronDown } from 'lucide-react';
import { useState, type ReactNode } from 'react';

export default function SectionCard({
    title,
    description,
    badge,
    children,
    defaultOpen = true,
}: {
    title: string;
    description?: string;
    /** Small label next to the title, e.g. "Hidden". */
    badge?: string;
    children: ReactNode;
    defaultOpen?: boolean;
}) {
    const [open, setOpen] = useState(defaultOpen);

    return (
        // Clear outline and shadow so each section stands apart from the page;
        // the section being edited glows blue.
        <section className="bg-card rounded-xl border border-neutral-200 shadow-sm transition-[border-color,box-shadow] duration-200 focus-within:border-blue-500/70 focus-within:shadow-[0_0_0_3px_rgb(59_130_246/0.18),0_8px_24px_-8px_rgb(59_130_246/0.35)] hover:border-neutral-300 dark:border-neutral-800 dark:bg-neutral-900/70 dark:focus-within:border-blue-400/70 dark:focus-within:shadow-[0_0_0_3px_rgb(96_165_250/0.2),0_8px_28px_-8px_rgb(96_165_250/0.35)] dark:hover:border-neutral-700">
            <button
                type="button"
                onClick={() => setOpen(!open)}
                className={`flex w-full items-center justify-between gap-4 px-4 py-3 text-left focus-visible:outline-none ${open ? 'bg-muted/50 rounded-t-xl' : 'rounded-xl'}`}
                aria-expanded={open}
            >
                <span>
                    <span className="flex items-center gap-2 font-semibold">
                        {title}
                        {badge && <span className="bg-muted text-muted-foreground rounded px-1.5 py-0.5 text-xs font-medium">{badge}</span>}
                    </span>
                    {description && <span className="text-muted-foreground block text-sm">{description}</span>}
                </span>
                <ChevronDown className={`size-4 shrink-0 transition-transform ${open ? 'rotate-180' : ''}`} />
            </button>
            {open && <div className="space-y-4 border-t px-4 py-4">{children}</div>}
        </section>
    );
}
