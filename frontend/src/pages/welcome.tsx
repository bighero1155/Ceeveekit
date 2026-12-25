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
        <div className="bg-background text-foreground flex min-h-screen flex-col">
            <header className="mx-auto flex w-full max-w-5xl items-center justify-between p-6">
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

            <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col items-center justify-center gap-12 px-6 py-16 text-center">
                <div className="space-y-4">
                    <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">Build a polished resume in minutes</h1>
                    <p className="text-muted-foreground mx-auto max-w-xl text-lg">
                        Fill in your details, pick a template and download a clean PDF or Word file. Your first one needs no account.
                    </p>
                    <Button size="lg" asChild>
                        <Link to={user ? '/resumes' : '/try'}>Get started — it's free</Link>
                    </Button>
                </div>

                <div className="grid w-full gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {features.map(({ icon: Icon, title, text }) => (
                        <div key={title} className="bg-card rounded-xl border p-6 text-left">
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
                            Ceeveekit is a free online resume builder. Try it right away without an account, or sign in with Google to keep your
                            resumes saved and come back to them anytime. See how we handle your data in our{' '}
                            <Link to="/privacy" className="text-foreground underline underline-offset-4">
                                privacy policy
                            </Link>
                            .
                        </p>
                    </div>
                </aside>
            </main>

            <SiteFooter />
        </div>
    );
}
