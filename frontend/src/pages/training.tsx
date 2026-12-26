import SiteCard from '@/components/site-card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { cleanField, useLatestResume } from '@/hooks/use-latest-resume';
import AppLayout from '@/layouts/app-layout';
import { TRAINING_GROUPS, TRAINING_SITES, type TrainingGroup } from '@/lib/training-sites';
import { Award, Briefcase, CheckCircle2, Search, ShieldAlert } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

/**
 * Training: get ready for the jobs before (or while) applying. Government
 * programs like TESDA, free courses with certificates, and seminars. Only
 * links; the skill to search for comes from the newest resume.
 */
export default function Training() {
    const latest = useLatestResume();
    const [query, setQuery] = useState('');
    const [location, setLocation] = useState('');

    useEffect(() => {
        document.title = 'Training - Ceeveekit';
    }, []);

    useEffect(() => {
        if (!latest) return;
        setQuery(cleanField(latest.content.personal.headline));
        setLocation(cleanField(latest.content.personal.location));
    }, [latest]);

    const groups = Object.keys(TRAINING_GROUPS) as TrainingGroup[];

    return (
        <AppLayout>
            <div className="mx-auto w-full max-w-5xl space-y-8 p-4 md:py-8">
                <div>
                    <h1 className="text-2xl font-semibold tracking-tight">Training</h1>
                    <p className="text-muted-foreground text-sm">
                        Courses, certifications and seminars to get you ready for the jobs you want. Many are free.
                    </p>
                </div>

                <form
                    onSubmit={(e) => e.preventDefault()}
                    className="bg-card grid gap-3 rounded-xl border p-4 shadow-sm sm:grid-cols-[1fr_1fr_auto] sm:items-end"
                    role="search"
                >
                    <div className="grid gap-1.5">
                        <Label htmlFor="skill-query">Skill or job title</Label>
                        <Input id="skill-query" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="e.g. Web development, Excel" />
                    </div>
                    <div className="grid gap-1.5">
                        <Label htmlFor="skill-location">
                            Location <span className="text-muted-foreground font-normal">(for seminars)</span>
                        </Label>
                        <Input id="skill-location" value={location} onChange={(e) => setLocation(e.target.value)} placeholder="e.g. Roxas City" />
                    </div>
                    <p className="text-muted-foreground flex items-center gap-1.5 text-xs sm:pb-3">
                        <Search className="size-3.5" />
                        {query.trim() ? 'Buttons below open matching courses' : 'Type a skill to search each site'}
                    </p>
                    {latest && (
                        <p className="text-muted-foreground text-xs sm:col-span-3">
                            Filled in from your resume{' '}
                            <Link to={`/resumes/${latest.id}/edit`} className="hover:text-foreground font-medium underline underline-offset-4">
                                {latest.title}
                            </Link>
                            . Change it to look for other skills.
                        </p>
                    )}
                </form>

                {groups.map((group) => (
                    <section key={group} className="space-y-3" aria-labelledby={`training-${group}`}>
                        <div>
                            <h2 id={`training-${group}`} className="text-lg font-semibold">
                                {TRAINING_GROUPS[group].title}
                            </h2>
                            <p className="text-muted-foreground text-sm">{TRAINING_GROUPS[group].description}</p>
                        </div>
                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                            {TRAINING_SITES.filter((s) => s.group === group).map((site) => (
                                <SiteCard key={site.id} site={site} query={query} location={location} />
                            ))}
                        </div>
                    </section>
                ))}

                <section className="grid gap-4 md:grid-cols-2">
                    <div className="bg-card space-y-3 rounded-xl border p-5">
                        <h2 className="flex items-center gap-2 font-semibold">
                            <Award className="size-5" /> After you finish a course
                        </h2>
                        <ul className="space-y-2.5 text-sm">
                            {[
                                <>
                                    Add it to the <strong>Certifications</strong> section of your resume: the course name, who gave it, and when.
                                </>,
                                <>Paste the certificate link if there is one, so employers can check it.</>,
                                <>
                                    A TESDA <strong>National Certificate (NC II)</strong> is widely recognised by employers. Mention the level.
                                </>,
                                <>Ask the PESO office at your city or municipal hall about free local seminars and job fairs.</>,
                            ].map((tip, i) => (
                                <li key={i} className="flex gap-2.5">
                                    <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-green-600 dark:text-green-500" />
                                    <span>{tip}</span>
                                </li>
                            ))}
                        </ul>
                        <div className="flex flex-wrap gap-2">
                            {latest && (
                                <Button asChild variant="outline" size="sm">
                                    <Link to={`/resumes/${latest.id}/edit`}>Add to my resume</Link>
                                </Button>
                            )}
                            <Button asChild variant="ghost" size="sm">
                                <Link to="/jobs">
                                    <Briefcase /> Find jobs
                                </Link>
                            </Button>
                        </div>
                    </div>
                    <div className="space-y-3 rounded-xl border border-amber-300 bg-amber-50 p-5 text-amber-950 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-100">
                        <h2 className="flex items-center gap-2 font-semibold">
                            <ShieldAlert className="size-5" /> Choosing a training provider
                        </h2>
                        <ul className="list-disc space-y-1.5 pl-5 text-sm">
                            <li>For tech-voc courses, check that the program is TESDA-registered before you pay or enrol.</li>
                            <li>Free government training never asks for payment to reserve a slot.</li>
                            <li>Be careful with offers that promise a guaranteed job or overseas placement for a fee.</li>
                            <li>A free course is still worth listing; what you learned matters more than the price.</li>
                        </ul>
                    </div>
                </section>

                <p className="text-muted-foreground text-center text-xs">
                    These links open the providers&apos; own websites. Ceeveekit isn&apos;t affiliated with them and doesn&apos;t send them your
                    information.
                </p>
            </div>
        </AppLayout>
    );
}
