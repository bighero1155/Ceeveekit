/**
 * Where to look for work once the resume is ready. Ceeveekit only links to
 * these sites (nothing is fetched from them). Sites with `search` open their
 * own results page for the person's job title and location; the rest open
 * their home page.
 */

import { enc, type Site } from '@/lib/sites';

export type JobSiteGroup = 'boards' | 'local' | 'remote' | 'research';

export type JobSite = Site<JobSiteGroup>;
/** "Web Developer" → "web-developer" (JobStreet's address style). */
const slug = (text: string) =>
    text
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');

export const GROUPS: Record<JobSiteGroup, { title: string; description: string }> = {
    boards: { title: 'Big job boards', description: 'The most listings. Start here.' },
    local: { title: 'Philippine job sites', description: 'Local employers, fresh graduates and government jobs.' },
    remote: { title: 'Remote and freelance', description: 'Work from home for clients in the Philippines and abroad.' },
    research: { title: 'Research the employer', description: 'Salaries and reviews before you apply or interview.' },
};

export const JOB_SITES: JobSite[] = [
    {
        id: 'jobstreet',
        name: 'JobStreet',
        domain: 'ph.jobstreet.com',
        group: 'boards',
        description: 'The biggest job site in the Philippines, with openings in every field from entry level to management.',
        tags: ['Most PH listings', 'All levels'],
        color: '#1e3a8a',
        home: 'https://ph.jobstreet.com/',
        search: (q, l) =>
            q.trim() ? `https://ph.jobstreet.com/${slug(q)}-jobs${l.trim() ? `/in-${slug(l)}` : ''}` : 'https://ph.jobstreet.com/jobs',
    },
    {
        id: 'linkedin',
        name: 'LinkedIn',
        domain: 'linkedin.com/jobs',
        group: 'boards',
        description: 'Professional network and job board. Recruiters search profiles here too, so keep yours in step with your resume.',
        tags: ['Recruiters', 'Professional roles'],
        color: '#0a66c2',
        home: 'https://www.linkedin.com/jobs/',
        search: (q, l) => `https://www.linkedin.com/jobs/search/?keywords=${enc(q.trim())}&location=${enc(l.trim() || 'Philippines')}`,
    },
    {
        id: 'indeed',
        name: 'Indeed',
        domain: 'ph.indeed.com',
        group: 'boards',
        description: 'Collects openings from company career pages and other job sites, so you see many employers in one search.',
        tags: ['Many employers', 'Easy apply'],
        color: '#2557a7',
        home: 'https://ph.indeed.com/',
        search: (q, l) => `https://ph.indeed.com/jobs?q=${enc(q.trim())}&l=${enc(l.trim())}`,
    },
    {
        id: 'google',
        name: 'Google Jobs',
        domain: 'google.com',
        group: 'boards',
        description: 'Searches listings from across the web at once, including many of the sites on this page.',
        tags: ['Searches everywhere'],
        color: '#34a853',
        home: 'https://www.google.com/search?q=jobs&ibp=htl;jobs',
        search: (q, l) => `https://www.google.com/search?q=${enc(`${q.trim() || ''} jobs ${l.trim() ? `in ${l.trim()}` : ''}`.trim())}&ibp=htl;jobs`,
    },
    {
        id: 'kalibrr',
        name: 'Kalibrr',
        domain: 'kalibrr.com',
        group: 'local',
        description: 'Popular with startups and tech companies. Good for fresh graduates and early-career roles.',
        tags: ['Fresh graduates', 'Tech & startups'],
        color: '#5b21b6',
        home: 'https://www.kalibrr.com/',
    },
    {
        id: 'bossjob',
        name: 'Bossjob',
        domain: 'bossjob.ph',
        group: 'local',
        description: 'Chat directly with hiring managers about openings, often in BPO, sales and operations.',
        tags: ['Chat with employers'],
        color: '#b45309',
        home: 'https://bossjob.ph/',
    },
    {
        id: 'philjobnet',
        name: 'PhilJobNet',
        domain: 'philjobnet.gov.ph',
        group: 'local',
        description: 'The government job portal run by DOLE, with local and overseas openings from accredited employers.',
        tags: ['Government (DOLE)', 'Free'],
        color: '#0f766e',
        home: 'https://philjobnet.gov.ph/',
    },
    {
        id: 'onlinejobs',
        name: 'OnlineJobs.ph',
        domain: 'onlinejobs.ph',
        group: 'remote',
        description: 'Long-term work-from-home jobs with overseas employers, like virtual assistant, design and development.',
        tags: ['Work from home', 'Foreign clients'],
        color: '#15803d',
        home: 'https://www.onlinejobs.ph/',
    },
    {
        id: 'upwork',
        name: 'Upwork',
        domain: 'upwork.com',
        group: 'remote',
        description: 'Freelance projects worldwide. Bid on jobs and build a profile with reviews from clients.',
        tags: ['Freelance', 'Worldwide'],
        color: '#14a800',
        home: 'https://www.upwork.com/',
    },
    {
        id: 'glassdoor',
        name: 'Glassdoor',
        domain: 'glassdoor.com',
        group: 'research',
        description: 'Read employee reviews, salaries and interview questions for a company before you apply.',
        tags: ['Salaries', 'Company reviews'],
        color: '#0caa41',
        home: 'https://www.glassdoor.com/',
    },
];
