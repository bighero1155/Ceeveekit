import { parseDate } from '@/lib/dates';
import {
    emptyContent,
    emptyCustomItem,
    emptyItem,
    newId,
    type BuiltInSection,
    type CustomSection,
    type EducationItem,
    type ExperienceItem,
    type ResumeContent,
} from '@/types/resume';

/*
 * Turns the plain text of an existing resume (one string per line) into
 * resume content. Resumes come in every shape, so this is a best guess:
 * headings it knows start sections, date lines start entries, and anything
 * it can't place goes into an "Other" section instead of being dropped.
 */

const HEADINGS: Record<BuiltInSection, string[]> = {
    summary: [
        'summary',
        'professional summary',
        'career summary',
        'profile',
        'professional profile',
        'about',
        'about me',
        'objective',
        'career objective',
        'personal statement',
    ],
    experience: [
        'experience',
        'work experience',
        'professional experience',
        'relevant experience',
        'employment',
        'employment history',
        'work history',
        'career history',
        'experience and activities',
        'experience & activities',
    ],
    education: [
        'education',
        'educational background',
        'academic background',
        'education and training',
        'academic qualifications',
        'educational attainment',
    ],
    skills: [
        'skills',
        'technical skills',
        'key skills',
        'core skills',
        'core competencies',
        'competencies',
        'skills and abilities',
        'skills & abilities',
        'tools',
        'skills and tools',
    ],
    projects: ['projects', 'personal projects', 'selected projects', 'key projects', 'academic projects', 'selected work', 'portfolio'],
    certifications: [
        'certifications',
        'certification',
        'certificates',
        'licenses',
        'licenses and certifications',
        'licenses & certifications',
        'certifications and licenses',
        'trainings',
        'training',
        'trainings and seminars',
        'courses',
    ],
    awards: [
        'awards',
        'honors',
        'honours',
        'awards and honors',
        'awards & honors',
        'honors and awards',
        'honors & awards',
        'achievements',
        'awards and achievements',
        'accomplishments',
    ],
    languages: ['languages', 'language', 'language skills'],
    volunteering: [
        'volunteering',
        'volunteer',
        'volunteer experience',
        'volunteer work',
        'community involvement',
        'community service',
        'leadership and volunteering',
        'extracurricular activities',
        'activities',
    ],
    references: ['references', 'character references', 'referees'],
};

// Keyed without spaces: PDFs with letter-spaced headings come out as
// "PROFESSI ONAL SUMMARY" or "E X P E R I E N C E".
const squash = (s: string) => s.replace(/\s+/g, '');
const HEADING_LOOKUP = new Map<string, BuiltInSection>(
    Object.entries(HEADINGS).flatMap(([key, names]) => names.map((name) => [squash(name), key as BuiltInSection] as const)),
);

/** "S E M I N A R S" → "SEMINARS" (mostly single letters means letter-spaced). */
function unspace(line: string): string {
    const tokens = line.trim().split(/\s+/);
    return tokens.length > 2 && tokens.filter((t) => t.length === 1).length / tokens.length > 0.6 ? tokens.join('') : line.trim();
}

const MONTH =
    '(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\\.?';
// Word boundaries matter: "Representative" contains "present".
const DATE = `\\b(?:${MONTH}\\s*,?\\s*\\d{4}|\\d{1,2}\\s*/\\s*\\d{4}|(?:19|20)\\d{2})\\b`;
const NOW = '\\b(?:present|current|now|to date|ongoing)\\b';
const RANGE = new RegExp(`(${DATE})\\s*(?:-|–|—|to|until)\\s*(${DATE}|${NOW})`, 'i');
const SINGLE = new RegExp(`(${DATE}|${NOW})`, 'i');
const BULLET = /^\s*[-•*▪●◦‣–·○■□►➢✓]\s*/;
const EMAIL = /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/;
const PHONE = /(?:\+?\d[\d\s().-]{6,}\d)/;
const URL = /(?:https?:\/\/)?(?:www\.)?[a-z0-9-]+(?:\.[a-z0-9-]+)+(?:\/[^\s|,]*)?/i;

/** Field limits from the backend's validation. */
const SHORT = 255;
const LONG = 5000;
const cut = (s: string, max = SHORT) => s.trim().slice(0, max);

const isBullet = (line: string) => BULLET.test(line);
const stripBullet = (line: string) => line.replace(BULLET, '').trim();

