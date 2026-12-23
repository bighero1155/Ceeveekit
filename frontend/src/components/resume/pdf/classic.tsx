import { bold, grey, PdfContactLine, PdfInline, PdfPhoto, PdfRichText, sans } from '@/components/resume/pdf/shared';
import { type PdfTemplateProps } from '@/components/resume/pdf/types';
import { buildSections, contactItems, type Section } from '@/lib/sections';
import { Page, Text, View } from '@react-pdf/renderer';

const small = { fontSize: 9, color: grey[600] };

function Body({ section, accent }: { section: Section; accent: string }) {
    if (section.kind === 'text') return <PdfRichText text={section.text} linkColor={accent} />;
    if (section.kind === 'groups')
        return (
            <View style={{ gap: 3 }}>
                {section.groups.map((g) => (
                    <Text key={g.id}>
                        {g.label && <Text style={bold}>{g.label}: </Text>}
                        {g.items.join(', ')}
                    </Text>
                ))}
            </View>
        );

    return (
        <View style={{ gap: 8 }}>
            {section.entries.map((e) => (
                <View key={e.id} wrap={false}>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}>
                        <Text style={{ ...bold, flex: 1 }}>
                            {e.title}
                            {e.subtitle && <Text style={sans}> — {e.subtitle}</Text>}
                            {e.url && (
                                <Text style={{ ...sans, ...small }}>
                                    {'  '}
                                    <PdfInline text={e.url} />
                                </Text>
                            )}
                        </Text>
                        {e.dates && <Text style={small}>{e.dates}</Text>}
                    </View>
                    {e.location && <Text style={small}>{e.location}</Text>}
                    <PdfRichText text={e.description} style={{ marginTop: 3 }} linkColor={accent} />
                </View>
            ))}
        </View>
    );
}

export default function ClassicPdf({ content, accent, photo, size }: PdfTemplateProps) {
    const { personal } = content;
    const contacts = contactItems(personal);

    return (
        <Page size={size} style={{ ...sans, paddingHorizontal: '18mm', paddingVertical: '16mm', fontSize: 10, lineHeight: 1.35, color: grey[900] }}>
            <View style={{ alignItems: 'center', textAlign: 'center' }}>
                <PdfPhoto src={photo} style={{ width: '30mm', height: '30mm', borderRadius: '15mm', marginBottom: 8 }} />
                <Text style={{ ...bold, fontSize: 22, lineHeight: 1.2 }}>{personal.full_name || 'Your Name'}</Text>
                {personal.headline && <Text style={{ fontSize: 12, lineHeight: 1.3, color: accent, marginTop: 2 }}>{personal.headline}</Text>}
                {contacts.length > 0 && <PdfContactLine items={contacts} sep="  •  " style={{ ...small, marginTop: 6 }} />}
            </View>

            {buildSections(content).map((section) => (
                <View key={section.key} style={{ marginTop: 14 }}>
                    {/* Don't leave a heading alone at the bottom of a page. */}
                    <Text
                        minPresenceAhead={40}
                        style={{
                            ...bold,
                            fontSize: 11,
                            letterSpacing: 1,
                            textTransform: 'uppercase',
                            color: accent,
                            borderBottomWidth: 1,
                            borderBottomColor: accent,
                            paddingBottom: 3,
                            marginBottom: 6,
                        }}
                    >
                        {section.title}
                    </Text>
                    <Body section={section} accent={accent} />
                </View>
            ))}
        </Page>
    );
}
