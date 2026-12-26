import { useConfirm } from '@/components/confirm-dialog';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Bold, Link2, List } from 'lucide-react';
import { useId, useRef } from 'react';

/**
 * A description box with buttons for the formatting in lib/rich-text.ts:
 * **bold**, [link](https://…) and "- " bullet points. The marks stay visible
 * here and turn into real formatting on the resume.
 */
export function RichTextField({
    label,
    value,
    onChange,
    placeholder,
    error,
    className,
    rows = 5,
}: {
    label: string;
    value: string;
    onChange: (value: string) => void;
    placeholder?: string;
    error?: string;
    className?: string;
    rows?: number;
}) {
    const id = useId();
    const ref = useRef<HTMLTextAreaElement>(null);
    const { prompt } = useConfirm();

    /** Replaces the selection with `insert`, then selects [selStart, selEnd) of it. */
    const replace = (from: number, to: number, insert: string, selStart: number, selEnd: number) => {
        onChange(value.slice(0, from) + insert + value.slice(to));
        requestAnimationFrame(() => {
            ref.current?.focus();
            ref.current?.setSelectionRange(from + selStart, from + selEnd);
        });
    };

    const bold = () => {
        const el = ref.current;
        if (!el) return;
        const { selectionStart: s, selectionEnd: e } = el;
        const text = value.slice(s, e) || 'bold text';
        replace(s, e, `**${text}**`, 2, 2 + text.length);
    };

    const link = async () => {
        const el = ref.current;
        if (!el) return;
        const { selectionStart: s, selectionEnd: e } = el;
        const url = (
            await prompt({
                title: 'Add a link',
                description: s === e ? 'The link text will be inserted where your cursor is.' : 'The selected text will become a link.',
                label: 'Link address',
                type: 'url',
                defaultValue: 'https://',
                placeholder: 'https://example.com',
                confirmLabel: 'Add link',
            })
        )?.trim();
        if (!url || url === 'https://') return;
        const href = /^(https?:|mailto:)/i.test(url) ? url : `https://${url}`;
        const text = value.slice(s, e) || 'link text';
        replace(s, e, `[${text}](${href})`, 1, 1 + text.length);
    };

    const bullets = () => {
        const el = ref.current;
        if (!el) return;
        // Whole lines touched by the selection.
        const start = value.lastIndexOf('\n', el.selectionStart - 1) + 1;
        const endBreak = value.indexOf('\n', el.selectionEnd);
        const end = endBreak === -1 ? value.length : endBreak;
        const lines = value.slice(start, end).split('\n');
        const allBullets = lines.every((l) => /^\s*[-•*]\s/.test(l) || !l.trim());
        const next = lines.map((l) => (allBullets ? l.replace(/^\s*[-•*]\s/, '') : l.trim() ? `- ${l.replace(/^\s*[-•*]\s?/, '')}` : l)).join('\n');
        replace(start, end, next, 0, next.length);
    };

    return (
        <div className={`grid gap-1.5 ${className ?? ''}`}>
            <div className="flex items-center justify-between gap-2">
                <Label htmlFor={id}>{label}</Label>
                <div className="flex gap-0.5" role="toolbar" aria-label={`${label} formatting`}>
                    <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="size-7 pointer-coarse:size-9"
                        onClick={bold}
                        title="Bold (wraps the selection in **)"
                    >
                        <Bold className="size-3.5" />
                    </Button>
                    <Button type="button" variant="ghost" size="icon" className="size-7 pointer-coarse:size-9" onClick={link} title="Link">
                        <Link2 className="size-3.5" />
                    </Button>
                    <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="size-7 pointer-coarse:size-9"
                        onClick={bullets}
                        title="Bullet points"
                    >
                        <List className="size-3.5" />
                    </Button>
                </div>
            </div>
            <Textarea ref={ref} id={id} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} rows={rows} />
            <p className="text-muted-foreground text-xs">“- ” starts a bullet, **text** is bold, and web addresses become links.</p>
            <InputError message={error} />
        </div>
    );
}
