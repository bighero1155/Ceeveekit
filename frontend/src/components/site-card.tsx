import { Button } from '@/components/ui/button';
import { initials, siteLink, type Site } from '@/lib/sites';
import { ExternalLink } from 'lucide-react';

/** A card for an outside website: what it's for, and a button that opens it (or its search results). */
export default function SiteCard({ site, query, location = '' }: { site: Site; query: string; location?: string }) {
    const searching = Boolean(site.search && query.trim());

    return (
        <article className="bg-card flex flex-col gap-4 rounded-xl border p-4 transition hover:shadow-md">
            <div className="flex items-center gap-3">
                <div
                    className="flex size-11 shrink-0 items-center justify-center rounded-lg text-sm font-bold text-white"
                    style={{ backgroundColor: site.color }}
                    aria-hidden
                >
                    {initials(site.name)}
                </div>
                <div className="min-w-0">
                    <h3 className="font-semibold">{site.name}</h3>
                    <p className="text-muted-foreground truncate text-xs">{site.domain}</p>
                </div>
            </div>
            <p className="text-muted-foreground flex-1 text-sm">{site.description}</p>
            <ul className="flex flex-wrap gap-1.5">
                {site.tags.map((tag) => (
                    <li key={tag} className="bg-muted rounded-full px-2.5 py-0.5 text-xs font-medium">
                        {tag}
                    </li>
                ))}
            </ul>
            <Button asChild variant={searching ? 'default' : 'outline'} className="w-full">
                <a href={siteLink(site, query, location)} target="_blank" rel="noopener noreferrer">
                    <span className="truncate">{searching ? `Search “${query.trim()}”` : `Open ${site.name}`}</span>
                    <ExternalLink />
                </a>
            </Button>
        </article>
    );
}
