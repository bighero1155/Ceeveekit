import { bold, PdfInline, PdfRichText, sans } from '@/components/resume/pdf/shared';
import { type PdfTemplateProps } from '@/components/resume/pdf/types';
import { ATS_TITLES } from '@/components/resume/templates/ats';
import { buildSections, contactItems } from '@/lib/sections';
import { Page, Text, View } from '@react-pdf/renderer';

/** No photo, no colour: see templates/ats.tsx. */
export default function AtsPdf({ content, size }: PdfTemplateProps) {
    const { personal } = content;
    const contacts = contactItems(personal);

    return (
        <Page size={size} style={{ ...sans, paddingHorizontal: '18mm', paddingVertical: '15mm', fontSize: 10.5, lineHeight: 1.35, color: 'black' }}>
            <Text style={{ ...bold, fontSize: 18, lineHeight: 1.2 }}>{personal.full_name || 'Your Name'}</Text>
            {personal.headline && <Text style={{ fontSize: 11 }}>{personal.headline}</Text>}
            {contacts.length > 0 && <Text style={{ fontSize: 10, marginTop: 3 }}>{contacts.join(' | ')}</Text>}

            {buildSections(content, ATS_TITLES).map((section) => (
                <View key={section.key} style={{ marginTop: 11 }}>
                    <Text
                        minPresenceAhead={40}
                        style={{
                            ...bold,
                            fontSize: 11,
                            textTransform: 'uppercase',
                            borderBottomWidth: 1,
                            borderBottomColor: 'black',
                            paddingBottom: 1,
                            marginBottom: 5,
                        }}
                    >
                        {section.title}
                    </Text>
                    {section.kind === 'text' && <PdfRichText text={section.text} linkColor="black" />}
                    {section.kind === 'groups' && (
                        <View style={{ gap: 1 }}>
                            {section.groups.map((g) => (
                                <Text key={g.id}>
                                    {g.label && <Text style={bold}>{g.label}: </Text>}
                                    {g.items.join(', ')}
                                </Text>
                            ))}
                        </View>
                    )}
                    {section.kind === 'entries' && (
                        <View style={{ gap: 7 }}>
                            {section.entries.map((e) => (
                                <View key={e.id} wrap={false}>
                                    <Text style={bold}>{e.title}</Text>
                                    {(e.subtitle || e.location || e.dates) && (
                                        <Text>{[e.subtitle, e.location, e.dates].filter(Boolean).join(' | ')}</Text>
                                    )}
                                    {e.url && (
                                        <Text>
                                            <PdfInline text={e.url} linkColor="black" />
                                        </Text>
                                    )}
                                    <PdfRichText text={e.description} style={{ marginTop: 2 }} gap={1} linkColor="black" />
                                </View>
                            ))}
                        </View>
                    )}
                </View>
            ))}
        </Page>
    );
}
