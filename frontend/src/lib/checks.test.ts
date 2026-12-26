import { checkResume } from '@/lib/checks';
import { emptyContent, emptyItem, type ResumeContent } from '@/types/resume';
import { describe, expect, it } from 'vitest';

/** A resume with nothing to complain about. */
function complete(): ResumeContent {
    const content = emptyContent({ name: 'Maria Cruz', email: 'maria@example.com' });
    content.personal.summary = 'Designer with five years of experience.';
    content.experience.push({ ...emptyItem.experience(), position: 'Designer', company: 'Acme', start_date: '2020-01', current: true });
    return content;
}

const ids = (content: ResumeContent, pages?: number) => checkResume(content, pages).map((i) => i.id);

describe('checkResume', () => {
    it('finds nothing wrong with a finished resume', () => {
        expect(checkResume(complete())).toEqual([]);
    });

    it('asks for a name, an email and a summary', () => {
        expect(ids(emptyContent())).toEqual(['name', 'email', 'summary']);
    });

    it('does not ask for a summary that was hidden on purpose', () => {
        const content = complete();
        content.personal.summary = '';
        content.layout.hidden.push('summary');
        expect(ids(content)).toEqual([]);
    });

    it('lists leftover [placeholders] by section, but not [links](url)', () => {
        const content = complete();
        content.personal.headline = '[Your job title]';
        content.experience[0].description = '- Built [the thing] for [Client]\n- See [portfolio](https://example.com)';

        const issues = checkResume(content);
        expect(issues.map((i) => i.id)).toEqual(['placeholder-Personal details', 'placeholder-Experience']);
        expect(issues[1].detail).toBe('[the thing], [Client]');
    });

    it('ignores placeholders in hidden sections', () => {
        const content = complete();
        content.projects.push({ ...emptyItem.projects(), name: '[Project name]' });
        expect(ids(content)).toContain('placeholder-Projects');

        content.layout.hidden.push('projects');
        expect(ids(content)).not.toContain('placeholder-Projects');
    });

    it('catches a placeholder spread over several skills', () => {
        const content = complete();
        content.skills.push({ ...emptyItem.skills(), name: 'Tools', items: '[Excel, Canva]' });
        expect(checkResume(content).find((i) => i.id === 'placeholder-Skills')?.detail).toBe('[Excel, Canva]');
    });

    it('counts positions without a start date', () => {
        const content = complete();
        content.experience.push({ ...emptyItem.experience(), position: 'Intern' });
        content.volunteering.push({ ...emptyItem.volunteering(), company: 'Red Cross' });
        // Empty rows don't count.
        content.experience.push(emptyItem.experience());

        const issue = checkResume(content).find((i) => i.id === 'dates');
        expect(issue?.message).toBe('2 positions have no start date.');
        expect(issue?.detail).toBe('Intern, Red Cross');
    });

    it('ignores positions without dates in a hidden section', () => {
        const content = complete();
        content.volunteering.push({ ...emptyItem.volunteering(), company: 'Red Cross' });
        expect(ids(content)).toContain('dates');

        content.layout.hidden.push('volunteering');
        expect(ids(content)).not.toContain('dates');
    });

    it('warns about more than one page only', () => {
        expect(ids(complete(), 1)).toEqual([]);
        expect(checkResume(complete(), 2)[0].message).toBe('Your resume runs onto 2 pages.');
    });
});
