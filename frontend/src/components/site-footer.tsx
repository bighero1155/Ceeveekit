import { Link } from 'react-router-dom';

/** Links every public page shows (Google checks the homepage links to the privacy policy). */
export default function SiteFooter() {
    return (
        <footer className="text-muted-foreground mx-auto flex w-full max-w-5xl flex-wrap items-center justify-center gap-x-6 gap-y-2 p-6 text-sm">
            <span>© {new Date().getFullYear()} Ceeveekit</span>
            <Link to="/privacy" className="hover:text-foreground underline-offset-4 hover:underline">
                Privacy policy
            </Link>
            <Link to="/terms" className="hover:text-foreground underline-offset-4 hover:underline">
                Terms of service
            </Link>
        </footer>
    );
}
