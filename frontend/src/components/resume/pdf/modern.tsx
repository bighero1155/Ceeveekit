import { bold, grey, PdfContact, PdfInline, PdfPhoto, PdfRichText, sans, semibold } from '@/components/resume/pdf/shared';
import { type PdfTemplateProps } from '@/components/resume/pdf/types';
import { MODERN_SIDEBAR, MODERN_TITLES } from '@/components/resume/templates/modern';
import { buildSections, splitColumns, type Section } from '@/lib/sections';
import { Page, Text, View } from '@react-pdf/renderer';
import { type ReactNode } from 'react';

const SIDEBAR = '68mm';

function SideHeading({ children }: { children: ReactNode }) {
    return <Text style={{ ...bold, fontSize: 9, letterSpacing: 1.5, textTransform: 'uppercase', opacity: 0.8, marginBottom: 5 }}>{children}</Text>;
}

function SideSection({ section }: { section: Section }) {
    return (
        <View style={{ marginTop: 16 }}>
            <SideHeading>{section.title}</SideHeading>
            <View style={{ gap: 5, fontSize: 9 }}>
                {section.kind === 'text' && <PdfRichText text={section.text} linkColor="white" />}
                {section.kind === 'groups' &&
                    section.groups.map((g) => (
                        <View key={g.id}>
                            {g.label && <Text style={semibold}>{g.label}</Text>}
                            <Text style={{ opacity: 0.9 }}>{g.items.join(', ')}</Text>
                        </View>
                    ))}
                {section.kind === 'entries' &&
                    section.entries.map((e) => (
                        <View key={e.id} wrap={false}>
                            <Text style={semibold}>{e.title}</Text>
                            {e.subtitle && <Text style={{ opacity: 0.9 }}>{e.subtitle}</Text>}
                            {e.dates && <Text style={{ fontSize: 8, opacity: 0.7 }}>{e.dates}</Text>}
                            <PdfRichText text={e.description} style={{ opacity: 0.9 }} gap={1} linkColor="white" />
                        </View>
                    ))}
            </View>
        </View>
    );
}

function MainSection({ section, accent }: { section: Section; accent: string }) {
    return (
        <View style={{ marginBottom: 16 }}>
            <View minPresenceAhead={40} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 8 }}>
                <View style={{ width: 15, height: 2.5, borderRadius: 1, backgroundColor: accent }} />
                <Text style={{ ...bold, fontSize: 12, color: accent }}>{section.title}</Text>
            </View>
            {section.kind === 'text' && <PdfRichText text={section.text} style={{ color: grey[700] }} linkColor={accent} />}
            {section.kind === 'groups' && (
                <View style={{ gap: 2 }}>
                    {section.groups.map((g) => (
                        <Text key={g.id}>
                            {g.label && <Text style={bold}>{g.label}: </Text>}
                            {g.items.join(', ')}
                        </Text>
                    ))}
                </View>
            )}
            {section.kind === 'entries' && (
                <View style={{ gap: 10 }}>
                    {section.entries.map((e) => (
                        <View key={e.id} wrap={false}>
                            <Text style={bold}>{e.title}</Text>
                            {(e.subtitle || e.location || e.dates) && (
                                <Text style={{ fontSize: 9, color: grey[600] }}>
                                    {[e.subtitle, e.location, e.dates].filter(Boolean).join('  |  ')}
                                </Text>
                            )}
                            {e.url && (
                                <Text style={{ fontSize: 9 }}>
                                    <PdfInline text={e.url} linkColor={accent} />
                                </Text>
                            )}
                            <PdfRichText text={e.description} style={{ marginTop: 3, color: grey[700] }} linkColor={accent} />
                        </View>
                    ))}
                </View>
            )}
        </View>
    );
}

export default function ModernPdf({ content, accent, photo, size }: PdfTemplateProps) {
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
        <Page size={size} style={{ ...sans, paddingVertical: '14mm', fontSize: 10, lineHeight: 1.35, color: grey[900] }}>
            {/* The coloured sidebar runs down every page, even when only the main column continues. */}
            <View fixed style={{ position: 'absolute', top: 0, bottom: 0, left: 0, width: SIDEBAR, backgroundColor: accent }} />

            <View style={{ flexDirection: 'row' }}>
                <View style={{ width: SIDEBAR, paddingHorizontal: '8mm', color: 'white' }}>
                    <PdfPhoto
                        src={photo}
                        style={{
                            width: '38mm',
                            height: '38mm',
                            borderRadius: '19mm',
                            borderWidth: 2,
                            borderColor: 'white',
                            alignSelf: 'center',
                            marginBottom: 14,
                        }}
                    />
                    <Text style={{ ...bold, fontSize: 20, lineHeight: 1.15 }}>{personal.full_name || 'Your Name'}</Text>
                    {personal.headline && <Text style={{ fontSize: 11, opacity: 0.9, marginTop: 3 }}>{personal.headline}</Text>}

                    {contact.length > 0 && (
                        <View style={{ marginTop: 16 }}>
                            <SideHeading>Contact</SideHeading>
                            <View style={{ gap: 5, fontSize: 9 }}>
                                {contact.map(([label, value]) => (
                                    <View key={label}>
                                        <Text style={{ fontSize: 8, opacity: 0.7 }}>{label}</Text>
                                        <Text>
                                            <PdfContact value={value} color="white" />
                                        </Text>
                                    </View>
                                ))}
                            </View>
                        </View>
                    )}

                    {side.map((s) => (
                        <SideSection key={s.key} section={s} />
                    ))}
                </View>

                <View style={{ flex: 1, paddingHorizontal: '10mm' }}>
                    {main.map((s) => (
                        <MainSection key={s.key} section={s} accent={accent} />
                    ))}
                </View>
            </View>
        </Page>
    );
}
