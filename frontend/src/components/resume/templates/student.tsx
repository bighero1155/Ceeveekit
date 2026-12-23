import { ContactLine, InlineText, RichText, tint } from '@/components/resume/helpers';
import { ResumePhoto } from '@/components/resume/resume-photo';
import { buildSections, contactItems } from '@/lib/sections';
import { type ResumeContent } from '@/types/resume';

/**
 * For students and fresh graduates. The example content for this type puts
 * Education and Projects first; the order itself is the user's to change.
 */
export const STUDENT_TITLES = { summary: 'Objective', experience: 'Experience & Activities' };

export default function StudentTemplate({ content, accent }: { content: ResumeContent; accent: string }) {
    const { personal } = content;
    const contacts = contactItems(personal);

    return (
        <div className="px-[18mm] py-[15mm] font-sans text-[10pt] leading-snug text-neutral-900">
            <header className="flex items-center gap-5">
                <ResumePhoto url={personal.photo_url} className="size-[30mm] rounded-md" />
                <div className="min-w-0">
                    <h1 className="text-[22pt] leading-tight font-bold">{personal.full_name || 'Your Name'}</h1>
                    {personal.headline && (
                        <p className="text-[12pt] font-medium" style={{ color: accent }}>
                            {personal.headline}
                        </p>
                    )}
                    {contacts.length > 0 && <ContactLine items={contacts} sep="  •  " className="mt-1.5 text-[9pt] text-neutral-600" />}
                </div>
            </header>

            {buildSections(content, STUDENT_TITLES).map((section) => (
                <section key={section.key} className="mt-5 break-inside-avoid-page">
                    <h2
                        className="mb-2 rounded-sm border-l-4 px-2 py-0.5 text-[11pt] font-bold"
                        style={{ borderColor: accent, backgroundColor: tint(accent, 0.08), color: accent }}
                    >
                        {section.title}
                    </h2>
                    <div className="space-y-3 px-1">
                        {section.kind === 'text' && <RichText text={section.text} className="space-y-1" linkColor={accent} />}
                        {section.kind === 'groups' &&
                            section.groups.map((g) => (
                                <p key={g.id}>
                                    {g.label && <span className="font-semibold">{g.label}: </span>}
                                    {g.items.join(', ')}
                                </p>
                            ))}
                        {section.kind === 'entries' &&
                            section.entries.map((e) => (
                                <div key={e.id} className="break-inside-avoid">
                                    <div className="flex items-baseline justify-between gap-4">
                                        <p className="font-semibold">{e.title}</p>
                                        {e.dates && <p className="shrink-0 text-[9pt] text-neutral-600">{e.dates}</p>}
                                    </div>
                                    {(e.subtitle || e.location) && (
                                        <p className="text-neutral-700">{[e.subtitle, e.location].filter(Boolean).join(', ')}</p>
                                    )}
                                    {e.url && (
                                        <p className="text-[9pt] text-neutral-600">
                                            <InlineText text={e.url} />
                                        </p>
                                    )}
                                    <RichText text={e.description} className="mt-1 space-y-0.5" linkColor={accent} />
                                </div>
                            ))}
                    </div>
                </section>
            ))}
        </div>
    );
}
