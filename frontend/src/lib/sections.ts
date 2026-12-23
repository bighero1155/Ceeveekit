import { dateRange, formatDate } from '@/lib/dates';
import { type BuiltInSection, type ResumeContent, type SectionKey } from '@/types/resume';

/**
 * Turns resume content into the list of sections a template draws, already
 * in the user's order, without hidden or empty ones. Templates only decide
 * how each kind of section looks; which sections exist, their order and
 * their headings live here, so all templates (screen, PDF, Word) agree.
 */

/** One item in a list section, whatever section it came from. */
export type Entry = {
    id: string;
    title: string;
    /** Company, school + degree, issuer... */
    subtitle: string;
    dates: string;
    location: string;
    url: string;
    /** Free text: paragraphs, "-" bullets, **bold** and links. */
    description: string;
};

/** A labelled list of short items, e.g. "Tools: Figma, Photoshop". */
export type Group = { id: string; label: string; items: string[] };

export type Section =
    | { key: SectionKey; kind: 'text'; title: string; text: string }
    | { key: SectionKey; kind: 'entries'; title: string; entries: Entry[] }
    | { key: SectionKey; kind: 'groups'; title: string; groups: Group[] };

export const defaultTitles: Record<BuiltInSection, string> = {
    summary: 'Summary',
    experience: 'Experience',
    education: 'Education',
    skills: 'Skills',
    projects: 'Projects',
    certifications: 'Certifications',
    awards: 'Awards',
    languages: 'Languages',
    volunteering: 'Volunteering',
    references: 'References',
};

const entry = (e: Partial<Entry> & { id: string }): Entry => ({ title: '', subtitle: '', dates: '', location: '', url: '', description: '', ...e });
const filled = (e: Entry) => Boolean(e.title || e.subtitle || e.dates || e.description.trim());
const join = (parts: string[], sep: string) =>
    parts
        .map((p) => p.trim())
        .filter(Boolean)
        .join(sep);

/** "Figma, Photoshop; Illustrator" -> ['Figma', 'Photoshop', 'Illustrator'] */
export function splitList(items: string): string[] {
    return items
        .split(/[,;\n]/)
        .map((s) => s.trim())
        .filter(Boolean);
}

function build(content: ResumeContent, key: SectionKey, title: string): Section | null {
    switch (key) {
        case 'summary':
            return content.personal.summary.trim() ? { key, kind: 'text', title, text: content.personal.summary } : null;
        case 'experience':
        case 'volunteering':
            return entries(
                key,
                title,
                content[key].map((j) =>
                    entry({
                        id: j.id,
                        title: j.position,
                        subtitle: j.company,
                        location: j.location,
                        dates: dateRange(j.start_date, j.end_date, j.current),
                        description: j.description,
                    }),
                ),
            );
        case 'education':
            return entries(
                key,
                title,
                content.education.map((e) =>
                    entry({
                        id: e.id,
                        title: e.school,
                        subtitle: join([e.degree, e.field], ', '),
                        dates: dateRange(e.start_date, e.end_date),
                        description: e.description,
                    }),
                ),
            );
        case 'projects':
            return entries(
                key,
                title,
                content.projects.map((p) => entry({ id: p.id, title: p.name, url: p.url, description: p.description })),
            );
        case 'certifications':
            return entries(
                key,
                title,
                content.certifications.map((c) => entry({ id: c.id, title: c.name, subtitle: c.issuer, dates: formatDate(c.date), url: c.url })),
            );
        case 'awards':
            return entries(
                key,
                title,
                content.awards.map((a) =>
                    entry({ id: a.id, title: a.title, subtitle: a.issuer, dates: formatDate(a.date), description: a.description }),
                ),
            );
        case 'references':
            return entries(
                key,
                title,
                content.references.map((r) =>
                    entry({ id: r.id, title: r.name, subtitle: join([r.position, r.company], ', '), description: join([r.email, r.phone], '  ·  ') }),
                ),
            );
        case 'skills': {
            const groups = content.skills
                .map((s) => ({ id: s.id, label: s.name.trim(), items: splitList(s.items) }))
                .filter((g) => g.items.length > 0);
            return groups.length ? { key, kind: 'groups', title, groups } : null;
        }
        case 'languages': {
            const items = content.languages.filter((l) => l.name.trim()).map((l) => join([l.name, l.level ? `(${l.level.trim()})` : ''], ' '));
            return items.length ? { key, kind: 'groups', title, groups: [{ id: 'languages', label: '', items }] } : null;
        }
        default: {
            const custom = content.custom.find((s) => `custom:${s.id}` === key);
            if (!custom) return null;
            return entries(
                key,
                title,
                custom.items.map((i) =>
                    entry({ id: i.id, title: i.title, subtitle: i.subtitle, dates: formatDate(i.date), description: i.description }),
                ),
            );
        }
    }
}

function entries(key: SectionKey, title: string, list: Entry[]): Section | null {
    const kept = list.filter(filled);
    return kept.length ? { key, kind: 'entries', title, entries: kept } : null;
}

/** The heading the user sees for a section (renamed, custom, or the template's default). */
export function sectionTitle(content: ResumeContent, key: SectionKey, templateTitles: Partial<Record<BuiltInSection, string>> = {}): string {
    const renamed = content.layout.titles[key]?.trim();
    if (renamed) return renamed;
    if (key.startsWith('custom:')) return content.custom.find((s) => `custom:${s.id}` === key)?.title.trim() || 'Untitled section';
    return templateTitles[key as BuiltInSection] ?? defaultTitles[key as BuiltInSection];
}

/**
 * The visible, non-empty sections in order. `templateTitles` lets a template
 * use its own wording (e.g. "Work Experience") unless the user renamed it.
 */
export function buildSections(content: ResumeContent, templateTitles: Partial<Record<BuiltInSection, string>> = {}): Section[] {
    const hidden = new Set(content.layout.hidden);
    return content.layout.order
        .filter((key) => !hidden.has(key))
        .map((key) => build(content, key, sectionTitle(content, key, templateTitles)))
        .filter((s): s is Section => s !== null);
}

/** Splits sections between a main column and a sidebar (two-column templates). */
export function splitColumns(sections: Section[], sidebar: SectionKey[]): { main: Section[]; side: Section[] } {
    return { main: sections.filter((s) => !sidebar.includes(s.key)), side: sections.filter((s) => sidebar.includes(s.key)) };
}

/** Contact details in display order. */
export function contactItems(p: ResumeContent['personal']): string[] {
    return [p.email, p.phone, p.location, p.website, p.linkedin].map((s) => s.trim()).filter(Boolean);
}
