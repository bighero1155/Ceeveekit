import { cn } from '@/lib/utils';

/** The Ceeveekit logo. Decorative: always shown next to, or inside a link labelled with, the name. */
export default function AppLogo({ className }: { className?: string }) {
    // BASE_URL because the app is served from /app/ when the backend hosts it.
    return <img src={`${import.meta.env.BASE_URL}ceeveekit-logo.png`} alt="" width={28} height={28} className={cn('size-7 shrink-0', className)} />;
}
