import { DateField } from '@/components/resume/date-field';
import { Field } from '@/components/resume/fields';
import ListItemCard from '@/components/resume/list-item-card';
import { RichTextField } from '@/components/resume/rich-text-field';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import {
    emptyCustomItem,
    emptyItem,
    type CustomSection,
    type ExperienceItem,
    type ListSection,
    type ResumeContent,
    type SectionKey,
} from '@/types/resume';
import { Plus } from 'lucide-react';
import { type ReactNode } from 'react';

/** Looks up a Laravel validation error by its dotted path, e.g. "content.experience.0.position". */
export type ErrorLookup = (path: string) => string | undefined;

type EditorProps = {
    content: ResumeContent;
    onChange: (patch: Partial<ResumeContent>) => void;
    err: ErrorLookup;
};

/**
 * A list of items with add, remove and move buttons. `children` renders the
 * fields of one item; `set` merges a change into that item.
 */
function ItemList<T extends { id: string }>({
    items,
    onChange,
    create,
    addLabel,
    itemLabel,
    children,
}: {
    items: T[];
    onChange: (items: T[]) => void;
    create: () => T;
    addLabel: string;
    itemLabel: (item: T, index: number) => string;
    children: (item: T, set: (patch: Partial<T>) => void, index: number) => ReactNode;
}) {
    const move = (from: number, to: number) => {
        const list = [...items];
        const [item] = list.splice(from, 1);
        list.splice(to, 0, item);
        onChange(list);
    };

    return (
        <>
            {items.map((item, i) => (
                <ListItemCard
                    key={item.id}
                    label={itemLabel(item, i)}
                    index={i}
                    count={items.length}
                    onMove={move}
                    onRemove={() => onChange(items.filter((_, j) => j !== i))}
                >
                    {children(item, (patch) => onChange(items.map((it, j) => (j === i ? { ...it, ...patch } : it))), i)}
                </ListItemCard>
            ))}
            <Button type="button" variant="outline" onClick={() => onChange([...items, create()])}>
                <Plus /> {addLabel}
            </Button>
        </>
    );
}

/** Props shared by every built-in list editor. */
function listProps<S extends ListSection>({ content, onChange }: EditorProps, section: S) {
    return {
        items: content[section] as ResumeContent[S][number][],
        onChange: (items: ResumeContent[S][number][]) => onChange({ [section]: items } as Partial<ResumeContent>),
        create: emptyItem[section] as () => ResumeContent[S][number],
    };
}

const full = 'sm:col-span-2';

function JobFields({
    job,
    set,
    path,
    err,
    labels,
}: {
    job: ExperienceItem;
    set: (patch: Partial<ExperienceItem>) => void;
    path: string;
    err: ErrorLookup;
    labels: { position: string; company: string; current: string; placeholder: string };
}) {
    return (
        <>
            <Field label={labels.position} value={job.position} onChange={(v) => set({ position: v })} error={err(`${path}.position`)} />
            <Field label={labels.company} value={job.company} onChange={(v) => set({ company: v })} error={err(`${path}.company`)} />
            <DateField label="Start" value={job.start_date} onChange={(v) => set({ start_date: v })} error={err(`${path}.start_date`)} />
            <DateField
                label="End"
                value={job.current ? '' : job.end_date}
                onChange={(v) => set({ end_date: v })}
                disabled={job.current}
                error={err(`${path}.end_date`)}
            />
            <Field label="Location" value={job.location} onChange={(v) => set({ location: v })} error={err(`${path}.location`)} />
            <div className="flex items-center gap-2 self-end pb-2">
                <Checkbox id={`current-${job.id}`} checked={job.current} onCheckedChange={(checked) => set({ current: checked === true })} />
                <Label htmlFor={`current-${job.id}`}>{labels.current}</Label>
            </div>
            <RichTextField
                label="Description"
                value={job.description}
                onChange={(v) => set({ description: v })}
                className={full}
                placeholder={labels.placeholder}
                error={err(`${path}.description`)}
            />
        </>
    );
}

