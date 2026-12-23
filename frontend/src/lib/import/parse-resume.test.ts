import { parseResumeText } from '@/lib/import/parse-resume';
import { describe, expect, it } from 'vitest';

const RESUME = `MARIA DELA CRUZ
Graphic Designer
maria.cruz@example.com | +63 917 123 4567 | Quezon City
linkedin.com/in/mariacruz

PROFESSIONAL SUMMARY
Designer with five years of experience in branding and print.

WORK EXPERIENCE
Senior Designer | Acme Corp | Makati
Jan 2021 - Present
• Led the rebrand of three product lines.
• Managed a team of four designers.
Junior Designer | Studio Uno
June 2018 - Dec 2020
• Designed packaging for local brands.

EDUCATION
University of the Philippines
BS in Fine Arts
2014 - 2018

SKILLS
Design: Photoshop, Illustrator, Figma
Languages: English, Filipino

SEMINARS ATTENDED
Design Thinking Workshop
2019

REFERENCES
Available upon request`;

describe('parseResumeText', () => {
    const content = parseResumeText(RESUME);

    it('reads the name and contact details from the top', () => {
        expect(content.personal).toMatchObject({
            full_name: 'Maria Dela Cruz',
            headline: 'Graphic Designer',
            email: 'maria.cruz@example.com',
            phone: '+63 917 123 4567',
            location: 'Quezon City',
            linkedin: 'linkedin.com/in/mariacruz',
        });
    });

    it('reads the summary', () => {
        expect(content.personal.summary).toBe('Designer with five years of experience in branding and print.');
    });

    it('splits jobs at their dates and keeps bullet points', () => {
        expect(content.experience).toHaveLength(2);
        expect(content.experience[0]).toMatchObject({
            position: 'Senior Designer',
            company: 'Acme Corp',
            location: 'Makati',
            start_date: '2021-01',
            end_date: '',
            current: true,
            description: '- Led the rebrand of three product lines.\n- Managed a team of four designers.',
        });
        expect(content.experience[1]).toMatchObject({
            position: 'Junior Designer',
            company: 'Studio Uno',
            start_date: '2018-06',
            end_date: '2020-12',
            current: false,
        });
    });

    it('tells the school from the degree and field', () => {
        expect(content.education).toHaveLength(1);
        expect(content.education[0]).toMatchObject({
            school: 'University of the Philippines',
            degree: 'BS',
            field: 'Fine Arts',
            start_date: '2014',
            end_date: '2018',
        });
    });

    it('keeps labelled skill groups', () => {
        expect(content.skills.map((s) => [s.name, s.items])).toEqual([
            ['Design', 'Photoshop, Illustrator, Figma'],
            ['Languages', 'English, Filipino'],
        ]);
    });

    it('puts an unknown heading into a custom section instead of dropping it', () => {
        expect(content.custom).toHaveLength(1);
        expect(content.custom[0].title).toBe('Seminars attended');
        expect(content.custom[0].items[0]).toMatchObject({ title: 'Design Thinking Workshop', date: '2019' });
        expect(content.layout.order).toContain(`custom:${content.custom[0].id}`);
    });

    it('skips "references available upon request"', () => {
        expect(content.references).toEqual([]);
    });

    it('keeps the sections in the order of the file', () => {
        expect(content.layout.order.slice(0, 4)).toEqual(['summary', 'experience', 'education', 'skills']);
    });

    it('understands letter-spaced headings from PDFs', () => {
        const parsed = parseResumeText('Juan Santos\nE X P E R I E N C E\nCashier | SM Store\n2019 - 2020');
        expect(parsed.experience[0]).toMatchObject({ position: 'Cashier', company: 'SM Store', start_date: '2019', end_date: '2020' });
    });

    it('does not mistake "Representative" for "present"', () => {
        const parsed = parseResumeText('Ana Reyes\nEXPERIENCE\nSales Representative\nAcme\n2019 - 2020');
        expect(parsed.experience[0]).toMatchObject({ position: 'Sales Representative', current: false, end_date: '2020' });
    });

    it('stays within the limits the backend accepts', () => {
        const parsed = parseResumeText(`${'A'.repeat(400)}\nSUMMARY\n${'word '.repeat(2000)}`);
        expect(parsed.personal.full_name.length).toBeLessThanOrEqual(255);
        expect(parsed.personal.summary.length).toBeLessThanOrEqual(5000);
    });

    it('returns an empty resume for empty text', () => {
        const parsed = parseResumeText('');
        expect(parsed.personal.full_name).toBe('');
        expect(parsed.experience).toEqual([]);
        expect(parsed.custom).toEqual([]);
    });
});
