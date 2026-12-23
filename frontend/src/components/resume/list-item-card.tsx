import { Button } from '@/components/ui/button';
import { ArrowDown, ArrowUp, Trash2 } from 'lucide-react';
import { type ReactNode } from 'react';

interface Props {
    label: string;
    index: number;
    count: number;
    onMove: (from: number, to: number) => void;
    onRemove: () => void;
    children: ReactNode;
}

export default function ListItemCard({ label, index, count, onMove, onRemove, children }: Props) {
    return (
        <div className="bg-background rounded-lg border p-3 transition-colors focus-within:border-blue-500/50 dark:focus-within:border-blue-400/50">
            <div className="mb-3 flex items-center justify-between gap-2">
                <p className="text-muted-foreground truncate text-sm font-medium">{label}</p>
                <div className="flex shrink-0 gap-1">
                    <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="size-8"
                        disabled={index === 0}
                        onClick={() => onMove(index, index - 1)}
                        aria-label="Move up"
                    >
                        <ArrowUp className="size-4" />
                    </Button>
                    <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="size-8"
                        disabled={index === count - 1}
                        onClick={() => onMove(index, index + 1)}
                        aria-label="Move down"
                    >
                        <ArrowDown className="size-4" />
                    </Button>
                    <Button type="button" variant="ghost" size="icon" className="text-destructive size-8" onClick={onRemove} aria-label="Remove">
                        <Trash2 className="size-4" />
                    </Button>
                </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">{children}</div>
        </div>
    );
}
