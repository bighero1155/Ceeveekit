import { useConfirm } from '@/components/confirm-dialog';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { api } from '@/lib/api';
import { Check, Copy, Link2Off, LoaderCircle, Share2 } from 'lucide-react';
import { useState } from 'react';

export const shareUrl = (token: string) => `${window.location.origin}/r/${token}`;

/**
 * Turns a public read-only link on or off. Anyone with the link can view and
 * download the resume; turning it off and on again gives a new link.
 */
export default function ShareDialog({ resumeId, token: initial, className }: { resumeId: number; token: string | null; className?: string }) {
    const [token, setToken] = useState(initial);
    const [busy, setBusy] = useState(false);
    const [copied, setCopied] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const { confirm } = useConfirm();

    const run = async (action: () => Promise<void>) => {
        setBusy(true);
        setError(null);
        try {
            await action();
        } catch {
            setError('Something went wrong. Please try again.');
        } finally {
            setBusy(false);
        }
    };

    const create = () =>
        run(async () => {
            const res = await api.post<{ share_token: string }>(`/resumes/${resumeId}/share`);
            setToken(res.share_token);
        });

    const remove = async () => {
        const ok = await confirm({
            title: 'Turn off this link?',
            description: 'Anyone you sent it to will no longer be able to open your resume. If you share again later, you get a new link.',
            confirmLabel: 'Turn off link',
            tone: 'destructive',
            icon: Link2Off,
        });
        if (!ok) return;
        await run(async () => {
            await api.delete(`/resumes/${resumeId}/share`);
            setToken(null);
        });
    };

    const copy = async () => {
        if (!token) return;
        try {
            await navigator.clipboard.writeText(shareUrl(token));
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        } catch {
            setError('Could not copy. Select the link and copy it yourself.');
        }
    };

    return (
        <Dialog>
            <DialogTrigger asChild>
                <Button variant="outline" className={className}>
                    <Share2 /> Share
                </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-lg">
                <DialogHeader>
                    <DialogTitle>Share a link</DialogTitle>
                    <DialogDescription>
                        Anyone with the link can view and download this resume, without signing in. They can't edit it. Changes you make show up on
                        the link straight away.
                    </DialogDescription>
                </DialogHeader>

                {token ? (
                    <div className="space-y-3">
                        <div className="flex gap-2">
                            <Input readOnly value={shareUrl(token)} onFocus={(e) => e.target.select()} aria-label="Share link" />
                            <Button type="button" onClick={copy} className="shrink-0">
                                {copied ? <Check /> : <Copy />} {copied ? 'Copied' : 'Copy'}
                            </Button>
                        </div>
                        <div className="flex items-center justify-between gap-2">
                            <a href={shareUrl(token)} target="_blank" rel="noreferrer" className="text-sm underline underline-offset-4">
                                Open link
                            </a>
                            <Button type="button" variant="ghost" className="text-destructive" onClick={remove} disabled={busy}>
                                {busy && <LoaderCircle className="animate-spin" />} Turn off link
                            </Button>
                        </div>
                    </div>
                ) : (
                    <Button type="button" onClick={create} disabled={busy} className="w-fit">
                        {busy && <LoaderCircle className="animate-spin" />} Create link
                    </Button>
                )}

                {error && (
                    <p className="text-destructive text-sm" role="alert">
                        {error}
                    </p>
                )}
            </DialogContent>
        </Dialog>
    );
}
