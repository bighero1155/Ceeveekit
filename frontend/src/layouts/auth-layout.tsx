import { FileText } from 'lucide-react';
import { type ReactNode } from 'react';
import { Link } from 'react-router-dom';

export default function AuthLayout({ title, description, children }: { title: string; description: string; children: ReactNode }) {
    return (
        <div className="bg-background text-foreground flex min-h-screen flex-col items-center justify-center gap-6 p-6">
            <div className="w-full max-w-sm space-y-6">
                <div className="flex flex-col items-center gap-2 text-center">
                    <Link to="/" className="mb-2 flex items-center gap-2 font-semibold">
                        <FileText className="text-primary size-6" /> Ceeveekit
                    </Link>
                    <h1 className="text-xl font-medium">{title}</h1>
                    <p className="text-muted-foreground text-sm">{description}</p>
                </div>
                {children}
            </div>
        </div>
    );
}
