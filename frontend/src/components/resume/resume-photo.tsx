import { driveImageUrl } from '@/lib/drive';
import { useState } from 'react';

/** The resume photo. Renders nothing when there is no link or it can't load. */
export function ResumePhoto({ url, className }: { url: string; className?: string }) {
    const src = driveImageUrl(url);
    const [failedSrc, setFailedSrc] = useState<string | null>(null);

    if (!src || src === failedSrc) return null;

    return (
        <img src={src} alt="" referrerPolicy="no-referrer" onError={() => setFailedSrc(src)} className={`shrink-0 object-cover ${className ?? ''}`} />
    );
}