function SummaryEditor({ content, onChange, err }: EditorProps) {
    return (
        <RichTextField
            label="Summary"
            value={content.personal.summary}
            onChange={(v) => onChange({ personal: { ...content.personal, summary: v } })}
            placeholder="A few sentences about who you are and what you do."
            error={err('content.personal.summary')}
        />
    );
}

function ExperienceEditor(props: EditorProps) {
    return (
        <ItemList {...listProps(props, 'experience')} addLabel="Add experience" itemLabel={(j, i) => j.position || j.company || `Position ${i + 1}`}>
            {(job, set, i) => (
                <JobFields
                    job={job}
                    set={set}
                    path={`content.experience.${i}`}
                    err={props.err}
                    labels={{
                        position: 'Job title',
                        company: 'Company',
                        current: 'I currently work here',
                        placeholder: '- Led a team of **5 engineers**\n- Cut page load time by 40%',
                    }}
                />
            )}
        </ItemList>
    );
}

function VolunteeringEditor(props: EditorProps) {
    return (
        <ItemList {...listProps(props, 'volunteering')} addLabel="Add volunteering" itemLabel={(j, i) => j.position || j.company || `Role ${i + 1}`}>
            {(job, set, i) => (
                <JobFields
                    job={job}
                    set={set}
                    path={`content.volunteering.${i}`}
                    err={props.err}
                    labels={{
                        position: 'Role',
                        company: 'Organization',
                        current: 'I still volunteer here',
                        placeholder: '- Organized monthly food drives for 200 families',
                    }}
                />
            )}
        </ItemList>
    );
}

function EducationEditor(props: EditorProps) {
    const { err } = props;
    return (
        <ItemList {...listProps(props, 'education')} addLabel="Add education" itemLabel={(e, i) => e.school || `School ${i + 1}`}>
            {(ed, set, i) => (
                <>
                    <Field
                        label="School"
                        value={ed.school}
                        onChange={(v) => set({ school: v })}
                        className={full}
                        error={err(`content.education.${i}.school`)}
                    />
                    <Field
                        label="Degree"
                        value={ed.degree}
                        onChange={(v) => set({ degree: v })}
                        placeholder="BSc"
                        error={err(`content.education.${i}.degree`)}
                    />
                    <Field
                        label="Field of study"
                        value={ed.field}
                        onChange={(v) => set({ field: v })}
                        placeholder="Computer Science"
                        error={err(`content.education.${i}.field`)}
                    />
                    <DateField
                        label="Start"
                        value={ed.start_date}
                        onChange={(v) => set({ start_date: v })}
                        error={err(`content.education.${i}.start_date`)}
                    />
                    <DateField
                        label="End (or expected)"
                        value={ed.end_date}
                        onChange={(v) => set({ end_date: v })}
                        error={err(`content.education.${i}.end_date`)}
                    />
                    <RichTextField
                        label="Notes"
                        value={ed.description}
                        onChange={(v) => set({ description: v })}
                        className={full}
                        rows={3}
                        placeholder="Honors, relevant coursework…"
                        error={err(`content.education.${i}.description`)}
                    />
                </>
            )}
        </ItemList>
    );
}

function SkillsEditor(props: EditorProps) {
    const { err } = props;
    return (
        <ItemList {...listProps(props, 'skills')} addLabel="Add skill group" itemLabel={(s, i) => s.name || `Skill group ${i + 1}`}>
            {(s, set, i) => (
                <>
                    <Field
                        label="Group"
                        value={s.name}
                        onChange={(v) => set({ name: v })}
                        placeholder="Languages"
                        error={err(`content.skills.${i}.name`)}
                    />
                    <Field
                        label="Skills"
                        value={s.items}
                        onChange={(v) => set({ items: v })}
                        placeholder="TypeScript, PHP, SQL"
                        hint="Separate skills with commas."
                        error={err(`content.skills.${i}.items`)}
                    />
                </>
            )}
        </ItemList>
    );
}

