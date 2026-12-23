import {
    BUILT_IN_SECTIONS,
    emptyContent,
    newId,
    type BuiltInSection,
    type EducationItem,
    type ExperienceItem,
    type LanguageItem,
    type ProjectItem,
    type ResumeContent,
    type ResumeTemplate,
    type SkillGroup,
} from '@/types/resume';

/**
 * The resume types offered by "New resume". Each one is a template (the
 * design) plus example content to type over. Text in [square brackets] is
 * meant to be replaced, so it stands out if someone forgets (and the checks
 * before download flag it). Dates start empty: the date picker fills them.
 */
export type ResumeType = {
    template: ResumeTemplate;
    label: string;
    description: string;
    bestFor: string;
    accent: string;
    /** Example content, with the user's own name and email filled in. */
    starter: (user: { name: string; email: string }) => ResumeContent;
};

type User = { name: string; email: string };

const exp = (item: Partial<ExperienceItem>): ExperienceItem => ({
    id: newId(),
    position: '',
    company: '',
    location: '',
    start_date: '',
    end_date: '',
    current: false,
    description: '',
    ...item,
});
const edu = (item: Partial<EducationItem>): EducationItem => ({
    id: newId(),
    school: '',
    degree: '',
    field: '',
    start_date: '',
    end_date: '',
    description: '',
    ...item,
});
const skill = (name: string, items: string): SkillGroup => ({ id: newId(), name, items });
const project = (item: Partial<ProjectItem>): ProjectItem => ({ id: newId(), name: '', url: '', description: '', ...item });
const language = (name: string, level: string): LanguageItem => ({ id: newId(), name, level });

/** Puts the given sections first, keeping the rest in the usual order. */
function orderFirst(content: ResumeContent, first: BuiltInSection[]): ResumeContent {
    content.layout.order = [...first, ...BUILT_IN_SECTIONS.filter((k) => !first.includes(k))];
    return content;
}

const bulletTips = [
    '- [Start each line with an action verb: Led, Built, Improved, Managed]',
    '- [Add numbers where you can, e.g. Cut processing time by **30%** in 6 months]',
    '- [Keep it to 3–5 lines about results, not just duties]',
].join('\n');

/** For people with some work history: experience first. */
function experienced(user: User, headline: string): ResumeContent {
    const content = emptyContent(user);
    content.personal = {
        ...content.personal,
        headline,
        phone: '[+63 912 345 6789]',
        location: '[City, Province]',
        linkedin: '[linkedin.com/in/your-name]',
        summary:
            '[Your job title] with [X] years of experience in [your field]. Known for [a strength] and [another strength]. Looking to bring [your key skill] to [the kind of company you want].',
    };
    content.experience = [
        exp({ position: '[Your Job Title]', company: '[Company Name]', location: '[City]', current: true, description: bulletTips }),
        exp({
            position: '[Previous Job Title]',
            company: '[Company Name]',
            location: '[City]',
            description: '- [Your biggest achievement in this role]\n- [Another result you are proud of]',
        }),
    ];
    content.education = [edu({ school: '[University Name]', degree: '[Bachelor of Science]', field: '[Your Course]' })];
    content.skills = [
        skill('Technical skills', '[Tools and software you use, e.g. Excel, Canva, Python]'),
        skill('Soft skills', '[Communication], [Teamwork], [Time management]'),
    ];
    content.languages = [language('English', 'Fluent'), language('[Another language]', '[Native]')];
    return content;
}

