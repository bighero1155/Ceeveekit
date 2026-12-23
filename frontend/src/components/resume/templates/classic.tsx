import { ContactLine, GroupLine, InlineText, RichText } from '@/components/resume/helpers';
import { ResumePhoto } from '@/components/resume/resume-photo';
import { buildSections, contactItems, type Section } from '@/lib/sections';
import { type ResumeContent } from '@/types/resume';

function Body({ section, accent }: { section: Section; accent: string }) {
    if (section.kind === 'text') return <RichText text={section.text} className="space-y-1" linkColor={accent} />;
    if (section.kind === 'groups')
        return (
            <div className="space-y-1">
                {section.groups.map((g) => (
                    <GroupLine key={g.id} label={g.label} items={g.items} />
                ))}
            </div>
        );

    return (
        <div className="space-y-3">
            {section.entries.map((e) => (
                <div key={e.id} className="break-inside-avoid">
                    <div className="flex items-baseline justify-between gap-4">
                        <p className="font-semibold">
                            {e.title}
                            {e.subtitle && <span className="font-normal"> — {e.subtitle}</span>}
                            {e.url && <span className="ml-2 text-[9pt] font-normal text-neutral-600">{<InlineText text={e.url} />}</span>}
                        </p>
                        {e.dates && <p className="shrink-0 text-[9pt] text-neutral-600">{e.dates}</p>}
                    </div>
                    {e.location && <p className="text-[9pt] text-neutral-600">{e.location}</p>}
                    <RichText text={e.description} className="mt-1 space-y-1" linkColor={accent} />
                </div>
            ))}
        </div>
    );
}

export default function ClassicTemplate({ content, accent }: { content: ResumeContent; accent: string }) {
    const { personal } = content;
    const contacts = contactItems(personal);

    return (
        <div className="px-[18mm] py-[16mm] font-sans text-[10pt] leading-snug">
            <header className="text-center">
                <ResumePhoto url={personal.photo_url} className="mx-auto mb-3 size-[30mm] rounded-full" />
                <h1 className="text-[22pt] font-bold tracking-tight">{personal.full_name || 'Your Name'}</h1>
                {personal.headline && (
                    <p className="mt-0.5 text-[12pt]" style={{ color: accent }}>
                        {personal.headline}
                    </p>
                )}
                {contacts.length > 0 && <ContactLine items={contacts} sep="  •  " className="mt-2 text-[9pt] text-neutral-600" />}
            </header>

            {buildSections(content).map((section) => (
                <section key={section.key} className="mt-5 break-inside-avoid-page">
                    <h2 className="mb-2 border-b pb-1 text-[11pt] font-bold tracking-wider uppercase" style={{ color: accent, borderColor: accent }}>
                        {section.title}
                    </h2>
                    <Body section={section} accent={accent} />
                </section>
            ))}
        </div>
    );
}
