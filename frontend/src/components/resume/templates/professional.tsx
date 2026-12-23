import { ContactLink, InlineText, RichText } from '@/components/resume/helpers';
import { ResumePhoto } from '@/components/resume/resume-photo';
import { buildSections, contactItems } from '@/lib/sections';
import { type ResumeContent } from '@/types/resume';

export const PROFESSIONAL_TITLES = { summary: 'Professional Summary' };

export default function ProfessionalTemplate({ content, accent }: { content: ResumeContent; accent: string }) {
    const { personal } = content;
    const contacts = contactItems(personal);

    return (
        <div className="px-[16mm] py-[14mm] font-sans text-[9.5pt] leading-snug text-neutral-900">
            <header className="flex items-center gap-5 border-b-[3px] pb-3" style={{ borderColor: accent }}>
                <ResumePhoto url={personal.photo_url} className="size-[26mm] rounded" />
                <div className="min-w-0 flex-1">
                    <h1 className="text-[22pt] leading-tight font-bold" style={{ color: accent }}>
                        {personal.full_name || 'Your Name'}
                    </h1>
                    {personal.headline && <p className="text-[11pt] font-semibold text-neutral-700">{personal.headline}</p>}
                </div>
                {contacts.length > 0 && (
                    <div className="shrink-0 space-y-0.5 text-right text-[8.5pt] text-neutral-700">
                        {contacts.map((c) => (
                            <p key={c}>
                                <ContactLink value={c} />
                            </p>
                        ))}
                    </div>
                )}
            </header>

            {buildSections(content, PROFESSIONAL_TITLES).map((section) => (
                <section key={section.key} className="mt-4 break-inside-avoid-page">
                    <div className="mb-2 flex items-center gap-3">
                        <h2 className="text-[10pt] font-bold tracking-[0.15em] uppercase" style={{ color: accent }}>
                            {section.title}
                        </h2>
                        <span className="h-px flex-1 bg-neutral-300" />
                    </div>
                    {section.kind === 'text' && <RichText text={section.text} className="space-y-1" linkColor={accent} />}
                    {section.kind === 'groups' && (
                        <div className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1">
                            {section.groups.map((g) => (
                                <div key={g.id} className="contents">
                                    <p className="font-bold">{g.label}</p>
                                    <p className={g.label ? '' : 'col-span-2'}>{g.items.join(', ')}</p>
                                </div>
                            ))}
                        </div>
                    )}
                    {section.kind === 'entries' && (
                        <div className="space-y-2.5">
                            {section.entries.map((e) => (
                                <div key={e.id} className="break-inside-avoid">
                                    <div className="flex items-baseline justify-between gap-4">
                                        <p className="font-bold">{e.title}</p>
                                        {e.dates && <p className="shrink-0 text-[9pt] font-semibold">{e.dates}</p>}
                                    </div>
                                    {(e.subtitle || e.location || e.url) && (
                                        <div className="flex items-baseline justify-between gap-4 text-neutral-600 italic">
                                            <p>{e.subtitle || (e.url && <InlineText text={e.url} />)}</p>
                                            {e.location && <p className="shrink-0 text-[9pt]">{e.location}</p>}
                                        </div>
                                    )}
                                    {e.subtitle && e.url && (
                                        <p className="text-[9pt] text-neutral-600">
                                            <InlineText text={e.url} />
                                        </p>
                                    )}
                                    <RichText text={e.description} className="mt-1 space-y-0.5" linkColor={accent} />
                                </div>
                            ))}
                        </div>
                    )}
                </section>
            ))}
        </div>
    );
}
