import { useConfirm } from '@/components/confirm-dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { sectionTitle } from '@/lib/sections';
import { emptyCustomItem, newId, type BuiltInSection, type ResumeContent, type SectionKey } from '@/types/resume';
import { ArrowDown, ArrowUp, Eye, EyeOff, Plus, Trash2 } from 'lucide-react';

/**
 * Lists every section with controls to reorder, hide, rename and (for custom
 * sections) delete it. Order and visibility live in `content.layout`.
 */
export default function SectionsPanel({
    content,
    onChange,
    templateTitles,
}: {
    content: ResumeContent;
    onChange: (patch: Partial<ResumeContent>) => void;
    templateTitles: Partial<Record<BuiltInSection, string>>;
}) {
    const { layout } = content;
    const { confirm } = useConfirm();
    const hidden = new Set(layout.hidden);

    const move = (from: number, to: number) => {
        const order = [...layout.order];
        const [key] = order.splice(from, 1);
        order.splice(to, 0, key);
        onChange({ layout: { ...layout, order } });
    };

    const toggle = (key: SectionKey) =>
        onChange({ layout: { ...layout, hidden: hidden.has(key) ? layout.hidden.filter((k) => k !== key) : [...layout.hidden, key] } });

    const rename = (key: SectionKey, title: string) => {
        if (key.startsWith('custom:')) {
            onChange({ custom: content.custom.map((s) => (`custom:${s.id}` === key ? { ...s, title } : s)) });
            return;
        }
        const titles = { ...layout.titles };
        if (title === '') delete titles[key];
        else titles[key] = title;
        onChange({ layout: { ...layout, titles } });
    };

    const addCustom = () => {
        const id = newId();
        onChange({
            custom: [...content.custom, { id, title: '', items: [emptyCustomItem()] }],
            layout: { ...layout, order: [...layout.order, `custom:${id}`] },
        });
    };

    const removeCustom = async (key: SectionKey) => {
        const section = content.custom.find((s) => `custom:${s.id}` === key);
        if (!section) return;
        const filled = section.items.some((it) => it.title || it.subtitle || it.description);
        if (filled) {
            const ok = await confirm({
                title: 'Delete this section?',
                description: (
                    <>
                        <span className="text-foreground font-medium">{section.title || 'Untitled section'}</span> and everything in it will be
                        removed from this resume.
                    </>
                ),
                confirmLabel: 'Delete section',
                tone: 'destructive',
                icon: Trash2,
            });
            if (!ok) return;
        }

        const titles = { ...layout.titles };
        delete titles[key];
        onChange({
            custom: content.custom.filter((s) => s !== section),
            layout: { order: layout.order.filter((k) => k !== key), hidden: layout.hidden.filter((k) => k !== key), titles },
        });
    };

    return (
        <div className="space-y-2">
            <p className="text-muted-foreground text-sm">
                Use the arrows to change the order on the page. Hidden sections keep their content. Type in a box to rename a heading.
            </p>
            <ul className="space-y-1.5">
                {layout.order.map((key, i) => {
                    const custom = key.startsWith('custom:');
                    const isHidden = hidden.has(key);
                    const value = custom ? (content.custom.find((s) => `custom:${s.id}` === key)?.title ?? '') : (layout.titles[key] ?? '');
                    const placeholder = custom
                        ? 'Section name'
                        : sectionTitle({ ...content, layout: { ...layout, titles: {} } }, key, templateTitles);

                    return (
                        <li key={key} className={`bg-background flex items-center gap-1 rounded-lg border p-1.5 ${isHidden ? 'opacity-60' : ''}`}>
                            <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                className="size-8"
                                disabled={i === 0}
                                onClick={() => move(i, i - 1)}
                                aria-label="Move up"
                            >
                                <ArrowUp className="size-4" />
                            </Button>
                            <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                className="size-8"
                                disabled={i === layout.order.length - 1}
                                onClick={() => move(i, i + 1)}
                                aria-label="Move down"
                            >
                                <ArrowDown className="size-4" />
                            </Button>
                            <Input
                                value={value}
                                placeholder={placeholder}
                                onChange={(e) => rename(key, e.target.value)}
                                className="h-8 flex-1"
                                aria-label={`Heading for ${placeholder}`}
                                maxLength={100}
                            />
                            <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                className="size-8"
                                onClick={() => toggle(key)}
                                aria-label={isHidden ? 'Show section' : 'Hide section'}
                                title={isHidden ? 'Hidden: click to show' : 'Shown: click to hide'}
                            >
                                {isHidden ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                            </Button>
                            {custom && (
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon"
                                    className="text-destructive size-8"
                                    onClick={() => removeCustom(key)}
                                    aria-label="Delete section"
                                >
                                    <Trash2 className="size-4" />
                                </Button>
                            )}
                        </li>
                    );
                })}
            </ul>
            <Button type="button" variant="outline" onClick={addCustom}>
                <Plus /> Add custom section
            </Button>
        </div>
    );
}
