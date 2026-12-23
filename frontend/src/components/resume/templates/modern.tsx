import { ContactLink, InlineText, RichText } from '@/components/resume/helpers';
import { ResumePhoto } from '@/components/resume/resume-photo';
import { buildSections, splitColumns, type Section } from '@/lib/sections';
import { type ResumeContent, type SectionKey } from '@/types/resume';

/** Sections that go in the coloured sidebar; everything else is in the main column. */
export const MODERN_SIDEBAR: SectionKey[] = ['skills', 'languages', 'education', 'certifications'];
export const MODERN_TITLES = { summary: 'Profile' };

function MainSection({ section, accent }: { section: Section; accent: string }) {
    return (
        <section className="mt-6 break-inside-avoid-page first:mt-0">
            <h2 className="mb-3 flex items-center gap-2 text-[12pt] font-bold" style={{ color: accent }}>
                <span className="inline-block h-[3px] w-5 rounded" style={{ backgroundColor: accent }} />
                {section.title}
            </h2>
            {section.kind === 'text' && <RichText text={section.text} className="space-y-1 text-neutral-700" linkColor={accent} />}
            {section.kind === 'groups' && (
                <div className="space-y-1">
                    {section.groups.map((g) => (
                        <p key={g.id}>
                            {g.label && <span className="font-bold">{g.label}: </span>}
                            {g.items.join(', ')}
                        </p>
                    ))}
                </div>
            )}
            {section.kind === 'entries' && (
                <div className="space-y-4">
                    {section.entries.map((e) => (
                        <div key={e.id} className="break-inside-avoid">
                            <p className="font-bold">{e.title}</p>
                            {(e.subtitle || e.location || e.dates) && (
                                <p className="text-[9pt] text-neutral-600">{[e.subtitle, e.location, e.dates].filter(Boolean).join('  |  ')}</p>
                            )}
                            {e.url && (
                                <p className="text-[9pt]">
                                    <InlineText text={e.url} linkColor={accent} />
                                </p>
                            )}
                            <RichText text={e.description} className="mt-1 space-y-1 text-neutral-700" linkColor={accent} />
                        </div>
                    ))}
                </div>
            )}
        </section>
    );
}

function SideSection({ section }: { section: Section }) {
    return (
        <section className="mt-6">
            <h2 className="mb-2 text-[9pt] font-bold tracking-widest uppercase opacity-80">{section.title}</h2>
            <div className="space-y-2 text-[9pt]">
                {section.kind === 'text' && <RichText text={section.text} className="space-y-1" linkColor="white" />}
                {section.kind === 'groups' &&
                    section.groups.map((g) => (
                        <div key={g.id}>
                            {g.label && <p className="font-semibold">{g.label}</p>}
                            <p className="opacity-90">{g.items.join(', ')}</p>
                        </div>
                    ))}
                {section.kind === 'entries' &&
                    section.entries.map((e) => (
                        <div key={e.id}>
                            <p className="font-semibold">{e.title}</p>
                            {e.subtitle && <p className="opacity-90">{e.subtitle}</p>}
                            {e.dates && <p className="text-[8pt] opacity-70">{e.dates}</p>}
                            <RichText text={e.description} className="space-y-0.5 opacity-90" linkColor="white" />
                        </div>
                    ))}
            </div>
        </section>
    );
}

export default function ModernTemplate({ content, accent }: { content: ResumeContent; accent: string }) {
    const { personal } = content;
    const contact = [
        ['Email', personal.email],
        ['Phone', personal.phone],
        ['Location', personal.location],
        ['Website', personal.website],
        ['LinkedIn', personal.linkedin],
    ].filter(([, v]) => v.trim());
    const { main, side } = splitColumns(buildSections(content, MODERN_TITLES), MODERN_SIDEBAR);

    return (
        <div className="grid min-h-[var(--paper-height,297mm)] grid-cols-[68mm_1fr] font-sans text-[10pt] leading-snug">
            <aside className="px-[8mm] py-[14mm] text-white" style={{ backgroundColor: accent }}>
                <ResumePhoto url={personal.photo_url} className="mx-auto mb-5 size-[38mm] rounded-full border-2 border-white/80" />
                <h1 className="text-[20pt] leading-tight font-bold">{personal.full_name || 'Your Name'}</h1>
                {personal.headline && <p className="mt-1 text-[11pt] opacity-90">{personal.headline}</p>}

                {contact.length > 0 && (
                    <section className="mt-6">
                        <h2 className="mb-2 text-[9pt] font-bold tracking-widest uppercase opacity-80">Contact</h2>
                        <div className="space-y-2 text-[9pt]">
                            {contact.map(([label, value]) => (
                                <div key={label}>
                                    <p className="text-[8pt] opacity-70">{label}</p>
                                    <ContactLink value={value} className="break-words" />
                                </div>
                            ))}
                        </div>
                    </section>
                )}

                {side.map((s) => (
                    <SideSection key={s.key} section={s} />
                ))}
            </aside>

            <main className="px-[10mm] py-[14mm]">
                {main.map((s) => (
                    <MainSection key={s.key} section={s} accent={accent} />
                ))}
            </main>
        </div>
    );
}