/** "Work Experience:" → "work experience" for the heading lookup. */
function headingKey(line: string): string {
    return line
        .toLowerCase()
        .replace(/[:|]+$/, '')
        .replace(/[^a-z&\s]/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
}

/** A short line in capitals with no punctuation, e.g. "SEMINARS ATTENDED". */
function looksLikeHeading(line: string): boolean {
    const letters = line.replace(/[^A-Za-z]/g, '');
    return letters.length >= 3 && line.length <= 40 && line === line.toUpperCase() && !/[@\d,.()]/.test(line) && line.trim().split(/\s+/).length <= 4;
}

type RawSection = { key: BuiltInSection | null; title: string; lines: string[] };

/** Headings over contact details (often in a sidebar): their lines go to the header. */
const CONTACT_HEADINGS = new Set([
    'contact',
    'contacts',
    'contactme',
    'contactinformation',
    'contactdetails',
    'personalinformation',
    'personaldetails',
    'details',
]);

/** Splits lines into the header (before any heading) and titled sections. */
function splitSections(lines: string[]): { header: string[]; sections: RawSection[] } {
    const header: string[] = [];
    const sections: RawSection[] = [];
    let inContact = false;
    for (const line of lines) {
        const squashed = squash(headingKey(line));
        if (CONTACT_HEADINGS.has(squashed)) {
            inContact = true;
            continue;
        }
        const known = HEADING_LOOKUP.get(squashed);
        // Unknown capitalised headings only count once a known one was seen,
        // so a name in capitals at the top isn't taken for a heading.
        if (known || (sections.length > 0 && looksLikeHeading(line))) {
            inContact = false;
            sections.push({ key: known ?? null, title: unspace(line.replace(/:$/, '')), lines: [] });
        } else if (inContact) {
            header.push(line);
        } else if (sections.length) {
            sections[sections.length - 1].lines.push(line);
        } else {
            header.push(line);
        }
    }
    return { header, sections };
}

/** "MARIA DELA CRUZ" → "Maria Dela Cruz". */
const titleCase = (s: string) => s.toLowerCase().replace(/(^|[\s'-])(\p{L})/gu, (_, a: string, b: string) => a + b.toUpperCase());

/** Name, headline and contact details from the top of the resume. */
function parseHeader(lines: string[], content: ResumeContent): string[] {
    const p = content.personal;
    const leftover: string[] = [];
    let fieldsSeen = 0;

    for (const line of lines) {
        const pieces = line
            .split(/\s*[|•·◆♦]\s*|\t|\s{3,}/)
            .map((s) => s.trim())
            .filter(Boolean);
        const unknown: string[] = [];
        for (const piece of pieces) {
            // Labels like "Email:" or a sidebar's "Phone" above the number.
            const text = piece.replace(/^(e-?mail|phone|mobile|tel|cell|address|location|linkedin|website|portfolio)(?:\s*:\s*|\s+|$)/i, '');
            if (!text) continue;
            const email = text.match(EMAIL);
            if (email && !p.email) {
                p.email = email[0];
                continue;
            }
            if (/linkedin\.com/i.test(text) && !p.linkedin) {
                p.linkedin = text.replace(/^https?:\/\/(www\.)?/i, '');
                continue;
            }
            if (PHONE.test(text) && text.replace(/\D/g, '').length >= 7 && !/[a-z]{3}/i.test(text) && !p.phone) {
                p.phone = text;
                continue;
            }
            if (/^\S+$/.test(text) && URL.test(text) && text.includes('.') && !p.website) {
                p.website = text.replace(/^https?:\/\//i, '');
                continue;
            }
            unknown.push(text);
        }
        if (!unknown.length) continue;

        const rest = unknown.join(' · ');
        if (!p.full_name && fieldsSeen === 0) p.full_name = cut(rest === rest.toUpperCase() ? titleCase(rest) : rest);
        else if (!p.headline && rest.length <= 80 && !rest.includes(',') && fieldsSeen === 1) p.headline = cut(rest);
        else if (!p.location && rest.length <= 60 && unknown.length === 1 && /[a-z]/i.test(rest)) p.location = cut(rest);
        else leftover.push(line);
        fieldsSeen++;
    }
    return leftover;
}

type Dates = { start: string; end: string; current: boolean };

/** Finds a date or date range in a line. `rest` is the line without it. */
function findDates(line: string): { dates: Dates; rest: string } | null {
    const range = line.match(RANGE);
    if (range) {
        const current = new RegExp(`^${NOW}$`, 'i').test(range[2].trim());
        return {
            dates: { start: parseDate(range[1]), end: current ? '' : parseDate(range[2]), current },
            rest: line.replace(range[0], ''),
        };
    }
    const single = line.match(SINGLE);
    if (single) {
        const current = new RegExp(`^${NOW}$`, 'i').test(single[1].trim());
        return { dates: { start: '', end: current ? '' : parseDate(single[1]), current }, rest: line.replace(single[0], '') };
    }
    return null;
}

const tidy = (s: string) =>
    s
        .replace(/[([]\s*[)\]]/g, '')
        .replace(/^[\s|,–—:-]+|[\s|,–—:(-]+$/g, '')
        .trim();

type RawEntry = { head: string[]; dates: Dates | null; body: string[] };

/**
 * Splits a section into entries. A line with a date marks an entry; the one
 * or two short lines just above it are its heading, the lines below are its
 * description. Without any dates, each non-bullet line starts an entry.
 */
function splitEntries(lines: string[]): RawEntry[] {
    const dateAt = lines.map((line) => (!isBullet(line) && line.length <= 90 ? findDates(line) : null));
    const anchors = dateAt.flatMap((d, i) => (d ? [i] : []));

    if (!anchors.length) {
        const entries: RawEntry[] = [];
        for (const line of lines) {
            if (isBullet(line) && entries.length) entries[entries.length - 1].body.push(line);
            else if (
                !isBullet(line) &&
                (!entries.length || entries[entries.length - 1].body.length || entries[entries.length - 1].head.length >= 2 || line.length > 90)
            )
                entries.push({ head: line.length > 90 ? [] : [line], dates: null, body: line.length > 90 ? [line] : [] });
            else if (!isBullet(line) && entries.length) entries[entries.length - 1].head.push(line);
            else entries.push({ head: [], dates: null, body: [line] });
        }
        return entries;
    }

    const isHeadLine = (line: string) => !isBullet(line) && line.length <= 80 && !/[.;]$/.test(line);
    const starts = anchors.map((a, k) => {
        const floor = k === 0 ? 0 : anchors[k - 1] + 1;
        let s = a;
        while (s > floor && a - s < 2 && isHeadLine(lines[s - 1])) s--;
        return s;
    });

    const entries: RawEntry[] = [];
    // Anything before the first entry is kept as a description-only entry.
    if (starts[0] > 0) entries.push({ head: [], dates: null, body: lines.slice(0, starts[0]) });

    anchors.forEach((a, k) => {
        const found = dateAt[a]!;
        const head = lines.slice(starts[k], a);
        const rest = tidy(found.rest);
        if (rest) head.push(rest);
        // A heading line right after the date line (e.g. company on its own line).
        let bodyStart = a + 1;
        const end = k + 1 < anchors.length ? starts[k + 1] : lines.length;
        if (head.length < 2 && bodyStart < end && isHeadLine(lines[bodyStart]) && lines[bodyStart].length <= 60) head.push(lines[bodyStart++]);
        entries.push({ head, dates: found.dates, body: lines.slice(bodyStart, end) });
    });
    return entries.flatMap(splitUndated);
}

/**
 * An entry without dates hides in the previous one's description: after
 * bullet points, one or two short lines followed by more bullet points are
 * a new heading.
 */
function splitUndated(entry: RawEntry): RawEntry[] {
    const { body } = entry;
    const isHead = (line: string | undefined) => !!line && !isBullet(line) && line.length <= 80 && !/[.;]$/.test(line);
    for (let i = 1; i < body.length; i++) {
        if (!isBullet(body[i - 1]) || !isHead(body[i])) continue;
        const k = isHead(body[i + 1]) ? 2 : 1;
        if (body[i + k] && isBullet(body[i + k])) {
            return [{ ...entry, body: body.slice(0, i) }, ...splitUndated({ head: body.slice(i, i + k), dates: null, body: body.slice(i + k) })];
        }
    }
    return [entry];
}

/** Description text: bullets become "- " lines, wrapped lines are joined back up. */
function description(lines: string[]): string {
    const out: string[] = [];
    for (const line of lines) {
        if (isBullet(line)) out.push(`- ${stripBullet(line)}`);
        else if (out.length && !/[.:!?]$/.test(out[out.length - 1]) && /^[a-z(]/.test(line)) out[out.length - 1] += ` ${line}`;
        else out.push(line);
    }
    return out.join('\n').slice(0, LONG);
}

/** "Software Engineer | Acme Corp | Manila" → its parts. */
const splitHead = (head: string[]) =>
    head
        .flatMap((h) => h.split(/\s+[|–—]\s+|\s+-\s+|\s+at\s+|\s*,\s+(?=[A-Z[])/))
        .map((s) => tidy(s))
        .filter(Boolean);

function toJob(e: RawEntry): ExperienceItem {
    const [position = '', company = '', ...more] = splitHead(e.head);
    return {
        ...emptyItem.experience(),
        position: cut(position),
        company: cut(company),
        location: cut(more.join(', ')),
        start_date: cut(e.dates?.start ?? ''),
        end_date: cut(e.dates?.end ?? ''),
        current: e.dates?.current ?? false,
        description: description(e.body),
    };
}

const SCHOOL = /universit|college|school|institut|academy|polytechnic|campus/i;

function toEducation(e: RawEntry): EducationItem {
    const parts = splitHead(e.head);
    const schoolIndex = Math.max(
        0,
        parts.findIndex((p) => SCHOOL.test(p)),
    );
    const school = parts[schoolIndex] ?? '';
    const others = parts.filter((_, i) => i !== schoolIndex);
    const [degree = '', ...rest] = others;
    // "BS in Computer Science" names both; "Bachelor of Science" is only a degree.
    const [deg, field] = rest.length ? [degree] : degree.split(/\s+in\s+(?=[A-Z[])/);
    return {
        ...emptyItem.education(),
        school: cut(school),
        degree: cut(field ? deg : degree),
        field: cut(field ?? rest.join(', ')),
        start_date: cut(e.dates?.start ?? ''),
        end_date: cut(e.dates?.end ?? ''),
        description: description(field ? [...rest, ...e.body] : e.body),
    };
}

function parseSkills(lines: string[]) {
    const groups: { name: string; items: string[] }[] = [];
    const loose: string[] = [];
    for (const raw of lines) {
        const line = stripBullet(raw);
        const m = line.match(/^([^:]{2,40}):\s*(.+)$/);
        if (m) groups.push({ name: m[1].trim(), items: [m[2].trim()] });
        else loose.push(line);
    }
    if (loose.length) groups.push({ name: groups.length ? 'Other' : '', items: [loose.join(', ')] });
    return groups.map((g) => ({ ...emptyItem.skills(), name: cut(g.name), items: cut(g.items.join(', ').replace(/\s*[•·|]\s*/g, ', ')) }));
}

function parseLanguages(lines: string[]) {
    return lines
        .flatMap((l) => stripBullet(l).split(/\s*[,;•·|]\s*/))
        .filter(Boolean)
        .map((piece) => {
            const m = piece.match(/^(.+?)\s*(?:\((.+)\)|[-–—:]\s*(.+))$/);
            return { ...emptyItem.languages(), name: cut(m ? m[1] : piece), level: cut(m ? (m[2] ?? m[3] ?? '') : '') };
        });
}

/**
 * References: a name line starts each person (after the previous person's
 * contact line); the next line is their job, and contact details are picked
 * out of the rest.
 */
function parseReferences(lines: string[]) {
    const isContact = (l: string) => EMAIL.test(l) || (PHONE.test(l) && l.replace(/\D/g, '').length >= 7);
    const blocks: string[][] = [];
    for (const raw of lines) {
        const line = stripBullet(raw);
        const last = blocks[blocks.length - 1];
        if (!last || (!isContact(line) && last.some(isContact))) blocks.push([line]);
        else last.push(line);
    }
    return blocks.map((block) => {
        const [name = '', job = ''] = block.filter((l) => !isContact(l));
        const contact = block.filter(isContact).join(' | ');
        const email = contact.match(EMAIL)?.[0] ?? '';
        const phone = contact.replace(EMAIL, '').match(PHONE)?.[0] ?? '';
        const [position = '', company = ''] = job.split(/\s*,\s*|\s+at\s+|\s+[|–—-]\s+/);
        return {
            ...emptyItem.references(),
            name: cut(tidy(name)),
            position: cut(position),
            company: cut(company),
            email: cut(email),
            phone: cut(phone.trim()),
        };
    });
}

/** Imports resume text into a new resume's content. */
export function parseResumeText(text: string): ResumeContent {
    const content = emptyContent();
    const lines = text
        .split(/\r?\n/)
        .map((l) => l.replace(/\s+/g, ' ').trim())
        .filter(Boolean);

    const { header, sections } = splitSections(lines);
    const leftover = parseHeader(header, content);
    const other: CustomSection[] = [];
    const summaryParts: string[] = [];

    for (const section of sections) {
        const { key, lines: body } = section;
        if (!body.length) continue;
        switch (key) {
            case 'summary':
                summaryParts.push(description(body));
                break;
            case 'experience':
            case 'volunteering':
                content[key].push(...splitEntries(body).map(toJob));
                break;
            case 'education':
                content.education.push(...splitEntries(body).map(toEducation));
                break;
            case 'skills':
                content.skills.push(...parseSkills(body));
                break;
            case 'languages':
                content.languages.push(...parseLanguages(body));
                break;
            case 'projects':
                content.projects.push(
                    ...splitEntries(body).map((e) => {
                        const [name = '', ...rest] = splitHead(e.head);
                        const url = rest.find((r) => URL.test(r) && r.includes('.')) ?? '';
                        return { ...emptyItem.projects(), name: cut(name), url: cut(url), description: description(e.body) };
                    }),
                );
                break;
            case 'certifications':
            case 'awards':
                for (const e of splitEntries(body)) {
                    const [name = '', issuer = '', ...rest] = splitHead(e.head);
                    const date = cut(e.dates?.end || e.dates?.start || '');
                    if (key === 'certifications')
                        content.certifications.push({
                            ...emptyItem.certifications(),
                            name: cut(name),
                            issuer: cut(issuer),
                            date,
                            url: cut(rest.find((r) => URL.test(r)) ?? ''),
                        });
                    else
                        content.awards.push({ ...emptyItem.awards(), title: cut(name), issuer: cut(issuer), date, description: description(e.body) });
                }
                break;
            case 'references':
                if (/available\s+(up)?on\s+request/i.test(body.join(' '))) break;
                content.references.push(...parseReferences(body));
                break;
            default:
                other.push({
                    id: newId(),
                    title: cut(section.title.charAt(0) + section.title.slice(1).toLowerCase()),
                    items: splitEntries(body).map((e) => {
                        const [title = '', subtitle = '', ...rest] = splitHead(e.head);
                        return {
                            ...emptyCustomItem(),
                            title: cut(title),
                            subtitle: cut([subtitle, ...rest].join(', ')),
                            date: cut(e.dates?.end || e.dates?.start || ''),
                            description: description(e.body),
                        };
                    }),
                });
        }
    }

    if (summaryParts.length) content.personal.summary = summaryParts.join('\n').slice(0, LONG);
    // Header text that wasn't a name or contact detail: keep it, as the summary
    // if there is none, else in "Other".
    if (leftover.length) {
        if (!content.personal.summary) content.personal.summary = description(leftover);
        else other.push({ id: newId(), title: 'Other', items: [{ ...emptyCustomItem(), description: description(leftover) }] });
    }

    content.custom = other.slice(0, 10).map((s) => ({ ...s, items: s.items.slice(0, 30) }));
    content.layout.order = [...content.layout.order, ...content.custom.map((s) => `custom:${s.id}` as const)];

    // Respect the backend's limits.
    const { summary, ...short } = content.personal;
    content.personal = {
        ...(Object.fromEntries(Object.entries(short).map(([k, v]) => [k, cut(v)])) as typeof short),
        summary: summary.slice(0, LONG),
    };
    if (content.personal.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(content.personal.email)) content.personal.email = '';
    content.experience = content.experience.slice(0, 30);
    content.education = content.education.slice(0, 20);
    content.skills = content.skills.slice(0, 20);
    content.projects = content.projects.slice(0, 20);
    content.certifications = content.certifications.slice(0, 30);
    content.awards = content.awards.slice(0, 30);
    content.languages = content.languages.slice(0, 20);
    content.volunteering = content.volunteering.slice(0, 30);
    content.references = content.references.slice(0, 10);

    // Put sections in the order the file had them.
    const seen = sections.map((s) => s.key).filter((k): k is BuiltInSection => k !== null);
    content.layout.order = [
        ...(['summary'] as const),
        ...[...new Set(seen)].filter((k) => k !== 'summary'),
        ...content.layout.order.filter((k) => k !== 'summary' && !seen.includes(k as BuiltInSection)),
    ];

    return content;
}
