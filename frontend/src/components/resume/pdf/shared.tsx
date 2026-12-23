/**
 * Building blocks for the PDF templates (@react-pdf/renderer). These mirror
 * the on-screen templates in ../templates: when you change how a template
 * looks, change its PDF twin too.
 *
 * The sans-serif font is Instrument Sans, the same one the app and preview
 * use, embedded in the PDF. Minimal uses the PDF's built-in Times.
 */
import { inlineParts, textBlocks, toHref } from '@/lib/rich-text';
import sans400i from '@fontsource/instrument-sans/files/instrument-sans-latin-400-italic.woff';
import sans400 from '@fontsource/instrument-sans/files/instrument-sans-latin-400-normal.woff';
import sans600 from '@fontsource/instrument-sans/files/instrument-sans-latin-600-normal.woff';
import sans700 from '@fontsource/instrument-sans/files/instrument-sans-latin-700-normal.woff';
import { Font, Image, Link, Text, View, type Styles } from '@react-pdf/renderer';

type Style = Styles[string];

const SANS = 'Instrument Sans';

Font.register({
    family: SANS,
    fonts: [
        { src: sans400, fontWeight: 400 },
        { src: sans400i, fontWeight: 400, fontStyle: 'italic' },
        { src: sans600, fontWeight: 600 },
        { src: sans700, fontWeight: 700 },
    ],
});

// Don't split words with hyphens at line ends: names and tools read badly that way.
Font.registerHyphenationCallback((word) => [word]);

/** Tailwind's neutral greys, as used by the on-screen templates. */
export const grey = { 500: '#737373', 600: '#525252', 700: '#404040', 800: '#262626', 900: '#171717' };

export const fonts = { sans: SANS, serif: 'Times-Roman', serifBold: 'Times-Bold', serifItalic: 'Times-Italic' };

export const sans = { fontFamily: SANS } as const;
export const bold = { fontFamily: SANS, fontWeight: 700 } as const;
export const semibold = { fontFamily: SANS, fontWeight: 600 } as const;
export const italic = { fontFamily: SANS, fontStyle: 'italic' } as const;

/** One line with **bold** and links. `boldStyle` lets the serif template use Times-Bold. */
export function PdfInline({ text, linkColor, boldStyle = semibold }: { text: string; linkColor?: string; boldStyle?: Style }) {
    return (
        <>
            {inlineParts(text).map((part, i) =>
                part.href ? (
                    <Link key={i} src={part.href} style={{ color: linkColor ?? 'inherit', textDecoration: 'underline' }}>
                        {part.text}
                    </Link>
                ) : part.bold ? (
                    <Text key={i} style={boldStyle}>
                        {part.text}
                    </Text>
                ) : (
                    part.text
                ),
            )}
        </>
    );
}

/** Paragraphs and bullet lists, same rules as the on-screen RichText. */
export function PdfRichText({
    text,
    style,
    gap = 2,
    linkColor,
    boldStyle,
}: {
    text: string;
    style?: Style;
    gap?: number;
    linkColor?: string;
    boldStyle?: Style;
}) {
    const blocks = textBlocks(text);
    if (blocks.length === 0) return null;

    return (
        <View style={[{ gap }, style ?? {}]}>
            {blocks.map((block, i) =>
                block.type === 'p' ? (
                    <Text key={i}>
                        <PdfInline text={block.text} linkColor={linkColor} boldStyle={boldStyle} />
                    </Text>
                ) : (
                    <View key={i} style={{ gap: 1 }}>
                        {block.items.map((item, j) => (
                            <View key={j} style={{ flexDirection: 'row', paddingLeft: 6 }}>
                                <Text style={{ width: 10 }}>•</Text>
                                <Text style={{ flex: 1 }}>
                                    <PdfInline text={item} linkColor={linkColor} boldStyle={boldStyle} />
                                </Text>
                            </View>
                        ))}
                    </View>
                ),
            )}
        </View>
    );
}

/** A contact detail that is clickable in the PDF when it's an email or web address. */
/**
 * A contact detail, clickable when it is an email or web address. react-pdf
 * draws links black unless told otherwise ("inherit" isn't supported), so
 * pass the colour of the surrounding text.
 */
export function PdfContact({ value, color }: { value: string; color?: string }) {
    const href = toHref(value);
    return href ? (
        <Link src={href} style={{ color: color ?? grey[900], textDecoration: 'none' }}>
            {value}
        </Link>
    ) : (
        <>{value}</>
    );
}

/** Contact details joined by `sep`, inside one Text. */
export function PdfContactLine({ items, sep, style }: { items: string[]; sep: string; style?: Style }) {
    const color = typeof style?.color === 'string' ? style.color : undefined;
    return (
        <Text style={style}>
            {items.map((item, i) => (
                <Text key={item}>
                    {i > 0 && sep}
                    <PdfContact value={item} color={color} />
                </Text>
            ))}
        </Text>
    );
}

/** The photo, already downloaded as a data: URL (PDFs can't load it from Drive themselves). */
export function PdfPhoto({ src, style }: { src: string | null; style: Style }) {
    return src ? <Image src={src} style={[{ objectFit: 'cover' }, style]} /> : null;
}

/** The accent colour made see-through (PDF version of helpers.tint). */
export { tint } from '@/components/resume/helpers';
