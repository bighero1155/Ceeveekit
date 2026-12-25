import { useState } from 'react';

/** Shown after a resume was made from an uploaded file, until dismissed. */
export default function ImportedNotice({ fileName }: { fileName: string }) {
    const [open, setOpen] = useState(true);
    if (!open) return null;

    return (
        <div
            role="status"
            className="flex items-start justify-between gap-3 rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900 dark:border-amber-700 dark:bg-amber-950 dark:text-amber-100"
        >
            <p>
                Imported from <strong>{fileName}</strong>. Every resume is laid out differently, so go through each section and fix anything that
                landed in the wrong place. Text that couldn&apos;t be placed is under &quot;Other&quot;.
            </p>
            <button type="button" onClick={() => setOpen(false)} className="shrink-0 underline underline-offset-4">
                Got it
            </button>
        </div>
    );
}
