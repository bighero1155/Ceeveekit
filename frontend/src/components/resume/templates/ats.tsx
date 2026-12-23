import { InlineText, RichText } from '@/components/resume/helpers';
import { buildSections, contactItems } from '@/lib/sections';
import { type ResumeContent } from '@/types/resume';

/**
 * Built for applicant tracking systems: one column, standard headings, black
 * text, no photo, no colours. Every line reads top to bottom in order, which
 * is how the software parses it. (The accent colour is ignored on purpose.)
 */
export const ATS_TITLES = { experience: 'Work Experience' };

export default function AtsTemplate({ content }: { content: ResumeContent; accent: string }) {
    const { personal } = content;
    const contacts = contactItems(personal);

    return (
        <div className="px-[18mm] py-[15mm] font-sans text-[10.5pt] leading-snug text-black">
            <header>
                <h1 className="text-[18pt] font-bold">{personal.full_name || 'Your Name'}</h1>
                {personal.headline && <p className="text-[11pt]">{personal.headline}</p>}
                {contacts.length > 0 && <p className="mt-1 text-[10pt]">{contacts.join(' | ')}</p>}
            </header>

            {buildSections(content, ATS_TITLES).map((section) => (
                <section key={section.key} className="mt-4 break-inside-avoid-page">
                    <h2 className="mb-1.5 border-b border-black pb-0.5 text-[11pt] font-bold uppercase">{section.title}</h2>
                    {section.kind === 'text' && <RichText text={section.text} className="space-y-1" />}
                    {section.kind === 'groups' && (
                        <div className="space-y-0.5">
                            {section.groups.map((g) => (
                                <p key={g.id}>
                                    {g.label && <span className="font-bold">{g.label}: </span>}
                                    {g.items.join(', ')}
                                </p>
                            ))}
                        </div>
                    )}
                    {section.kind === 'entries' && (
                        <div className="space-y-2.5">
                            {section.entries.map((e) => (
                                <div key={e.id} className="break-inside-avoid">
                                    <p className="font-bold">{e.title}</p>
                                    {(e.subtitle || e.location || e.dates) && <p>{[e.subtitle, e.location, e.dates].filter(Boolean).join(' | ')}</p>}
                                    {e.url && (
                                        <p>
                                            <InlineText text={e.url} />
                                        </p>
                                    )}
                                    <RichText text={e.description} className="mt-0.5 space-y-0.5" />
                                </div>
                            ))}
                        </div>
                    )}
                </section>
            ))}
        </div>
    );
}
