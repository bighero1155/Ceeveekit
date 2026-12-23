/**
 * The little formatting language used in descriptions, shared by the screen,
 * PDF and Word versions so they all read text the same way:
 *
 *   - a line starting with "-", "*" or "•" is a bullet point
 *   - **text** is bold
 *   - [label](https://example.com) is a link with a label
 *   - https://… and www.… addresses become links by themselves
 *
 * Square brackets without "(url)" after them are left alone: the example
 * text uses them for "[replace me]" hints.
 */

export type TextBlock = { type: 'p'; text: string } | { type: 'ul'; items: string[] };

export function textBlocks(text: string): TextBlock[] {
    const blocks: TextBlock[] = [];
    for (const raw of text.split('\n')) {
        const line = raw.trim();
        if (!line) continue;
        const bullet = line.match(/^[-*•]\s+(.*)$/) ?? line.match(/^[-•](.*)$/);
        if (bullet) {
            const last = blocks[blocks.length - 1];
            if (last?.type === 'ul') last.items.push(bullet[1].trim());
            else blocks.push({ type: 'ul', items: [bullet[1].trim()] });
        } else {
            blocks.push({ type: 'p', text: line });
        }
    }
    return blocks;
}

export type Inline = { text: string; bold?: boolean; href?: string };

const TOKEN = /\*\*(.+?)\*\*|\[([^\]\n]+)\]\(([^\s)]+)\)|((?:https?:\/\/|www\.)[^\s<>()]+[^\s<>().,;:!?'"])/g;

/** Splits one line into plain, bold and link pieces. */
export function inlineParts(line: string): Inline[] {
    const parts: Inline[] = [];
    let last = 0;
    for (const m of line.matchAll(TOKEN)) {
        if (m.index > last) parts.push({ text: line.slice(last, m.index) });
        if (m[1] !== undefined) parts.push({ text: m[1], bold: true });
        else if (m[2] !== undefined) {
            // [label](address): the address may be typed without https://.
            const href = /^mailto:\S+$/i.test(m[3]) ? m[3] : toHref(m[3]);
            parts.push(href ? { text: m[2], href } : { text: m[0] });
        } else parts.push({ text: m[4], href: toHref(m[4]) ?? m[4] });
        last = m.index + m[0].length;
    }
    if (last < line.length) parts.push({ text: line.slice(last) });
    return parts;
}

/**
 * A link for a contact detail, or null: emails get mailto:, web addresses
 * get https:// when typed without it. Phone numbers and places stay text.
 */
export function toHref(value: string): string | null {
    const v = value.trim();
    if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) return `mailto:${v}`;
    if (/^https?:\/\/\S+$/i.test(v)) return v;
    if (/^(www\.)?[a-z0-9-]+(\.[a-z0-9-]+)+(\/\S*)?$/i.test(v) && !/^\d/.test(v)) return `https://${v}`;
    return null;
}

/** The text without formatting marks, e.g. for checks and Word fallbacks. */
export function plainText(line: string): string {
    return inlineParts(line)
        .map((p) => p.text)
        .join('');
}
