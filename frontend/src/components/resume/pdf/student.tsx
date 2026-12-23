import { bold, grey, PdfContactLine, PdfInline, PdfPhoto, PdfRichText, sans, semibold, tint } from '@/components/resume/pdf/shared';
import { type PdfTemplateProps } from '@/components/resume/pdf/types';
import { STUDENT_TITLES } from '@/components/resume/templates/student';
import { buildSections, contactItems } from '@/lib/sections';
import { Page, Text, View } from '@react-pdf/renderer';

export default function StudentPdf({ content, accent, photo, size }: PdfTemplateProps) {
    const { personal } = content;
    const contacts = contactItems(personal);

    return (
        <Page size={size} style={{ ...sans, paddingHorizontal: '18mm', paddingVertical: '15mm', fontSize: 10, lineHeight: 1.35, color: grey[900] }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
                <PdfPhoto src={photo} style={{ width: '30mm', height: '30mm', borderRadius: 5 }} />
                <View style={{ flex: 1 }}>
                    <Text style={{ ...bold, fontSize: 22, lineHeight: 1.2 }}>{personal.full_name || 'Your Name'}</Text>
                    {personal.headline && <Text style={{ ...semibold, fontSize: 12, lineHeight: 1.3, color: accent }}>{personal.headline}</Text>}
                    {contacts.length > 0 && <PdfContactLine items={contacts} sep="  •  " style={{ fontSize: 9, color: grey[600], marginTop: 4 }} />}
                </View>
            </View>

            {buildSections(content, STUDENT_TITLES).map((section) => (
                <View key={section.key} style={{ marginTop: 13 }}>
                    <Text
                        minPresenceAhead={40}
                        style={{
                            ...bold,
                            fontSize: 11,
                            color: accent,
                            backgroundColor: tint(accent, 0.08),
                            borderLeftWidth: 4,
                            borderLeftColor: accent,
                            paddingVertical: 2,
                            paddingHorizontal: 6,
                            marginBottom: 6,
                        }}
                    >
                        {section.title}
                    </Text>
                    <View style={{ gap: 8, paddingHorizontal: 3 }}>
                        {section.kind === 'text' && <PdfRichText text={section.text} linkColor={accent} />}
                        {section.kind === 'groups' &&
                            section.groups.map((g) => (
                                <Text key={g.id}>
                                    {g.label && <Text style={semibold}>{g.label}: </Text>}
                                    {g.items.join(', ')}
                                </Text>
                            ))}
                        {section.kind === 'entries' &&
                            section.entries.map((e) => (
                                <View key={e.id} wrap={false}>
                                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}>
                                        <Text style={{ ...semibold, flex: 1 }}>{e.title}</Text>
                                        {e.dates && <Text style={{ fontSize: 9, color: grey[600] }}>{e.dates}</Text>}
                                    </View>
                                    {(e.subtitle || e.location) && (
                                        <Text style={{ color: grey[700] }}>{[e.subtitle, e.location].filter(Boolean).join(', ')}</Text>
                                    )}
                                    {e.url && (
                                        <Text style={{ fontSize: 9, color: grey[600] }}>
                                            <PdfInline text={e.url} />
                                        </Text>
                                    )}
                                    <PdfRichText text={e.description} style={{ marginTop: 3 }} gap={1} linkColor={accent} />
                                </View>
                            ))}
                    </View>
                </View>
            ))}
        </Page>
    );
}
