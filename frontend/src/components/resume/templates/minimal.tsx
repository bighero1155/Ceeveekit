import { ContactLine, InlineText, RichText } from '@/components/resume/helpers';
import { ResumePhoto } from '@/components/resume/resume-photo';
import { buildSections, contactItems } from '@/lib/sections';
import { type ResumeContent } from '@/types/resume';

export const MINIMAL_TITLES = { summary: 'About' };

export default function MinimalTemplate({ content, accent }: { content: ResumeContent; accent: string }) {
    const { personal } = content;
    const contacts = contactItems(personal);

    return (
        <div className="px-[20mm] py-[18mm] font-serif text-[10pt] leading-relaxed text-neutral-800">
            <header className="flex items-start justify-between gap-6">
                <div className="min-w-0">
                    <h1 className="text-[26pt] font-light tracking-tight text-neutral-900">{personal.full_name || 'Your Name'}</h1>
                    {personal.headline && <p className="text-[11pt] text-neutral-500 italic">{personal.headline}</p>}
                    {contacts.length > 0 && <ContactLine items={contacts} sep="   ·   " className="mt-3 text-[9pt] text-neutral-500" />}
                </div>
                <ResumePhoto url={personal.photo_url} className="size-[30mm] rounded-sm" />
            </header>

            {buildSections(content, MINIMAL_TITLES).map((section) => (
                <section key={section.key} className="mt-6 grid break-inside-avoid-page grid-cols-[32mm_1fr] gap-4">
                    <h2 className="pt-0.5 text-[8.5pt] tracking-[0.2em] uppercase" style={{ color: accent }}>
                        {section.title}
                    </h2>
                    <div className="space-y-3">
                        {section.kind === 'text' && <RichText text={section.text} className="space-y-1" linkColor={accent} />}
                        {section.kind === 'groups' &&
                            section.groups.map((g) => (
                                <p key={g.id}>
                                    {g.label && <span className="font-semibold text-neutral-900">{g.label} — </span>}
                                    {g.items.join(', ')}
                                </p>
                            ))}
                        {section.kind === 'entries' &&
                            section.entries.map((e) => (
                                <div key={e.id} className="break-inside-avoid">
                                    <p>
                                        <span className="font-semibold text-neutral-900">{e.title}</span>
                                        {e.subtitle && <span>, {e.subtitle}</span>}
                                    </p>
                                    {(e.dates || e.location || e.url) && (
                                        <p className="text-[8.5pt] text-neutral-500">
                                            {[e.dates, e.location].filter(Boolean).join(' · ')}
                                            {e.url && (
                                                <>
                                                    {(e.dates || e.location) && ' · '}
                                                    <InlineText text={e.url} />
                                                </>
                                            )}
                                        </p>
                                    )}
                                    <RichText text={e.description} className="mt-1 space-y-1" linkColor={accent} />
                                </div>
                            ))}
                    </div>
                </section>
            ))}
        </div>
    );
}
