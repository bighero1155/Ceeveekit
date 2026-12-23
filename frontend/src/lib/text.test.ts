import { dateRange, formatDate, parseDate } from '@/lib/dates';
import { inlineParts, textBlocks, toHref } from '@/lib/rich-text';
import { describe, expect, it } from 'vitest';

describe('dates', () => {
    it.each([
        ['Jan 2022', '2022-01'],
        ['january 2022', '2022-01'],
        ['Sept. 2019', '2019-09'],
        ['01/2022', '2022-01'],
        ['2022/1', '2022-01'],
        ['2022', '2022'],
        ['Summer 2021', 'Summer 2021'],
        ['13/2022', '13/2022'],
    ])('parseDate(%j) is %j', (input, expected) => {
        expect(parseDate(input)).toBe(expected);
    });

    it('formats stored dates and ranges', () => {
        expect(formatDate('2022-01')).toBe('Jan 2022');
        expect(formatDate('Summer 2021')).toBe('Summer 2021');
        expect(dateRange('2020-03', '', true)).toBe('Mar 2020 – Present');
        expect(dateRange('2018', '2022')).toBe('2018 – 2022');
        expect(dateRange('', '2021')).toBe('2021');
    });
});

describe('rich text', () => {
    it('groups bullet lines into lists', () => {
        expect(textBlocks('Intro\n- one\n* two\n\n•three\nOutro')).toEqual([
            { type: 'p', text: 'Intro' },
            { type: 'ul', items: ['one', 'two', 'three'] },
            { type: 'p', text: 'Outro' },
        ]);
    });

    it('reads bold, labelled links and bare addresses, but leaves [hints] alone', () => {
        expect(inlineParts('**Led** [site](example.com), see www.acme.com. [Your name]')).toEqual([
            { text: 'Led', bold: true },
            { text: ' ' },
            { text: 'site', href: 'https://example.com' },
            { text: ', see ' },
            { text: 'www.acme.com', href: 'https://www.acme.com' },
            { text: '. [Your name]' },
        ]);
    });

    it('turns contact details into links only when they are addresses', () => {
        expect(toHref('me@example.com')).toBe('mailto:me@example.com');
        expect(toHref('linkedin.com/in/me')).toBe('https://linkedin.com/in/me');
        expect(toHref('http://x.com')).toBe('http://x.com');
        expect(toHref('+63 917 123 4567')).toBeNull();
        expect(toHref('Quezon City')).toBeNull();
    });
});
