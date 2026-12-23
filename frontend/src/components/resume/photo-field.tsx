import { Field } from '@/components/resume/fields';
import { driveImageUrl } from '@/lib/drive';
import { useState } from 'react';

/** Google Drive link input with a thumbnail, so sharing problems show up right away. */
export default function PhotoField({ value, onChange, error }: { value: string; onChange: (value: string) => void; error?: string }) {
    const src = driveImageUrl(value);
    const [failedSrc, setFailedSrc] = useState<string | null>(null);
    const failed = src !== null && src === failedSrc;

    const problem = failed
        ? 'Couldn\'t load this photo. In Google Drive, set Share → General access to "Anyone with the link", and check that the file is an image.'
        : value.trim() && !src
          ? 'Paste the link to a single Google Drive file, like https://drive.google.com/file/d/…/view'
          : error;

    return (
        <div className="flex items-start gap-3 sm:col-span-2">
            {src && !failed && (
                <img
                    src={src}
                    alt="Photo preview"
                    referrerPolicy="no-referrer"
                    onError={() => setFailedSrc(src)}
                    className="size-20 shrink-0 rounded-md border object-cover"
                />
            )}
            <Field
                label="Photo (Google Drive link)"
                value={value}
                onChange={onChange}
                placeholder="https://drive.google.com/file/d/…/view"
                hint={'Optional. Share the photo as "Anyone with the link" in Google Drive, then paste the link here.'}
                error={problem}
                className="flex-1"
            />
        </div>
    );
}
