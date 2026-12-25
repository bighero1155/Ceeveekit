import AppLogo from '@/components/app-logo';
import SiteFooter from '@/components/site-footer';
import { useEffect, type ReactNode } from 'react';
import { Link } from 'react-router-dom';

/*
 * The privacy policy and terms of service. Google requires both (and a public
 * homepage linking to them) before the sign-in app can leave "Testing" mode.
 * They describe what the app actually does; update them when that changes.
 */

const UPDATED = 'December 25, 2026';
const CONTACT = import.meta.env.VITE_CONTACT_EMAIL?.trim();

function Contact() {
    return CONTACT ? (
        <a href={`mailto:${CONTACT}`} className="text-primary underline underline-offset-4">
            {CONTACT}
        </a>
    ) : (
        <>the contact address of whoever runs this site</>
    );
}

function LegalPage({ title, children }: { title: string; children: ReactNode }) {
    useEffect(() => {
        document.title = `${title} - Ceeveekit`;
        window.scrollTo(0, 0);
    }, [title]);

    return (
        <div className="bg-background text-foreground flex min-h-screen flex-col">
            <header className="mx-auto flex w-full max-w-3xl items-center p-6">
                <Link to="/" className="flex items-center gap-2 font-semibold">
                    <AppLogo /> Ceeveekit
                </Link>
            </header>
            <main className="mx-auto w-full max-w-3xl flex-1 px-6 pb-12">
                <h1 className="text-3xl font-bold tracking-tight">{title}</h1>
                <p className="text-muted-foreground mt-2 text-sm">Last updated {UPDATED}</p>
                <div className="[&_h2]:mt-8 [&_h2]:mb-2 [&_h2]:text-lg [&_h2]:font-semibold [&_li]:mt-1 [&_p]:mt-3 [&_p]:leading-relaxed [&_ul]:mt-3 [&_ul]:list-disc [&_ul]:space-y-1 [&_ul]:pl-6">
                    {children}
                </div>
            </main>
            <SiteFooter />
        </div>
    );
}

