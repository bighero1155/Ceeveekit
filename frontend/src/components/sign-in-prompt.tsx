import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { FREE_DOWNLOADS } from '@/lib/guest-limits';
import { GUEST_SAVE_PATH } from '@/lib/guest-resume';
import { Check } from 'lucide-react';
import { Link } from 'react-router-dom';

export type PromptReason = 'downloads' | 'second-resume';

const text: Record<PromptReason, { title: string; description: string }> = {
    downloads: {
        title: `You've used your ${FREE_DOWNLOADS} free downloads`,
        description: 'Sign in with Google to keep downloading and printing. It is free.',
    },
    'second-resume': {
        title: 'Sign in to create another resume',
        description: 'You can make one resume without an account. Sign in with Google to make more. It is free.',
    },
};

/** Tells a guest what signing in gives them, when they reach a limit. */
export default function SignInPrompt({ reason, onClose }: { reason: PromptReason | null; onClose: () => void }) {
    return (
        <Dialog open={reason !== null} onOpenChange={(open) => !open && onClose()}>
            {reason && (
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>{text[reason].title}</DialogTitle>
                        <DialogDescription>{text[reason].description}</DialogDescription>
                    </DialogHeader>
                    <ul className="space-y-2 text-sm">
                        {['Unlimited downloads and printing', 'This resume saved to your account', 'As many resumes as you need'].map((benefit) => (
                            <li key={benefit} className="flex items-center gap-2">
                                <Check className="text-primary size-4 shrink-0 dark:text-blue-400" /> {benefit}
                            </li>
                        ))}
                    </ul>
                    <DialogFooter className="gap-2">
                        <Button variant="ghost" onClick={onClose}>
                            Not now
                        </Button>
                        <Button asChild>
                            <Link to="/login" state={signInToSave}>
                                Sign in
                            </Link>
                        </Button>
                    </DialogFooter>
                </DialogContent>
            )}
        </Dialog>
    );
}

/** Router state for /login: come back afterwards and save the guest resume. */
export const signInToSave = { from: GUEST_SAVE_PATH, notice: 'Sign in to save your resume and get unlimited downloads.' };
