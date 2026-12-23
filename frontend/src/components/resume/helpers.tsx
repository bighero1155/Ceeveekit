import { inlineParts, textBlocks, toHref } from '@/lib/rich-text';
import { type ReactNode } from 'react';

/** One line with **bold** and links (see lib/rich-text.ts). */
export function InlineText({ text, linkColor }: { text: string; linkColor?: string }) {
    return (
        <>
            {inlineParts(text).map((part, i) =>
                part.href ? (
                    <a
                        key={i}
                        href={part.href}
                        target="_blank"
                        rel="noreferrer"
                        className="underline underline-offset-2"
                        style={{ color: linkColor }}
                    >
                        {part.text}
                    </a>
                ) : part.bold ? (
                    <strong key={i} className="font-semibold">
                        {part.text}
                    </strong>
                ) : (
                    <span key={i}>{part.text}</span>
                ),
            )}
        </>
    );
}

/** Free text as paragraphs and bullet lists. */
export function RichText({ text, className, linkColor }: { text: string; className?: string; linkColor?: string }) {
    const blocks = textBlocks(text);
    if (blocks.length === 0) return null;

    return (
        <div className={className}>
            {blocks.map((block, i) =>
                block.type === 'p' ? (
                    <p key={i}>
                        <InlineText text={block.text} linkColor={linkColor} />
                    </p>
                ) : (
                    <ul key={i} className="list-disc space-y-0.5 pl-5">
                        {block.items.map((item, j) => (
                            <li key={j}>
                                <InlineText text={item} linkColor={linkColor} />
                            </li>
                        ))}
                    </ul>
                ),
            )}
        </div>
    );
}

/** A contact detail: a link when it's an email or web address, plain text otherwise. */
export function ContactLink({ value, className }: { value: string; className?: string }) {
    const href = toHref(value);
    return href ? (
        <a href={href} target="_blank" rel="noreferrer" className={className}>
            {value}
        </a>
    ) : (
        <span className={className}>{value}</span>
    );
}

/** Contact details separated by `sep`, each one a link where it can be. */
export function ContactLine({ items, sep, className }: { items: string[]; sep: string; className?: string }) {
    return (
        <p className={className}>
            {items.map((item, i) => (
                <span key={item}>
                    {i > 0 && sep}
                    <ContactLink value={item} />
                </span>
            ))}
        </p>
    );
}

/** The accent colour made see-through, e.g. tint('#c2410c', 0.1) for a pale background. */
export function tint(hex: string, alpha: number): string {
    const n = parseInt(hex.replace('#', ''), 16);
    return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
}

/** "Label: a, b, c" or just "a, b, c" for groups without a label. */
export function GroupLine({
    label,
    items,
    sep = ': ',
    labelClass = 'font-semibold',
}: {
    label: string;
    items: string[];
    sep?: string;
    labelClass?: string;
}): ReactNode {
    return (
        <p>
            {label && (
                <span className={labelClass}>
                    {label}
                    {sep}
                </span>
            )}
            {items.join(', ')}
        </p>
    );
}