export function Privacy() {
    return (
        <LegalPage title="Privacy policy">
            <p>
                Ceeveekit is a tool for writing resumes and downloading them as PDF or Word files. This page explains what information it keeps, why,
                and what you can do about it.
            </p>

            <h2>What we get from Google</h2>
            <p>
                You sign in with your Google account. Google tells us your <strong>name</strong>, your <strong>email address</strong> (and whether
                Google has verified it) and an <strong>account id</strong> that stays the same if your email changes. We ask for nothing else: no
                access to your Gmail, contacts, calendar or Drive files.
            </p>

            <h2>What we store</h2>
            <ul>
                <li>Your account: name, email address and Google account id.</li>
                <li>Your resumes: everything you type into them, and the template, color and paper size you pick.</li>
                <li>Earlier versions of each resume (the last 30), so you can go back to them. They are deleted together with the resume.</li>
                <li>A sign-in token for each browser you sign in with. Tokens expire after 30 days and are then deleted.</li>
                <li>Server logs with technical details (such as errors and IP addresses), kept for a short time to keep the service running.</li>
            </ul>
            <p>
                Your browser also keeps your sign-in token and your light/dark preference in its local storage. A cookie is used only while you sign
                in with Google, to protect that step. There are no advertising or tracking cookies and no analytics.
            </p>

            <h2>Resumes made without signing in</h2>
            <p>
                You can write a resume before signing in. It is kept only in your browser’s local storage, not on our servers, until you sign in and
                save it. It is removed from the browser when you save it, choose “Start over” or log out, and is no longer offered after 30 days. On a
                shared computer, choose “Start over” when you are done.
            </p>

            <h2>Protection against bots</h2>
            <p>
                The sign-in page uses Cloudflare Turnstile to tell people from bots. To do that, Cloudflare receives technical details such as your IP
                address and information about your browser, under{' '}
                <a href="https://www.cloudflare.com/privacypolicy/" className="text-primary underline underline-offset-4">
                    Cloudflare’s privacy policy
                </a>
                .
            </p>

            <h2>Photos</h2>
            <p>
                A resume photo is a link to a Google Drive file that you shared. We store only the link. When you download a PDF, our server fetches
                the image from Google Drive and passes it to your browser; the image itself is not saved.
            </p>

            <h2>Imported files</h2>
            <p>
                When you start a resume from an existing PDF or Word file, the file is read in your browser. It is not uploaded; only the text you
                then save becomes part of your resume.
            </p>

            <h2>Share links</h2>
            <p>
                If you turn on a share link for a resume, anyone who has the link can see and download that resume, including its photo, without
                signing in. Your account details are not shown. You can turn the link off at any time, and it stops working immediately.
            </p>

            <h2>How the information is used</h2>
            <p>
                Only to run Ceeveekit: to sign you in, save your resumes and show them back to you (and to people you share a link with). We don’t
                sell it, use it for advertising, or share it with anyone else, except for the bot check described above and where the law requires it.
                It is stored with the company that hosts our servers.
            </p>

            <h2>Deleting your information</h2>
            <p>
                You can delete any resume yourself. Deleting your account in <strong>Settings</strong> removes your account, all your resumes, their
                earlier versions and share links straight away. You can also remove Ceeveekit’s access from your Google account at{' '}
                <a href="https://myaccount.google.com/permissions" className="text-primary underline underline-offset-4">
                    myaccount.google.com/permissions
                </a>
                .
            </p>

            <h2>Children</h2>
            <p>Ceeveekit is not meant for children under 13, and we don’t knowingly keep their information.</p>

            <h2>Changes and questions</h2>
            <p>
                If this policy changes, the new version will be posted on this page with a new date. For questions or requests about your information,
                contact <Contact />.
            </p>
        </LegalPage>
    );
}

export function Terms() {
    return (
        <LegalPage title="Terms of service">
            <p>
                By using Ceeveekit you agree to these terms. If you don’t agree, please don’t use it. How we handle your information is described in
                the{' '}
                <Link to="/privacy" className="text-primary underline underline-offset-4">
                    privacy policy
                </Link>
                .
            </p>

            <h2>The service</h2>
            <p>
                Ceeveekit lets you write resumes, keep them in your account and download them as PDF or Word files. It is free. Features may change,
                and the service may be paused or stopped.
            </p>

            <h2>Your account</h2>
            <p>
                You sign in with your Google account and are responsible for what is done with it. You can delete your Ceeveekit account at any time
                in Settings.
            </p>

            <h2>Your content</h2>
            <p>
                What you write stays yours. You give us permission only to store it and show it to you, and to anyone you send a share link to. You
                are responsible for what your resumes say: make sure the information is accurate, and that you have the right to use any photo or text
                you add.
            </p>

            <h2>Acceptable use</h2>
            <ul>
                <li>Don’t use Ceeveekit for anything illegal, or to impersonate someone else.</li>
                <li>Don’t use share links to spread harmful, abusive or misleading content.</li>
                <li>Don’t try to break, overload or get around the security of the service.</li>
            </ul>
            <p>Accounts that break these rules may be suspended or deleted.</p>

            <h2>No guarantees</h2>
            <p>
                Ceeveekit is provided “as is”. We do our best to keep it working and your resumes safe, but can’t promise it will always be available
                or free of errors, so keep a downloaded copy of anything important. We don’t guarantee any result from using it, such as getting a job
                interview. As far as the law allows, we are not liable for any loss that comes from using the service.
            </p>

            <h2>Changes and questions</h2>
            <p>
                These terms may be updated; the new version will be posted here with a new date, and continuing to use Ceeveekit means you accept it.
                Questions: contact <Contact />.
            </p>
        </LegalPage>
    );
}
