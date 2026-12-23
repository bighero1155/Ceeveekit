import { buildSections } from '@/lib/sections';
import { type BuiltInSection, type ResumeContent } from '@/types/resume';

/** Something worth fixing before the resume goes out. */
export type Issue = { id: string; message: string; detail?: string };

/** "[Company name]" style hints left over from the example text (links like [x](url) don't count). */
const PLACEHOLDER = /\[[^\]\n]+\](?!\()/g;

/**
 * Looks for common mistakes. Only what will actually appear on the resume is
 * checked: hidden sections are ignored. `pages` is the measured length of the
 * on-screen sheet, when known.
 */
export function checkResume(content: ResumeContent, pages?: number, templateTitles: Partial<Record<BuiltInSection, string>> = {}): Issue[] {
    const issues: Issue[] = [];
    const { personal } = content;
    const sections = buildSections(content, templateTitles);
    const visible = new Set(sections.map((s) => s.key));

    if (!personal.full_name.trim()) issues.push({ id: 'name', message: 'Your name is empty.' });
    if (!personal.email.trim()) issues.push({ id: 'email', message: 'There is no email address, so employers can’t reach you.' });
    if (!content.layout.hidden.includes('summary') && !visible.has('summary')) {
        issues.push({ id: 'summary', message: 'The summary is empty.', detail: 'Add two or three sentences, or hide the section.' });
    }

    // Leftover [placeholders], grouped by section.
    const found = new Map<string, string[]>();
    const scan = (where: string, ...texts: string[]) => {
        for (const text of texts) {
            for (const m of text.matchAll(PLACEHOLDER)) found.set(where, [...(found.get(where) ?? []), m[0]]);
        }
    };
    scan(
        'Personal details',
        personal.full_name,
        personal.headline,
        personal.email,
        personal.phone,
        personal.location,
        personal.website,
        personal.linkedin,
    );
    for (const section of sections) {
        if (section.kind === 'text') scan(section.title, section.text);
        if (section.kind === 'entries') {
            for (const e of section.entries) scan(section.title, e.title, e.subtitle, e.dates, e.location, e.url, e.description);
        }
        if (section.kind === 'groups') {
            // Joined back up: a hint like "[Excel, Canva]" spans several items.
            for (const g of section.groups) scan(section.title, g.label, g.items.join(', '));
        }
    }
    for (const [where, hints] of found) {
        const unique = [...new Set(hints)];
        issues.push({
            id: `placeholder-${where}`,
            message: `${where}: example text still to replace`,
            detail: unique.slice(0, 4).join(', ') + (unique.length > 4 ? ` and ${unique.length - 4} more` : ''),
        });
    }

    // Jobs without dates look unfinished.
    const undated = [...content.experience, ...content.volunteering].filter((j) => (j.position.trim() || j.company.trim()) && !j.start_date.trim());
    const hiddenJobs = content.layout.hidden.includes('experience') && content.layout.hidden.includes('volunteering');
    if (undated.length && !hiddenJobs) {
        issues.push({
            id: 'dates',
            message: undated.length === 1 ? 'One position has no start date.' : `${undated.length} positions have no start date.`,
            detail: undated.map((j) => j.position || j.company).join(', '),
        });
    }

    if (pages && pages > 1) {
        issues.push({
            id: 'pages',
            message: `Your resume runs onto ${pages} pages.`,
            detail: 'One page is best unless you have many years of experience. Try shortening descriptions or hiding a section.',
        });
    }

    return issues;
}
