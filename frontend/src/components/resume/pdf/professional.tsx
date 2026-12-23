import { bold, grey, italic, PdfContact, PdfInline, PdfPhoto, PdfRichText, sans } from '@/components/resume/pdf/shared';
import { type PdfTemplateProps } from '@/components/resume/pdf/types';
import { PROFESSIONAL_TITLES } from '@/components/resume/templates/professional';
import { buildSections, contactItems } from '@/lib/sections';
import { Page, Text, View } from '@react-pdf/renderer';

export default function ProfessionalPdf({ content, accent, photo, size }: PdfTemplateProps) {
    const { personal } = content;
    const contacts = contactItems(personal);

    return (
        <Page size={size} style={{ ...sans, paddingHorizontal: '16mm', paddingVertical: '14mm', fontSize: 9.5, lineHeight: 1.35, color: grey[900] }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, borderBottomWidth: 3, borderBottomColor: accent, paddingBottom: 9 }}>
                <PdfPhoto src={photo} style={{ width: '26mm', height: '26mm', borderRadius: 3 }} />
                <View style={{ flex: 1 }}>
                    <Text style={{ ...bold, fontSize: 22, lineHeight: 1.2, color: accent }}>{personal.full_name || 'Your Name'}</Text>
                    {personal.headline && <Text style={{ ...bold, fontSize: 11, color: grey[700] }}>{personal.headline}</Text>}
                </View>
                {contacts.length > 0 && (
                    <View style={{ alignItems: 'flex-end', fontSize: 8.5, color: grey[700], gap: 1 }}>
                        {contacts.map((c) => (
                            <Text key={c}>
                                <PdfContact value={c} color={grey[700]} />
                            </Text>
                        ))}
                    </View>
                )}
            </View>

            {buildSections(content, PROFESSIONAL_TITLES).map((section) => (
                <View key={section.key} style={{ marginTop: 11 }}>
                    <View minPresenceAhead={40} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                        <Text style={{ ...bold, fontSize: 10, letterSpacing: 1.5, textTransform: 'uppercase', color: accent }}>{section.title}</Text>
                        <View style={{ flex: 1, height: 0.75, backgroundColor: '#d4d4d4' }} />
                    </View>
                    {section.kind === 'text' && <PdfRichText text={section.text} linkColor={accent} />}
                    {section.kind === 'groups' && (
                        <View style={{ gap: 2 }}>
                            {section.groups.map((g) => (
                                <View key={g.id} style={{ flexDirection: 'row', gap: 10 }}>
                                    {g.label && <Text style={{ ...bold, width: '32mm' }}>{g.label}</Text>}
                                    <Text style={{ flex: 1 }}>{g.items.join(', ')}</Text>
                                </View>
                            ))}
                        </View>
                    )}
                    {section.kind === 'entries' && (
                        <View style={{ gap: 7 }}>
                            {section.entries.map((e) => (
                                <View key={e.id} wrap={false}>
                                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}>
                                        <Text style={{ ...bold, flex: 1 }}>{e.title}</Text>
                                        {e.dates && <Text style={{ ...bold, fontSize: 9 }}>{e.dates}</Text>}
                                    </View>
                                    {(e.subtitle || e.location) && (
                                        <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12, color: grey[600] }}>
                                            <Text style={{ ...italic, flex: 1 }}>{e.subtitle}</Text>
                                            {e.location && <Text style={{ ...italic, fontSize: 9 }}>{e.location}</Text>}
                                        </View>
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
                    )}
                </View>
            ))}
        </Page>
    );
}
