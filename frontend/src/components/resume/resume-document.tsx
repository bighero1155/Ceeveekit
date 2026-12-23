import AtsTemplate, { ATS_TITLES } from '@/components/resume/templates/ats';
import ClassicTemplate from '@/components/resume/templates/classic';
import CreativeTemplate, { CREATIVE_TITLES } from '@/components/resume/templates/creative';
import MinimalTemplate, { MINIMAL_TITLES } from '@/components/resume/templates/minimal';
import ModernTemplate, { MODERN_TITLES } from '@/components/resume/templates/modern';
import ProfessionalTemplate, { PROFESSIONAL_TITLES } from '@/components/resume/templates/professional';
import StudentTemplate, { STUDENT_TITLES } from '@/components/resume/templates/student';
import { paperOf, type PaperSize } from '@/lib/paper';
import { type BuiltInSection, type ResumeContent, type ResumeTemplate } from '@/types/resume';
import { type CSSProperties } from 'react';

export { templateLabels } from '@/lib/resume-types';

const templates: Record<ResumeTemplate, typeof ClassicTemplate> = {
    classic: ClassicTemplate,
    modern: ModernTemplate,
    minimal: MinimalTemplate,
    ats: AtsTemplate,
    professional: ProfessionalTemplate,
    student: StudentTemplate,
    creative: CreativeTemplate,
};

/** The headings each template uses in place of the defaults. */
export const templateTitles: Record<ResumeTemplate, Partial<Record<BuiltInSection, string>>> = {
    classic: {},
    modern: MODERN_TITLES,
    minimal: MINIMAL_TITLES,
    ats: ATS_TITLES,
    professional: PROFESSIONAL_TITLES,
    student: STUDENT_TITLES,
    creative: CREATIVE_TITLES,
};

/**
 * One sheet of paper in the resume's paper size. Always light-themed
 * regardless of app appearance, since it represents the printed document.
 * Templates that fill the page use --paper-height.
 */
export default function ResumeDocument({
    content,
    template,
    accent,
    paper = 'a4',
}: {
    content: ResumeContent;
    template: ResumeTemplate;
    accent: string;
    paper?: PaperSize;
}) {
    const Template = templates[template] ?? ClassicTemplate;
    const { widthMm, heightMm } = paperOf(paper);
    const style = { width: `${widthMm}mm`, minHeight: `${heightMm}mm`, '--paper-height': `${heightMm}mm` } as CSSProperties;

    return (
        <div className="resume-paper bg-white text-neutral-900 shadow-lg print:shadow-none" style={style}>
            <Template content={content} accent={accent} />
        </div>
    );
}
