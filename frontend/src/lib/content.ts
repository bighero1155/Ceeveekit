import { parseDate } from '@/lib/dates';
import { BUILT_IN_SECTIONS, emptyContent, type ResumeContent, type SectionKey } from '@/types/resume';

type Raw = Record<string, unknown>;

const isObject = (v: unknown): v is Raw => typeof v === 'object' && v !== null && !Array.isArray(v);
const str = (v: unknown) => (typeof v === 'string' ? v : typeof v === 'number' ? String(v) : '');
const list = (v: unknown): Raw[] => (Array.isArray(v) ? v.filter(isObject) : []);

/** Fills every field of `template` from `raw`, as strings/booleans, ignoring unknown keys. */
function shape<T extends Record<string, unknown>>(raw: Raw, template: T): T {
    const out: Record<string, unknown> = {};
    for (const [key, fallback] of Object.entries(template)) {
        const value = raw[key];
        out[key] = typeof fallback === 'boolean' ? value === true : value === undefined || value === null ? fallback : str(value);
    }
    return out as T;
}

const DATE_FIELDS = ['start_date', 'end_date', 'date'];

function items<T extends Record<string, unknown>>(raw: unknown, template: T): T[] {
    return list(raw).map((item) => {
        const shaped = shape(item, template) as Record<string, unknown>;
        if (!shaped.id) shaped.id = Math.random().toString(36).slice(2, 10);
        for (const key of DATE_FIELDS) if (typeof shaped[key] === 'string') shaped[key] = parseDate(shaped[key] as string);
        return shaped as T;
    });
}

/**
 * Makes any stored resume content safe for the editor and templates:
 * - Laravel stores blank fields as null; these become "".
 * - Resumes saved before a field or section existed get it, empty.
 * - Hand-typed dates like "Jan 2022" become "2022-01" where possible.
 * - The section order lists every section exactly once.
 */
export function normalizeContent(input: unknown): ResumeContent {
    const raw = isObject(input) ? input : {};
    const base = emptyContent();
    const job = { id: '', position: '', company: '', location: '', start_date: '', end_date: '', current: false, description: '' };

    const content: ResumeContent = {
        personal: shape(isObject(raw.personal) ? raw.personal : {}, base.personal),
        experience: items(raw.experience, job),
        volunteering: items(raw.volunteering, job),
        education: items(raw.education, { id: '', school: '', degree: '', field: '', start_date: '', end_date: '', description: '' }),
        skills: items(raw.skills, { id: '', name: '', items: '' }),
        projects: items(raw.projects, { id: '', name: '', url: '', description: '' }),
        certifications: items(raw.certifications, { id: '', name: '', issuer: '', date: '', url: '' }),
        awards: items(raw.awards, { id: '', title: '', issuer: '', date: '', description: '' }),
        languages: items(raw.languages, { id: '', name: '', level: '' }),
        references: items(raw.references, { id: '', name: '', position: '', company: '', email: '', phone: '' }),
        custom: list(raw.custom).map((section) => ({
            id: str(section.id) || Math.random().toString(36).slice(2, 10),
            title: str(section.title),
            items: items(section.items, { id: '', title: '', subtitle: '', date: '', description: '' }),
        })),
        layout: base.layout,
    };

    // Section order: keep the saved order for sections that still exist,
    // then append any that are missing (new built-ins, new custom sections).
    const layout = isObject(raw.layout) ? raw.layout : {};
    const valid = new Set<string>([...BUILT_IN_SECTIONS, ...content.custom.map((s) => `custom:${s.id}`)]);
    const order = [...new Set((Array.isArray(layout.order) ? layout.order : []).map(str))].filter((k) => valid.has(k)) as SectionKey[];
    for (const key of valid) if (!order.includes(key as SectionKey)) order.push(key as SectionKey);

    const titles: ResumeContent['layout']['titles'] = {};
    if (isObject(layout.titles)) {
        for (const [key, title] of Object.entries(layout.titles)) if (valid.has(key) && str(title).trim()) titles[key as SectionKey] = str(title);
    }

    content.layout = {
        order,
        hidden: (Array.isArray(layout.hidden) ? layout.hidden.map(str) : []).filter((k) => valid.has(k)) as SectionKey[],
        titles,
    };

    return content;
}
