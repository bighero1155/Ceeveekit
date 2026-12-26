import AppLogo from '@/components/app-logo';
import SiteFooter from '@/components/site-footer';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/lib/auth';
import { Download, FileUp, History, Info, Palette, Share2, Sparkles } from 'lucide-react';
import { useEffect } from 'react';
import { Link } from 'react-router-dom';

const features = [
    { icon: Sparkles, title: 'Live preview', text: 'See your resume update as you type, with autosave and undo.' },
    { icon: Palette, title: 'Templates & colors', text: 'ATS-friendly, Professional, Creative and more, switched in one click.' },
    { icon: Download, title: 'PDF or Word', text: 'Download a print-ready PDF or an editable Word file, in A4, Letter, Folio or Legal.' },
    { icon: FileUp, title: 'Import', text: 'Start from the PDF or Word resume you already have.' },
    { icon: Share2, title: 'Share a link', text: 'Send a read-only link to your resume, and turn it off whenever you like.' },
    { icon: History, title: 'Version history', text: 'Go back to an earlier version of any resume.' },
];

export default function Welcome() {
    const { user } = useAuth();

    useEffect(() => {
        document.title = 'Ceeveekit: build and download your resume';
    }, []);

    return (
        <div className="bg-background text-foreground flex min-h-dvh flex-col">
            <header className="mx-auto flex w-full max-w-5xl items-center justify-between p-4 sm:p-6">
                <span className="flex items-center gap-2 font-semibold">
                    <AppLogo /> Ceeveekit
                </span>
                <nav className="flex gap-2">
                    {user ? (
                        <Button asChild>
                            <Link to="/resumes">My resumes</Link>
                        </Button>
                    ) : (
                        <Button asChild>
                            <Link to="/login">Sign in</Link>
                        </Button>
                    )}
                </nav>
            </header>

            <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col items-center justify-center gap-10 px-4 py-10 text-center sm:gap-12 sm:px-6 sm:py-16">
                <div className="space-y-4">
                    <h1 className="text-3xl font-bold tracking-tight text-balance sm:text-5xl">Build a polished resume in minutes</h1>
                    <p className="text-muted-foreground mx-auto max-w-xl text-base sm:text-lg">
                        Fill in your details, pick a template and download or print it for free. No account needed.
                    </p>
                    <Button size="lg" asChild>
                        <Link to={user ? '/resumes' : '/try'}>Get started — it's free</Link>
                    </Button>
                </div>

                <div className="grid w-full gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {features.map(({ icon: Icon, title, text }) => (
                        <div key={title} className="bg-card rounded-xl border p-4 text-left sm:p-6">
                            <Icon className="text-primary mb-3 size-6" />
                            <p className="font-semibold">{title}</p>
                            <p className="text-muted-foreground text-sm">{text}</p>
                        </div>
                    ))}
                </div>

                <aside aria-labelledby="about-ceeveekit" className="bg-muted/50 flex w-full max-w-2xl gap-3 rounded-xl border p-5 text-left text-sm">
                    <Info aria-hidden="true" className="text-primary mt-0.5 size-5 shrink-0" />
                    <div className="space-y-1">
                        <h2 id="about-ceeveekit" className="font-semibold">
                            About Ceeveekit
                        </h2>
                        <p className="text-muted-foreground">
                            Ceeveekit is a free online resume builder. Create, preview, download and print without an account. Sign in with Google
                            only if you want to save your resumes and come back to them anytime.
                        </p>
                    </div>
                </aside>
            </main>

            <SiteFooter />
        </div>
    );
}