function ProjectsEditor(props: EditorProps) {
    const { err } = props;
    return (
        <ItemList {...listProps(props, 'projects')} addLabel="Add project" itemLabel={(p, i) => p.name || `Project ${i + 1}`}>
            {(p, set, i) => (
                <>
                    <Field label="Name" value={p.name} onChange={(v) => set({ name: v })} error={err(`content.projects.${i}.name`)} />
                    <Field
                        label="Link"
                        value={p.url}
                        onChange={(v) => set({ url: v })}
                        placeholder="github.com/you/project"
                        error={err(`content.projects.${i}.url`)}
                    />
                    <RichTextField
                        label="Description"
                        value={p.description}
                        onChange={(v) => set({ description: v })}
                        className={full}
                        error={err(`content.projects.${i}.description`)}
                    />
                </>
            )}
        </ItemList>
    );
}

function CertificationsEditor(props: EditorProps) {
    const { err } = props;
    return (
        <ItemList {...listProps(props, 'certifications')} addLabel="Add certification" itemLabel={(c, i) => c.name || `Certification ${i + 1}`}>
            {(c, set, i) => (
                <>
                    <Field
                        label="Name"
                        value={c.name}
                        onChange={(v) => set({ name: v })}
                        placeholder="AWS Certified Cloud Practitioner"
                        className={full}
                        error={err(`content.certifications.${i}.name`)}
                    />
                    <Field
                        label="Issued by"
                        value={c.issuer}
                        onChange={(v) => set({ issuer: v })}
                        placeholder="Amazon Web Services"
                        error={err(`content.certifications.${i}.issuer`)}
                    />
                    <DateField label="Date" value={c.date} onChange={(v) => set({ date: v })} error={err(`content.certifications.${i}.date`)} />
                    <Field
                        label="Credential link"
                        value={c.url}
                        onChange={(v) => set({ url: v })}
                        placeholder="Optional"
                        className={full}
                        error={err(`content.certifications.${i}.url`)}
                    />
                </>
            )}
        </ItemList>
    );
}

function AwardsEditor(props: EditorProps) {
    const { err } = props;
    return (
        <ItemList {...listProps(props, 'awards')} addLabel="Add award" itemLabel={(a, i) => a.title || `Award ${i + 1}`}>
            {(a, set, i) => (
                <>
                    <Field
                        label="Award"
                        value={a.title}
                        onChange={(v) => set({ title: v })}
                        placeholder="Dean's List"
                        error={err(`content.awards.${i}.title`)}
                    />
                    <Field label="Given by" value={a.issuer} onChange={(v) => set({ issuer: v })} error={err(`content.awards.${i}.issuer`)} />
                    <DateField label="Date" value={a.date} onChange={(v) => set({ date: v })} error={err(`content.awards.${i}.date`)} />
                    <RichTextField
                        label="Details"
                        value={a.description}
                        onChange={(v) => set({ description: v })}
                        className={full}
                        rows={3}
                        placeholder="Optional"
                        error={err(`content.awards.${i}.description`)}
                    />
                </>
            )}
        </ItemList>
    );
}

function LanguagesEditor(props: EditorProps) {
    const { err } = props;
    return (
        <ItemList {...listProps(props, 'languages')} addLabel="Add language" itemLabel={(l, i) => l.name || `Language ${i + 1}`}>
            {(l, set, i) => (
                <>
                    <Field
                        label="Language"
                        value={l.name}
                        onChange={(v) => set({ name: v })}
                        placeholder="Spanish"
                        error={err(`content.languages.${i}.name`)}
                    />
                    <Field
                        label="Level"
                        value={l.level}
                        onChange={(v) => set({ level: v })}
                        placeholder="Native, Fluent, Conversational…"
                        error={err(`content.languages.${i}.level`)}
                    />
                </>
            )}
        </ItemList>
    );
}

