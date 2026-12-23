import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogClose,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import AppLayout from '@/layouts/app-layout';
import { api, formErrors, type ValidationErrors } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { clearAllDrafts } from '@/lib/drafts';
import { type User } from '@/types/user';
import { CircleCheck, LoaderCircle } from 'lucide-react';
import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';

export default function Settings() {
    useEffect(() => {
        document.title = 'Settings - Ceeveekit';
    }, []);

    return (
        <AppLayout>
            <div className="mx-auto w-full max-w-2xl space-y-6 p-4 py-8">
                <h1 className="text-2xl font-semibold">Settings</h1>
                <ProfileSection />
                <DeleteAccountSection />
            </div>
        </AppLayout>
    );
}

function Section({ title, description, children, danger }: { title: string; description: string; children: ReactNode; danger?: boolean }) {
    return (
        <section className={`bg-card rounded-xl border p-5 ${danger ? 'border-destructive/40' : ''}`}>
            <h2 className="font-semibold">{title}</h2>
            <p className="text-muted-foreground mb-4 text-sm">{description}</p>
            {children}
        </section>
    );
}

function ProfileSection() {
    const { user, setUser } = useAuth();
    const [name, setName] = useState(user?.name ?? '');
    const [errors, setErrors] = useState<ValidationErrors>({});
    const [processing, setProcessing] = useState(false);
    const [saved, setSaved] = useState(false);

    const submit = async (e: FormEvent) => {
        e.preventDefault();
        setProcessing(true);
        setErrors({});
        try {
            setUser(await api.put<User>('/user', { name }));
            setSaved(true);
        } catch (err) {
            setErrors(formErrors(err));
        } finally {
            setProcessing(false);
        }
    };

    return (
        <Section title="Profile" description="You sign in with Google, so your email address comes from your Google account">
            <form onSubmit={submit} className="grid gap-4">
                <div className="grid gap-2">
                    <Label htmlFor="name">Name</Label>
                    <Input
                        id="name"
                        required
                        autoComplete="name"
                        value={name}
                        onChange={(e) => {
                            setName(e.target.value);
                            setSaved(false);
                        }}
                    />
                    <InputError message={errors.name} />
                </div>
                <div className="grid gap-2">
                    <Label htmlFor="email">Email address</Label>
                    <Input id="email" value={user?.email ?? ''} readOnly disabled />
                </div>
                <InputError message={errors.form} />
                <div className="flex items-center gap-3">
                    <Button type="submit" disabled={processing || name === user?.name}>
                        {processing && <LoaderCircle className="animate-spin" />} Save
                    </Button>
                    {saved && (
                        <span className="text-muted-foreground flex items-center gap-1 text-sm" aria-live="polite">
                            <CircleCheck className="size-4 text-green-600" /> Saved.
                        </span>
                    )}
                </div>
            </form>
        </Section>
    );
}

function DeleteAccountSection() {
    const { user, signOutLocally } = useAuth();
    const navigate = useNavigate();
    const [email, setEmail] = useState('');
    const [errors, setErrors] = useState<ValidationErrors>({});
    const [processing, setProcessing] = useState(false);

    const submit = async (e: FormEvent) => {
        e.preventDefault();
        setProcessing(true);
        setErrors({});
        try {
            await api.delete('/user', { email });
            clearAllDrafts();
            signOutLocally();
            navigate('/', { replace: true });
        } catch (err) {
            setErrors(formErrors(err));
            setProcessing(false);
        }
    };

    return (
        <Section danger title="Delete account" description="Removes your account and every resume in it. This can't be undone.">
            <Dialog
                onOpenChange={(open) => {
                    if (!open) {
                        setEmail('');
                        setErrors({});
                    }
                }}
            >
                <DialogTrigger asChild>
                    <Button variant="destructive">Delete account</Button>
                </DialogTrigger>
                <DialogContent>
                    <form onSubmit={submit} className="grid gap-4">
                        <DialogHeader>
                            <DialogTitle>Delete your account?</DialogTitle>
                            <DialogDescription>All your resumes will be deleted with it. Type your email address to confirm.</DialogDescription>
                        </DialogHeader>
                        <div className="grid gap-2">
                            <Label htmlFor="confirm_email">Email address</Label>
                            <Input
                                id="confirm_email"
                                type="email"
                                required
                                autoFocus
                                autoComplete="off"
                                placeholder={user?.email}
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                            />
                            <InputError message={errors.email ?? errors.form} />
                        </div>
                        <DialogFooter>
                            <DialogClose asChild>
                                <Button type="button" variant="outline">
                                    Cancel
                                </Button>
                            </DialogClose>
                            <Button type="submit" variant="destructive" disabled={processing}>
                                {processing && <LoaderCircle className="animate-spin" />} Delete account
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>
        </Section>
    );
}
