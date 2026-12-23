/**
 * Outside websites the app points people to (job sites, training). Ceeveekit
 * only links to them; nothing is fetched from them. A site with `search`
 * opens its own results for what the person typed; otherwise its home page.
 */

export type Site<G extends string = string> = {
    id: string;
    name: string;
    domain: string;
    group: G;
    description: string;
    tags: string[];
    /** Tile colour behind the initials. */
    color: string;
    home: string;
    search?: (query: string, location: string) => string;
};

export const enc = encodeURIComponent;

/** Where a site's button goes: its results for this search, or its home page. */
export function siteLink(site: Site, query: string, location = ''): string {
    return site.search && query.trim() ? site.search(query, location) : site.home;
}

export function initials(name: string): string {
    const words = name
        .replace(/[^A-Za-z0-9 ]/g, ' ')
        .trim()
        .split(/\s+/);
    return (words.length > 1 ? words[0][0] + words[1][0] : name.slice(0, 2)).toUpperCase();
}
