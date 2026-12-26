import SiteCard from '@/components/site-card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { cleanField, useLatestResume } from '@/hooks/use-latest-resume';
import AppLayout from '@/layouts/app-layout';
import { GROUPS, JOB_SITES, type JobSiteGroup } from '@/lib/job-sites';
import { CheckCircle2, FileText, GraduationCap, Search, ShieldAlert } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

/**
 * Find jobs: where to take the resume next. A directory of job sites; the
 * job title and location come from the newest resume, so each site opens its
 * own results in one click. Nothing is fetched from these sites.
 */
export default function FindJobs() {
    const latest = useLatestResume();
    const [query, setQuery] = useState('');
    const [location, setLocation] = useState('');

    useEffect(() => {
        document.title = 'Find jobs - Ceeveekit';
    }, []);

    // Fill in the search from the resume once it has loaded.
    useEffect(() => {
        if (!latest) return;
        setQuery(cleanField(latest.content.personal.headline));
        setLocation(cleanField(latest.content.personal.location));
    }, [latest]);

    const groups = Object.keys(GROUPS) as JobSiteGroup[];

    return (
        <AppLayout>
            <div className="mx-auto w-full max-w-5xl space-y-8 p-4 md:py-8">
                <div>
                    <h1 className="text-2xl font-semibold tracking-tight">Find jobs</h1>
                    <p className="text-muted-foreground text-sm">Your resume is ready. Here&apos;s where to send it.</p>
                </div>

                {latest === null && (
                    <div className="bg-card flex flex-wrap items-center justify-between gap-3 rounded-xl border p-4">
                        <div className="flex items-start gap-3">
                            <FileText className="text-muted-foreground mt-0.5 size-5 shrink-0" />
                            <p className="text-sm">
                                <span className="font-medium">Make your resume first.</span>{' '}
                                <span className="text-muted-foreground">Most sites ask you to upload one when you apply.</span>
                            </p>
                        </div>
                        <Button asChild size="sm">
                            <Link to="/resumes">Create a resume</Link>
                        </Button>
                    </div>
                )}

                {/* What to search for, filled in from the resume */}
                <form
                    onSubmit={(e) => e.preventDefault()}
                    className="bg-card grid gap-3 rounded-xl border p-4 shadow-sm sm:grid-cols-[1fr_1fr_auto] sm:items-end"
                    role="search"
                >
                    <div className="grid gap-1.5">
                        <Label htmlFor="job-query">Job title or keywords</Label>
                        <Input id="job-query" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="e.g. Junior Web Developer" />
                    </div>
                    <div className="grid gap-1.5">
                        <Label htmlFor="job-location">Location</Label>
                        <Input id="job-location" value={location} onChange={(e) => setLocation(e.target.value)} placeholder="e.g. Makati City" />
                    </div>
                    <p className="text-muted-foreground flex items-center gap-1.5 text-xs sm:pb-3">
                        <Search className="size-3.5" />
                        {query.trim() ? 'Buttons below open matching results' : 'Type a job title to search each site'}
                    </p>
                    {latest && (
                        <p className="text-muted-foreground text-xs sm:col-span-3">
                            Filled in from your resume{' '}
                            <Link to={`/resumes/${latest.id}/edit`} className="hover:text-foreground font-medium underline underline-offset-4">
                                {latest.title}
                            </Link>
                            . Change it to search for something else.
                        </p>
                    )}
                </form>

                {groups.map((group) => (
                    <section key={group} className="space-y-3" aria-labelledby={`group-${group}`}>
                        <div>
                            <h2 id={`group-${group}`} className="text-lg font-semibold">
                                {GROUPS[group].title}
                            </h2>
                            <p className="text-muted-foreground text-sm">{GROUPS[group].description}</p>
                        </div>
                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                            {JOB_SITES.filter((s) => s.group === group).map((site) => (
                                <SiteCard key={site.id} site={site} query={query} location={location} />
                            ))}
                        </div>
                    </section>
                ))}

                <Link
                    to="/training"
                    className="bg-card hover:border-primary flex items-center gap-4 rounded-xl border p-4 transition hover:shadow-md"
                >
                    <div className="bg-primary/10 text-primary flex size-11 shrink-0 items-center justify-center rounded-lg">
                        <GraduationCap className="size-5" />
                    </div>
                    <div className="min-w-0 flex-1">
                        <p className="font-semibold">Not quite ready yet?</p>
                        <p className="text-muted-foreground text-sm">
                            Find free training, TESDA courses and seminars that help you qualify for the jobs you want.
                        </p>
                    </div>
                    <span className="text-primary hidden text-sm font-medium sm:inline">Training →</span>
                </Link>

                {/* Before applying */}
                <section className="grid gap-4 md:grid-cols-2">
                    <div className="bg-card space-y-3 rounded-xl border p-5">
                        <h2 className="font-semibold">Before you apply</h2>
                        <ul className="space-y-2.5 text-sm">
                            {[
                                <>
                                    Download your resume as a <strong>PDF</strong> from <em>Preview &amp; download</em>; it looks the same on every
                                    device.
                                </>,
                                <>
                                    For big job boards, the <strong>ATS-friendly</strong> template is easiest for their software to read.
                                </>,
                                <>Adjust your headline and summary to match each job&apos;s title and the skills it asks for.</>,
                                <>Use the same name, email and phone number on your resume and your job site profiles.</>,
                            ].map((tip, i) => (
                                <li key={i} className="flex gap-2.5">
                                    <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-green-600 dark:text-green-500" />
                                    <span>{tip}</span>
                                </li>
                            ))}
                        </ul>
                        {latest && (
                            <Button asChild variant="outline" size="sm">
                                <Link to={`/resumes/${latest.id}`}>Download my resume</Link>
                            </Button>
                        )}
                    </div>
                    <div className="space-y-3 rounded-xl border border-amber-300 bg-amber-50 p-5 text-amber-950 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-100">
                        <h2 className="flex items-center gap-2 font-semibold">
                            <ShieldAlert className="size-5" /> Watch out for job scams
                        </h2>
                        <ul className="list-disc space-y-1.5 pl-5 text-sm">
                            <li>Real employers never ask you to pay to apply, train or get hired.</li>
                            <li>Don&apos;t send ID copies or bank details before a real interview and written offer.</li>
                            <li>Be careful with offers that only use chat apps, or pay far above the usual rate.</li>
                            <li>Check the company on Glassdoor, LinkedIn or its own website first.</li>
                        </ul>
                    </div>
                </section>

                <p className="text-muted-foreground text-center text-xs">
                    These links open the job sites themselves. Ceeveekit isn&apos;t affiliated with them and doesn&apos;t send them your information.
                </p>
            </div>
        </AppLayout>
    );
}
