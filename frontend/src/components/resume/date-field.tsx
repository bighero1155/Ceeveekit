import InputError from '@/components/input-error';
import { Label } from '@/components/ui/label';
import { formatDate, isCanonicalDate, MONTHS } from '@/lib/dates';
import { useId } from 'react';

const NOW = new Date().getFullYear();
const YEARS = Array.from({ length: NOW + 8 - 1960 + 1 }, (_, i) => NOW + 8 - i);

const selectClass =
    'border-input bg-background focus-visible:ring-ring h-10 min-w-0 rounded-md border px-2 text-base focus-visible:ring-2 focus-visible:outline-none disabled:opacity-50 md:text-sm';

/**
 * Month + year picker. Stores "YYYY-MM", or "YYYY" when no month is picked,
 * or "" for no date. Old free-text dates are shown so they can be replaced.
 */
export function DateField({
    label,
    value,
    onChange,
    disabled,
    error,
    className,
}: {
    label: string;
    value: string;
    onChange: (value: string) => void;
    disabled?: boolean;
    error?: string;
    className?: string;
}) {
    const id = useId();
    const canonical = isCanonicalDate(value);
    const [year = '', month = ''] = canonical ? value.split('-') : [];

    const set = (y: string, m: string) => onChange(y ? (m ? `${y}-${m}` : y) : '');

    return (
        <div className={`grid gap-1.5 ${className ?? ''}`}>
            <Label htmlFor={id}>{label}</Label>
            <div className="flex gap-2">
                <select
                    aria-label={`${label} month`}
                    className={`${selectClass} flex-1`}
                    value={month}
                    disabled={disabled || !year}
                    onChange={(e) => set(year, e.target.value)}
                >
                    <option value="">{year ? 'No month' : 'Month'}</option>
                    {MONTHS.map((name, i) => (
                        <option key={name} value={String(i + 1).padStart(2, '0')}>
                            {name}
                        </option>
                    ))}
                </select>
                <select
                    id={id}
                    aria-label={`${label} year`}
                    className={`${selectClass} w-24`}
                    value={year}
                    disabled={disabled}
                    onChange={(e) => set(e.target.value, month)}
                >
                    <option value="">Year</option>
                    {YEARS.map((y) => (
                        <option key={y} value={y}>
                            {y}
                        </option>
                    ))}
                </select>
            </div>
            {!canonical && (
                <p className="text-xs text-amber-700 dark:text-amber-400">Saved as “{formatDate(value)}”. Pick a month and year to replace it.</p>
            )}
            <InputError message={error} />
        </div>
    );
}
