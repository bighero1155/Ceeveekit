import { fonts, grey, PdfContactLine, PdfInline, PdfPhoto, PdfRichText } from '@/components/resume/pdf/shared';
import { type PdfTemplateProps } from '@/components/resume/pdf/types';
import { MINIMAL_TITLES } from '@/components/resume/templates/minimal';
import { buildSections, contactItems } from '@/lib/sections';
import { Page, Text, View } from '@react-pdf/renderer';

const strong = { fontFamily: fonts.serifBold, color: grey[900] };
const meta = { fontSize: 8.5, color: grey[500] };

export default function MinimalPdf({ content, accent, photo, size }: PdfTemplateProps) {
    const { personal } = content;
    const contacts = contactItems(personal);

    return (
        <Page
            size={size}
            style={{ paddingHorizontal: '20mm', paddingVertical: '18mm', fontFamily: fonts.serif, fontSize: 10, lineHeight: 1.5, color: grey[800] }}
        >
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 16 }}>
                <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 26, lineHeight: 1.2, color: grey[900] }}>{personal.full_name || 'Your Name'}</Text>
                    {personal.headline && <Text style={{ fontFamily: fonts.serifItalic, fontSize: 11, color: grey[500] }}>{personal.headline}</Text>}
                    {contacts.length > 0 && <PdfContactLine items={contacts} sep="   ·   " style={{ fontSize: 9, color: grey[500], marginTop: 8 }} />}
                </View>
                <PdfPhoto src={photo} style={{ width: '30mm', height: '30mm', borderRadius: 2 }} />
            </View>

            {buildSections(content, MINIMAL_TITLES).map((section) => (
                <View key={section.key} style={{ flexDirection: 'row', gap: 12, marginTop: 16 }}>
                    <Text
                        minPresenceAhead={40}
                        style={{ width: '32mm', fontSize: 8.5, letterSpacing: 1.7, textTransform: 'uppercase', color: accent, paddingTop: 1 }}
                    >
                        {section.title}
                    </Text>
                    <View style={{ flex: 1, gap: 8 }}>
                        {section.kind === 'text' && <PdfRichText text={section.text} linkColor={accent} boldStyle={strong} />}
                        {section.kind === 'groups' &&
                            section.groups.map((g) => (
                                <Text key={g.id}>
                                    {g.label && <Text style={strong}>{g.label} — </Text>}
                                    {g.items.join(', ')}
                                </Text>
                            ))}
                        {section.kind === 'entries' &&
                            section.entries.map((e) => (
                                <View key={e.id} wrap={false}>
                                    <Text>
                                        <Text style={strong}>{e.title}</Text>
                                        {e.subtitle && <Text>, {e.subtitle}</Text>}
                                    </Text>
                                    {(e.dates || e.location || e.url) && (
                                        <Text style={meta}>
                                            {[e.dates, e.location].filter(Boolean).join(' · ')}
                                            {e.url && (e.dates || e.location) && ' · '}
                                            {e.url && <PdfInline text={e.url} />}
                                        </Text>
                                    )}
                                    <PdfRichText text={e.description} style={{ marginTop: 3 }} linkColor={accent} boldStyle={strong} />
                                </View>
                            ))}
                    </View>
                </View>
            ))}
        </Page>
    );
}
