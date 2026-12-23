import { type PaperSize } from '@/lib/paper';

export type { PaperSize };

// Keep in sync with App\Models\Resume::emptyContent() and UpdateResumeRequest.

// Keep in sync with App\Models\Resume::TEMPLATES.
export type ResumeTemplate = 'classic' | 'modern' | 'minimal' | 'ats' | 'professional' | 'student' | 'creative';

export type PersonalInfo = {
    full_name: string;
    headline: string;
    email: string;
    phone: string;
    location: string;
    website: string;
    linkedin: string;
    /** Google Drive share link; the image itself is never stored. */
    photo_url: string;
    summary: string;
};

/**
 * Dates are stored as "YYYY-MM" or "YYYY" (see lib/dates.ts). Older resumes
 * may still hold free text like "Jan 2022"; that is shown as typed.
 */
export type ExperienceItem = {
    id: string;
    position: string;
    company: string;
    location: string;
    start_date: string;
    end_date: string;
    current: boolean;
    description: string;
};

/** Volunteering uses the same fields as a job. */
export type VolunteerItem = ExperienceItem;

export type EducationItem = {
    id: string;
    school: string;
    degree: string;
    field: string;
    start_date: string;
    end_date: string;
    description: string;
};

export type SkillGroup = {
    id: string;
    name: string;
    items: string;
};

export type ProjectItem = {
    id: string;
    name: string;
    url: string;
    description: string;
};

export type CertificationItem = {
    id: string;
    name: string;
    issuer: string;
    date: string;
    url: string;
};

export type AwardItem = {
    id: string;
    title: string;
    issuer: string;
    date: string;
    description: string;
};

export type LanguageItem = {
    id: string;
    name: string;
    /** e.g. "Native", "Fluent", "Conversational" */
    level: string;
};

export type ReferenceItem = {
    id: string;
    name: string;
    position: string;
    company: string;
    email: string;
    phone: string;
};

export type CustomItem = {
    id: string;
    title: string;
    subtitle: string;
    date: string;
    description: string;
};

/** A section the user made up, e.g. "Seminars attended". */
export type CustomSection = {
    id: string;
    title: string;
    items: CustomItem[];
};

/** The sections every resume has (custom ones are added on top). */
export const BUILT_IN_SECTIONS = [
    'summary',
    'experience',
    'education',
    'skills',
    'projects',
    'certifications',
    'awards',
    'languages',
    'volunteering',
    'references',
] as const;

export type BuiltInSection = (typeof BUILT_IN_SECTIONS)[number];

/** A built-in section, or `custom:<id>` for a custom one. */
export type SectionKey = BuiltInSection | `custom:${string}`;

export type ResumeLayout = {
    /** Every section, in the order it appears on the resume. */
    order: SectionKey[];
    /** Sections the user switched off. Their content is kept. */
    hidden: SectionKey[];
    /** Headings the user renamed, e.g. { summary: 'Career objective' }. */
    titles: Partial<Record<SectionKey, string>>;
};

export type ResumeContent = {
    personal: PersonalInfo;
    experience: ExperienceItem[];
    education: EducationItem[];
    skills: SkillGroup[];
    projects: ProjectItem[];
    certifications: CertificationItem[];
    awards: AwardItem[];
    languages: LanguageItem[];
    volunteering: VolunteerItem[];
    references: ReferenceItem[];
    custom: CustomSection[];
    layout: ResumeLayout;
};

/** The built-in sections that are lists of items (everything but the summary). */
export type ListSection = Exclude<BuiltInSection, 'summary'>;

export type Resume = {
    id: number;
    title: string;
    template: ResumeTemplate;
    accent_color: string;
    /** Defaults to A4 (older resumes don't have it). */
    paper_size: PaperSize;
    content: ResumeContent;
    /** Set while the resume has a public read-only link. */
    share_token?: string | null;
    created_at: string;
    updated_at: string;
};

/** What it takes to draw or download a resume (also all a shared link gives). */
export type ResumeDocumentData = Pick<Resume, 'title' | 'template' | 'accent_color' | 'paper_size' | 'content'>;

export type ResumeSummary = Pick<Resume, 'id' | 'title' | 'template' | 'accent_color' | 'paper_size' | 'updated_at' | 'content'>;

export const newId = () => Math.random().toString(36).slice(2, 10);

const job = (): ExperienceItem => ({
    id: newId(),
    position: '',
    company: '',
    location: '',
    start_date: '',
    end_date: '',
    current: false,
    description: '',
});

export const emptyItem: { [K in ListSection]: () => ResumeContent[K][number] } = {
    experience: job,
    volunteering: job,
    education: () => ({ id: newId(), school: '', degree: '', field: '', start_date: '', end_date: '', description: '' }),
    skills: () => ({ id: newId(), name: '', items: '' }),
    projects: () => ({ id: newId(), name: '', url: '', description: '' }),
    certifications: () => ({ id: newId(), name: '', issuer: '', date: '', url: '' }),
    awards: () => ({ id: newId(), title: '', issuer: '', date: '', description: '' }),
    languages: () => ({ id: newId(), name: '', level: '' }),
    references: () => ({ id: newId(), name: '', position: '', company: '', email: '', phone: '' }),
};

export const emptyCustomItem = (): CustomItem => ({ id: newId(), title: '', subtitle: '', date: '', description: '' });

export function emptyLayout(): ResumeLayout {
    return { order: [...BUILT_IN_SECTIONS], hidden: [], titles: {} };
}

export function emptyContent(user?: { name: string; email: string }): ResumeContent {
    return {
        personal: {
            full_name: user?.name ?? '',
            headline: '',
            email: user?.email ?? '',
            phone: '',
            location: '',
            website: '',
            linkedin: '',
            photo_url: '',
            summary: '',
        },
        experience: [],
        education: [],
        skills: [],
        projects: [],
        certifications: [],
        awards: [],
        languages: [],
        volunteering: [],
        references: [],
        custom: [],
        layout: emptyLayout(),
    };
}
