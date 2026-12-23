import { ContactLine, InlineText, RichText, tint } from '@/components/resume/helpers';
import { ResumePhoto } from '@/components/resume/resume-photo';
import { buildSections, contactItems, splitColumns, type Section } from '@/lib/sections';
import { type ResumeContent, type SectionKey } from '@/types/resume';

export const CREATIVE_SIDEBAR: SectionKey[] = ['skills', 'languages', 'education', 'certifications', 'awards'];
export const CREATIVE_TITLES = { summary: 'About me', projects: 'Selected work' };

function Heading({ accent, children }: { accent: string; children: string }) {
    return (
        <h2 className="mb-2.5 flex items-center gap-2 text-[12pt] font-bold" style={{ color: accent }}>
            <span className="inline-block size-2 rounded-full" style={{ backgroundColor: accent }} />
            {children}
        </h2>
    );
}

function MainSection({ section, accent }: { section: Section; accent: string }) {
    return (
        <section className="break-inside-avoid-page">
            <Heading accent={accent}>{section.title}</Heading>
            {section.kind === 'text' && <RichText text={section.text} className="space-y-1 text-neutral-700" linkColor={accent} />}
            {section.kind === 'groups' && (
                <div className="space-y-1">
                    {section.groups.map((g) => (
                        <p key={g.id}>
                            {g.label && <span className="font-semibold">{g.label}: </span>}
                            {g.items.join(', ')}
                        </p>
                    ))}
                </div>
            )}
            {section.kind === 'entries' && (
                <div className="space-y-3.5">
                    {section.entries.map((e) => (
                        <div key={e.id} className="break-inside-avoid border-l-2 pl-3" style={{ borderColor: tint(accent, 0.35) }}>
                            <p className="font-bold">{e.title}</p>
                            {(e.subtitle || e.location || e.dates) && (
                                <p className="text-[9pt] text-neutral-600">
                                    {[e.subtitle, e.location].filter(Boolean).join(', ')}
                                    {e.dates && <span style={{ color: accent }}>{(e.subtitle || e.location ? '  ·  ' : '') + e.dates}</span>}
                                </p>
                            )}
                            {e.url && (
                                <p className="text-[9pt]">
                                    <InlineText text={e.url} linkColor={accent} />
                                </p>
                            )}
                            <RichText text={e.description} className="mt-1 space-y-0.5 text-neutral-700" linkColor={accent} />
                        </div>
                    ))}
                </div>
            )}
        </section>
    );
}

function SideSection({ section, accent }: { section: Section; accent: string }) {
    return (
        <section>
            <Heading accent={accent}>{section.title}</Heading>
            {section.kind === 'text' && <RichText text={section.text} className="space-y-1 text-[9pt] text-neutral-700" linkColor={accent} />}
            {section.kind === 'groups' && (
                <div className="space-y-3">
                    {section.groups.map((g) => (
                        <div key={g.id}>
                            {g.label && <p className="mb-1 text-[9pt] font-semibold">{g.label}</p>}
                            <div className="flex flex-wrap gap-1">
                                {g.items.map((item) => (
                                    <span
                                        key={item}
                                        className="rounded-full px-2 py-0.5 text-[8.5pt]"
                                        style={{ backgroundColor: tint(accent, 0.12), color: accent }}
                                    >
                                        {item}
                                    </span>
                                ))}
                            </div>
                        </div>
                    ))}
                </div>
            )}
            {section.kind === 'entries' && (
                <div className="space-y-2.5 text-[9pt]">
                    {section.entries.map((e) => (
                        <div key={e.id} className="break-inside-avoid">
                            <p className="font-semibold">{e.title}</p>
                            {e.subtitle && <p className="text-neutral-700">{e.subtitle}</p>}
                            {e.dates && <p className="text-neutral-500">{e.dates}</p>}
                            <RichText text={e.description} className="mt-0.5 space-y-0.5 text-neutral-700" linkColor={accent} />
                        </div>
                    ))}
                </div>
            )}
        </section>
    );
}

export default function CreativeTemplate({ content, accent }: { content: ResumeContent; accent: string }) {
    const { personal } = content;
    const contacts = contactItems(personal);
    const { main, side } = splitColumns(buildSections(content, CREATIVE_TITLES), CREATIVE_SIDEBAR);

    return (
        <div className="min-h-[var(--paper-height,297mm)] font-sans text-[10pt] leading-snug text-neutral-900">
            <header className="flex items-center gap-6 px-[14mm] py-[10mm] text-white" style={{ backgroundColor: accent }}>
                <ResumePhoto url={personal.photo_url} className="size-[32mm] rounded-full border-4 border-white/70" />
                <div className="min-w-0">
                    <h1 className="text-[26pt] leading-none font-extrabold tracking-tight">{personal.full_name || 'Your Name'}</h1>
                    {personal.headline && <p className="mt-1.5 text-[12pt] font-medium opacity-90">{personal.headline}</p>}
                    {contacts.length > 0 && <ContactLine items={contacts} sep="   /   " className="mt-3 text-[8.5pt] opacity-85" />}
                </div>
            </header>

            <div className="grid grid-cols-[1fr_62mm] gap-[8mm] px-[14mm] py-[9mm]">
                <main className="space-y-6">
                    {main.map((s) => (
                        <MainSection key={s.key} section={s} accent={accent} />
                    ))}
                </main>
                <aside className="space-y-6">
                    {side.map((s) => (
                        <SideSection key={s.key} section={s} accent={accent} />
                    ))}
                </aside>
            </div>
        </div>
    );
}
