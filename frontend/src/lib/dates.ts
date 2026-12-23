/**
 * Resume dates are stored as "YYYY-MM" (month and year) or "YYYY" (year
 * only) and shown as "Jan 2022" / "2022". Anything else is old free text and
 * is shown exactly as typed.
 */

export const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const CANONICAL = /^(\d{4})(?:-(0[1-9]|1[0-2]))?$/;

/** True for "", "2022" and "2022-01": values the date picker can show. */
export function isCanonicalDate(value: string): boolean {
    return value === '' || CANONICAL.test(value);
}

/** "2022-01" -> "Jan 2022", "2022" -> "2022", other text unchanged. */
export function formatDate(value: string): string {
    const m = value.trim().match(CANONICAL);
    if (!m) return value.trim();
    return m[2] ? `${MONTHS[Number(m[2]) - 1]} ${m[1]}` : m[1];
}

/** "Jan 2020 – Present", "2018 – 2022", "2021" or "" */
export function dateRange(start: string, end: string, current = false): string {
    return [formatDate(start), current ? 'Present' : formatDate(end)].filter(Boolean).join(' – ');
}

/**
 * Turns common hand-typed dates into the stored form, so old resumes work
 * with the date picker: "Jan 2022", "january 2022", "01/2022", "2022/1",
 * "2022". Returns the input unchanged when it can't tell (e.g. "Summer 2021").
 */
export function parseDate(text: string): string {
    const value = text.trim();
    if (isCanonicalDate(value)) return value;

    const lower = value.toLowerCase().replace(/[.,]/g, ' ').replace(/\s+/g, ' ').trim();
    let m = lower.match(/^([a-z]+) (\d{4})$/);
    if (m) {
        const month = MONTHS.findIndex((name) => m![1].startsWith(name.toLowerCase()));
        if (month >= 0) return `${m[2]}-${String(month + 1).padStart(2, '0')}`;
    }
    m = lower.match(/^(\d{1,2})\s*[/-]\s*(\d{4})$/) ?? null;
    if (m && Number(m[1]) >= 1 && Number(m[1]) <= 12) return `${m[2]}-${m[1].padStart(2, '0')}`;
    m = lower.match(/^(\d{4})\s*[/-]\s*(\d{1,2})$/) ?? null;
    if (m && Number(m[2]) >= 1 && Number(m[2]) <= 12) return `${m[1]}-${m[2].padStart(2, '0')}`;

    return value;
}