function ReferencesEditor(props: EditorProps) {
    const { err } = props;
    return (
        <ItemList {...listProps(props, 'references')} addLabel="Add reference" itemLabel={(r, i) => r.name || `Reference ${i + 1}`}>
            {(r, set, i) => (
                <>
                    <Field label="Name" value={r.name} onChange={(v) => set({ name: v })} error={err(`content.references.${i}.name`)} />
                    <Field
                        label="Job title"
                        value={r.position}
                        onChange={(v) => set({ position: v })}
                        error={err(`content.references.${i}.position`)}
                    />
                    <Field
                        label="Company"
                        value={r.company}
                        onChange={(v) => set({ company: v })}
                        className={full}
                        error={err(`content.references.${i}.company`)}
                    />
                    <Field
                        label="Email"
                        type="email"
                        value={r.email}
                        onChange={(v) => set({ email: v })}
                        error={err(`content.references.${i}.email`)}
                    />
                    <Field label="Phone" value={r.phone} onChange={(v) => set({ phone: v })} error={err(`content.references.${i}.phone`)} />
                </>
            )}
        </ItemList>
    );
}

function CustomEditor({ section, index, content, onChange, err }: EditorProps & { section: CustomSection; index: number }) {
    const path = `content.custom.${index}`;
    const update = (patch: Partial<CustomSection>) => onChange({ custom: content.custom.map((s) => (s.id === section.id ? { ...s, ...patch } : s)) });

    return (
        <>
            <Field
                label="Section name"
                value={section.title}
                onChange={(v) => update({ title: v })}
                placeholder="Seminars attended"
                error={err(`${path}.title`)}
            />
            <ItemList
                items={section.items}
                onChange={(items) => update({ items })}
                create={emptyCustomItem}
                addLabel="Add item"
                itemLabel={(it, i) => it.title || `Item ${i + 1}`}
            >
                {(it, set, i) => (
                    <>
                        <Field label="Title" value={it.title} onChange={(v) => set({ title: v })} error={err(`${path}.items.${i}.title`)} />
                        <Field
                            label="Subtitle"
                            value={it.subtitle}
                            onChange={(v) => set({ subtitle: v })}
                            placeholder="Organization, place…"
                            error={err(`${path}.items.${i}.subtitle`)}
                        />
                        <DateField label="Date" value={it.date} onChange={(v) => set({ date: v })} error={err(`${path}.items.${i}.date`)} />
                        <RichTextField
                            label="Description"
                            value={it.description}
                            onChange={(v) => set({ description: v })}
                            className={full}
                            rows={3}
                            error={err(`${path}.items.${i}.description`)}
                        />
                    </>
                )}
            </ItemList>
        </>
    );
}

const builtInEditors: Record<Exclude<SectionKey, `custom:${string}`>, (props: EditorProps) => ReactNode> = {
    summary: SummaryEditor,
    experience: ExperienceEditor,
    education: EducationEditor,
    skills: SkillsEditor,
    projects: ProjectsEditor,
    certifications: CertificationsEditor,
    awards: AwardsEditor,
    languages: LanguagesEditor,
    volunteering: VolunteeringEditor,
    references: ReferencesEditor,
};

/** The fields for one section of the resume. */
export function SectionEditor({ sectionKey, ...props }: EditorProps & { sectionKey: SectionKey }) {
    if (sectionKey.startsWith('custom:')) {
        const index = props.content.custom.findIndex((s) => `custom:${s.id}` === sectionKey);
        if (index < 0) return null;
        return <CustomEditor section={props.content.custom[index]} index={index} {...props} />;
    }
    const Editor = builtInEditors[sectionKey as keyof typeof builtInEditors];
    return <Editor {...props} />;
}

/** Hints shown under a section's heading in the editor. */
export const sectionHints: Partial<Record<SectionKey, string>> = {
    summary: 'Two or three sentences at the top of your resume',
    experience: 'Most recent first',
    skills: 'Group related skills, e.g. Languages: TypeScript, PHP',
    certifications: 'Licenses and courses with a certificate',
    languages: 'Spoken languages and how well you speak them',
    references: 'People who agreed to vouch for you',
};

/** True when the section has something filled in (used to open its card). */
export function sectionHasContent(content: ResumeContent, key: SectionKey): boolean {
    if (key === 'summary') return content.personal.summary.trim() !== '';
    if (key.startsWith('custom:')) return (content.custom.find((s) => `custom:${s.id}` === key)?.items.length ?? 0) > 0;
    return content[key as ListSection].length > 0;
}
