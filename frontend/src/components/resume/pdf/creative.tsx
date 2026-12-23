import { bold, grey, PdfContactLine, PdfInline, PdfPhoto, PdfRichText, sans, semibold, tint } from '@/components/resume/pdf/shared';
import { type PdfTemplateProps } from '@/components/resume/pdf/types';
import { CREATIVE_SIDEBAR, CREATIVE_TITLES } from '@/components/resume/templates/creative';
import { buildSections, contactItems, splitColumns, type Section } from '@/lib/sections';
import { Page, Text, View } from '@react-pdf/renderer';

function Heading({ accent, children }: { accent: string; children: string }) {
    return (
        <View minPresenceAhead={40} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 7 }}>
            <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: accent }} />
            <Text style={{ ...bold, fontSize: 12, color: accent }}>{children}</Text>
        </View>
    );
}

function MainSection({ section, accent }: { section: Section; accent: string }) {
    return (
        <View>
            <Heading accent={accent}>{section.title}</Heading>
            {section.kind === 'text' && <PdfRichText text={section.text} style={{ color: grey[700] }} linkColor={accent} />}
            {section.kind === 'groups' && (
                <View style={{ gap: 2 }}>
                    {section.groups.map((g) => (
                        <Text key={g.id}>
                            {g.label && <Text style={semibold}>{g.label}: </Text>}
                            {g.items.join(', ')}
                        </Text>
                    ))}
                </View>
            )}
            {section.kind === 'entries' && (
                <View style={{ gap: 10 }}>
                    {section.entries.map((e) => (
                        <View key={e.id} wrap={false} style={{ borderLeftWidth: 2, borderLeftColor: tint(accent, 0.35), paddingLeft: 8 }}>
                            <Text style={bold}>{e.title}</Text>
                            {(e.subtitle || e.location || e.dates) && (
                                <Text style={{ fontSize: 9, color: grey[600] }}>
                                    {[e.subtitle, e.location].filter(Boolean).join(', ')}
                                    {e.dates && <Text style={{ color: accent }}>{(e.subtitle || e.location ? '  ·  ' : '') + e.dates}</Text>}
                                </Text>
                            )}
                            {e.url && (
                                <Text style={{ fontSize: 9 }}>
                                    <PdfInline text={e.url} linkColor={accent} />
                                </Text>
                            )}
                            <PdfRichText text={e.description} style={{ marginTop: 3, color: grey[700] }} gap={1} linkColor={accent} />
                        </View>
                    ))}
                </View>
            )}
        </View>
    );
}

function SideSection({ section, accent }: { section: Section; accent: string }) {
    return (
        <View>
            <Heading accent={accent}>{section.title}</Heading>
            {section.kind === 'text' && <PdfRichText text={section.text} style={{ fontSize: 9, color: grey[700] }} linkColor={accent} />}
            {section.kind === 'groups' && (
                <View style={{ gap: 8 }}>
                    {section.groups.map((g) => (
                        <View key={g.id}>
                            {g.label && <Text style={{ ...semibold, fontSize: 9, marginBottom: 3 }}>{g.label}</Text>}
                            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 3 }}>
                                {g.items.map((item) => (
                                    <Text
                                        key={item}
                                        style={{
                                            fontSize: 8.5,
                                            color: accent,
                                            backgroundColor: tint(accent, 0.12),
                                            borderRadius: 8,
                                            paddingVertical: 1.5,
                                            paddingHorizontal: 6,
                                        }}
                                    >
                                        {item}
                                    </Text>
                                ))}
                            </View>
                        </View>
                    ))}
                </View>
            )}
            {section.kind === 'entries' && (
                <View style={{ gap: 7, fontSize: 9 }}>
                    {section.entries.map((e) => (
                        <View key={e.id} wrap={false}>
                            <Text style={semibold}>{e.title}</Text>
                            {e.subtitle && <Text style={{ color: grey[700] }}>{e.subtitle}</Text>}
                            {e.dates && <Text style={{ color: grey[500] }}>{e.dates}</Text>}
                            <PdfRichText text={e.description} style={{ marginTop: 2, color: grey[700] }} gap={1} linkColor={accent} />
                        </View>
                    ))}
                </View>
            )}
        </View>
    );
}

export default function CreativePdf({ content, accent, photo, size }: PdfTemplateProps) {
    const { personal } = content;
    const contacts = contactItems(personal);
    const { main, side } = splitColumns(buildSections(content, CREATIVE_TITLES), CREATIVE_SIDEBAR);

    return (
        // paddingTop gives pages after the first a top margin; the header band
        // pulls itself back up over it on page one.
        <Page size={size} style={{ ...sans, paddingTop: '12mm', paddingBottom: '12mm', fontSize: 10, lineHeight: 1.35, color: grey[900] }}>
            <View
                style={{
                    marginTop: '-12mm',
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 16,
                    paddingHorizontal: '14mm',
                    paddingVertical: '10mm',
                    backgroundColor: accent,
                    color: 'white',
                }}
            >
                <PdfPhoto src={photo} style={{ width: '32mm', height: '32mm', borderRadius: '16mm', borderWidth: 3, borderColor: 'white' }} />
                <View style={{ flex: 1 }}>
                    <Text style={{ ...bold, fontSize: 26, lineHeight: 1.1 }}>{personal.full_name || 'Your Name'}</Text>
                    {personal.headline && (
                        <Text style={{ ...semibold, fontSize: 12, lineHeight: 1.3, opacity: 0.9, marginTop: 3 }}>{personal.headline}</Text>
                    )}
                    {contacts.length > 0 && (
                        <PdfContactLine items={contacts} sep="   /   " style={{ fontSize: 8.5, opacity: 0.85, marginTop: 7, color: 'white' }} />
                    )}
                </View>
            </View>

            <View style={{ flexDirection: 'row', gap: '8mm', paddingHorizontal: '14mm', paddingTop: '9mm' }}>
                <View style={{ flex: 1, gap: 16 }}>
                    {main.map((s) => (
                        <MainSection key={s.key} section={s} accent={accent} />
                    ))}
                </View>
                <View style={{ width: '62mm', gap: 16 }}>
                    {side.map((s) => (
                        <SideSection key={s.key} section={s} accent={accent} />
                    ))}
                </View>
            </View>
        </Page>
    );
}