export const resumeTypes: ResumeType[] = [
    {
        template: 'ats',
        label: 'ATS-friendly',
        description: 'Plain single column with no photo, colours or columns, so job application software reads every word.',
        bestFor: 'Online job applications',
        accent: '#111111',
        starter: (user) => {
            const content = experienced(user, '[Job Title From the Job Posting]');
            content.personal.summary =
                '[Job title] with [X] years of experience in [keyword from the job post], [keyword] and [keyword]. [One sentence about a result you achieved, with a number].';
            content.skills = [
                skill('Core skills', '[Copy the exact skill words from the job post, e.g. Customer Service, Data Entry, Scheduling]'),
                skill('Tools', '[Software you use, e.g. Microsoft Office, Google Workspace, SAP]'),
            ];
            content.certifications = [{ id: newId(), name: '[Certification Name]', issuer: '[Issuing Organization]', date: '', url: '' }];
            return content;
        },
    },
    {
        template: 'professional',
        label: 'Professional',
        description: 'Compact and formal, with a strong header and clear sections.',
        bestFor: 'Corporate, office and admin jobs',
        accent: '#1e3a5f',
        starter: (user) => {
            const content = experienced(user, '[Administrative Officer / Your Job Title]');
            content.references = [
                { id: newId(), name: '[Reference Name]', position: '[Their Job Title]', company: '[Company]', email: '[email]', phone: '[phone]' },
            ];
            return content;
        },
    },
    {
        template: 'student',
        label: 'Fresh graduate',
        description: 'Education and projects come first, for when you have little work history yet.',
        bestFor: 'Students, interns, first jobs',
        accent: '#7c3aed',
        starter: (user) => {
            const content = emptyContent(user);
            content.personal = {
                ...content.personal,
                headline: '[Your Course] Graduate',
                phone: '[+63 912 345 6789]',
                location: '[City, Province]',
                linkedin: '[linkedin.com/in/your-name]',
                summary:
                    '[Recent / soon-to-be] [Your Course] graduate with hands-on experience in [skill] and [skill] through school projects and [internship / org work]. Eager to start as a [role you want] at [type of company].',
            };
            content.education = [
                edu({
                    school: '[University Name]',
                    degree: '[Bachelor of Science]',
                    field: '[Your Course]',
                    description: "- [Dean's Lister / GPA, if good]\n- [Relevant subjects: Subject, Subject, Subject]\n- [Awards or scholarships]",
                }),
            ];
            content.projects = [
                project({
                    name: '[Capstone / Thesis Title]',
                    description:
                        '- [What it does, in one line]\n- [Your role and what you built or researched]\n- [Result: grade, award, or who used it]',
                }),
                project({ name: '[Another School or Personal Project]', description: '- [What you made and the tools you used]' }),
            ];
            content.skills = [skill('Skills', '[Skills from your course, e.g. MS Office, Canva, Java, SQL]')];
            content.languages = [language('English', 'Fluent'), language('[Another language]', '[Native]')];
            content.experience = [
                exp({
                    position: '[Intern / Volunteer / Org Officer]',
                    company: '[Company or Organization]',
                    location: '[City]',
                    description: '- [What you did and learned, with a number if you can]',
                }),
            ];
            content.awards = [{ id: newId(), title: '[Award or Scholarship]', issuer: '[Who gave it]', date: '', description: '' }];
            return orderFirst(content, ['summary', 'education', 'projects', 'skills', 'experience', 'awards']);
        },
    },
    {
        template: 'creative',
        label: 'Creative',
        description: 'Bold coloured header, photo and skill tags to show some personality.',
        bestFor: 'Design, marketing and media',
        accent: '#c2410c',
        starter: (user) => {
            const content = experienced(user, '[Graphic Designer / Your Creative Role]');
            content.personal.website = '[yourportfolio.com]';
            content.personal.summary =
                '[Your role] who turns [what you work on] into [the result]. [X] years creating [kinds of work] for [kinds of clients or brands].';
            content.projects = [
                project({
                    name: '[Best Project or Campaign]',
                    url: '[link to it]',
                    description: '- [The brief, what you made, and the result, e.g. +40% engagement]',
                }),
                project({ name: '[Another Project]', description: '- [What it was and your part in it]' }),
            ];
            // One bracket per item: this template shows each comma-separated skill as its own tag.
            content.skills = [
                skill('Tools', '[Figma], [Photoshop], [Illustrator], [Premiere Pro]'),
                skill('Strengths', '[Branding], [Typography], [Social media content]'),
            ];
            return orderFirst(content, ['summary', 'experience', 'projects']);
        },
    },
    {
        template: 'classic',
        label: 'Classic',
        description: 'Centred, timeless layout with an optional photo.',
        bestFor: 'Any job',
        accent: '#2563eb',
        starter: (user) => experienced(user, '[Your Job Title]'),
    },
    {
        template: 'modern',
        label: 'Modern',
        description: 'Coloured sidebar for contact details, skills and education.',
        bestFor: 'Tech and business roles',
        accent: '#0f766e',
        starter: (user) => experienced(user, '[Your Job Title]'),
    },
    {
        template: 'minimal',
        label: 'Minimal',
        description: 'Elegant serif type with lots of white space.',
        bestFor: 'Senior and academic roles',
        accent: '#334155',
        starter: (user) => experienced(user, '[Your Job Title]'),
    },
];

export const templateLabels = Object.fromEntries(resumeTypes.map((t) => [t.template, t.label])) as Record<ResumeTemplate, string>;
