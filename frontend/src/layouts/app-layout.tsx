import AppLogo from '@/components/app-logo';
import { Button } from '@/components/ui/button';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useAppearance, type Appearance } from '@/hooks/use-appearance';
import { useAuth } from '@/lib/auth';
import { ChevronDown, LogOut, Monitor, Moon, Settings, Sun } from 'lucide-react';
import { type ReactNode } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';

const themes: { value: Appearance; label: string; icon: typeof Sun }[] = [
    { value: 'light', label: 'Light', icon: Sun },
    { value: 'dark', label: 'Dark', icon: Moon },
    { value: 'system', label: 'System', icon: Monitor },
];

const NAV = [
    { to: '/resumes', label: 'My resumes' },
    { to: '/jobs', label: 'Find jobs' },
    { to: '/training', label: 'Training' },
];

export default function AppLayout({ children }: { children: ReactNode }) {
    const { user, logout } = useAuth();
    const { appearance, updateAppearance } = useAppearance();
    const navigate = useNavigate();

    const signOut = async () => {
        await logout();
        navigate('/');
    };

    return (
        <div className="bg-background text-foreground flex min-h-dvh flex-col">
            <header className="border-b print:hidden">
                <div className="mx-auto flex h-14 max-w-screen-2xl items-center gap-2 px-3 sm:gap-6 sm:px-4">
                    <Link
                        to={user ? '/resumes' : '/'}
                        className="flex shrink-0 items-center gap-2 font-semibold"
                        aria-label={user ? 'Ceeveekit, my resumes' : 'Ceeveekit, home'}
                    >
                        <AppLogo /> <span className="hidden sm:inline">Ceeveekit</span>
                    </Link>
                    {user && (
                        <nav className="-mx-1 flex min-w-0 gap-1 overflow-x-auto px-1 text-sm" aria-label="Main">
                            {NAV.map(({ to, label }) => (
                                <NavLink
                                    key={to}
                                    to={to}
                                    end={to === '/resumes'}
                                    className={({ isActive }) =>
                                        `shrink-0 rounded-md px-2 py-2 whitespace-nowrap sm:px-3 sm:py-1.5 ${isActive ? 'bg-accent text-accent-foreground dark:bg-muted dark:text-foreground font-medium' : 'text-muted-foreground hover:text-foreground'}`
                                    }
                                >
                                    {label}
                                </NavLink>
                            ))}
                        </nav>
                    )}

                    <div className="ml-auto shrink-0">
                        {user ? (
                            <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                    <Button variant="ghost" className="gap-2 px-2 sm:px-4" aria-label="Account menu">
                                        <span className="hidden max-w-40 truncate sm:inline">{user?.name}</span> <ChevronDown className="size-4" />
                                    </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end" className="w-56">
                                    <DropdownMenuLabel className="font-normal">
                                        <p className="font-medium">{user?.name}</p>
                                        <p className="text-muted-foreground truncate text-xs">{user?.email}</p>
                                    </DropdownMenuLabel>
                                    <DropdownMenuSeparator />
                                    <DropdownMenuItem asChild>
                                        <Link to="/settings">
                                            <Settings /> Settings
                                        </Link>
                                    </DropdownMenuItem>
                                    <DropdownMenuSeparator />
                                    {themes.map(({ value, label, icon: Icon }) => (
                                        <DropdownMenuItem key={value} onSelect={() => updateAppearance(value)}>
                                            <Icon /> {label} {appearance === value && <span className="ml-auto text-xs">✓</span>}
                                        </DropdownMenuItem>
                                    ))}
                                    <DropdownMenuSeparator />
                                    <DropdownMenuItem onSelect={signOut}>
                                        <LogOut /> Log out
                                    </DropdownMenuItem>
                                </DropdownMenuContent>
                            </DropdownMenu>
                        ) : (
                            <Button variant="outline" asChild>
                                <Link to="/login">Sign in</Link>
                            </Button>
                        )}
                    </div>
                </div>
            </header>

            <main className="mx-auto flex w-full max-w-screen-2xl flex-1 flex-col">{children}</main>
        </div>
    );
}
