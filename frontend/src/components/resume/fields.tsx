import InputError from '@/components/input-error';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useId } from 'react';

interface FieldProps {
    label: string;
    value: string;
    onChange: (value: string) => void;
    error?: string;
    placeholder?: string;
    type?: string;
    multiline?: boolean;
    className?: string;
    hint?: string;
}

export function Field({ label, value, onChange, error, placeholder, type = 'text', multiline, className, hint }: FieldProps) {
    const id = useId();

    return (
        <div className={`grid gap-1.5 ${className ?? ''}`}>
            <Label htmlFor={id}>{label}</Label>
            {multiline ? (
                <Textarea id={id} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} rows={5} />
            ) : (
                <Input id={id} type={type} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} />
            )}
            {hint && <p className="text-muted-foreground text-xs">{hint}</p>}
            <InputError message={error} />
        </div>
    );
}
