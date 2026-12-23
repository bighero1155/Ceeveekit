import { buildResumeDocx } from '@/lib/word/build-docx';
import { emptyContent, emptyItem, type ResumeDocumentData } from '@/types/resume';
import JSZip from 'jszip';
import mammoth from 'mammoth';
import { describe, expect, it } from 'vitest';

function resume(overrides: Partial<ResumeDocumentData> = {}): ResumeDocumentData {
    const content = emptyContent({ name: 'Maria Cruz', email: 'maria@example.com' });
    content.personal.headline = 'Graphic Designer';
    content.personal.summary = 'Designer with **five years** of experience.';
    content.experience.push({
        ...emptyItem.experience(),
        position: 'Senior Designer',
        company: 'Acme Corp',
        start_date: '2021-01',
        current: true,
        description: '- Led the rebrand\n- See [the case study](https://example.com/case)',
    });
    content.skills.push({ ...emptyItem.skills(), name: 'Tools', items: 'Figma, Photoshop' });
    content.projects.push({ ...emptyItem.projects(), name: 'Secret project' });
    content.layout.hidden.push('projects');
    return { title: 'My resume', template: 'classic', accent_color: '#2563eb', paper_size: 'a4', content, ...overrides };
}

async function build(data: ResumeDocumentData) {
    const buffer = Buffer.from(await (await buildResumeDocx(data)).arrayBuffer());
    const { value: text } = await mammoth.extractRawText({ buffer });
    const xml = await (await JSZip.loadAsync(buffer)).file('word/document.xml')!.async('string');
    return { text, xml };
}

describe('buildResumeDocx', () => {
    it('writes the header, sections and entries as text', async () => {
        const { text } = await build(resume());
        for (const expected of [
            'Maria Cruz',
            'Graphic Designer',
            'maria@example.com',
            'SUMMARY',
            'Designer with five years of experience.',
            'EXPERIENCE',
            'Senior Designer',
            'Jan 2021 – Present',
            'Acme Corp',
            'Led the rebrand',
            'See the case study',
            'Tools: Figma, Photoshop',
        ]) {
            expect(text).toContain(expected);
        }
    });

    it('leaves out hidden sections', async () => {
        const { text } = await build(resume());
        expect(text).not.toContain('Secret project');
        expect(text).not.toContain('PROJECTS');
    });

    it('keeps bold text and links', async () => {
        const { xml } = await build(resume());
        expect(xml).toMatch(/<w:b\/>.*?five years/s);
        expect(xml).toContain('w:hyperlink');
    });

    it('follows the renamed heading and the section order', async () => {
        const data = resume();
        data.content.layout.titles.experience = 'Where I worked';
        data.content.layout.order = ['skills', 'experience', ...data.content.layout.order.filter((k) => k !== 'skills' && k !== 'experience')];

        const { text } = await build(data);
        expect(text).toContain('WHERE I WORKED');
        expect(text.indexOf('SKILLS')).toBeLessThan(text.indexOf('WHERE I WORKED'));
    });

    it('uses the paper size of the resume', async () => {
        // Page width and height in twips (1/1440 inch).
        expect((await build(resume({ paper_size: 'a4' }))).xml).toMatch(/<w:pgSz w:w="11906" w:h="16838"/);
        expect((await build(resume({ paper_size: 'letter' }))).xml).toMatch(/<w:pgSz w:w="12240" w:h="15840"/);
        expect((await build(resume({ paper_size: 'folio' }))).xml).toMatch(/<w:pgSz w:w="12240" w:h="18720"/);
    });

    it('still works for an empty resume', async () => {
        const { text } = await build(resume({ content: emptyContent() }));
        expect(text).toContain('Your Name');
    });
});
