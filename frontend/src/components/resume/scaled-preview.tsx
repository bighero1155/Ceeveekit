import { useEffect, useRef, useState, type ReactNode } from 'react';

/**
 * Scales a sheet of paper down so it fits the width of its container. The
 * sheet's own width is measured, so any paper size works.
 */
export default function ScaledPreview({ children }: { children: ReactNode }) {
    const outer = useRef<HTMLDivElement>(null);
    const inner = useRef<HTMLDivElement>(null);
    const [scale, setScale] = useState(1);
    const [height, setHeight] = useState(1123);

    useEffect(() => {
        if (!outer.current || !inner.current) return;
        const observer = new ResizeObserver(() => {
            if (!outer.current || !inner.current) return;
            const width = inner.current.offsetWidth || 1;
            setScale(Math.min(1, outer.current.clientWidth / width));
            setHeight(inner.current.offsetHeight);
        });
        observer.observe(outer.current);
        observer.observe(inner.current);
        return () => observer.disconnect();
    }, []);

    return (
        <div ref={outer} className="w-full" style={{ height: height * scale }}>
            <div ref={inner} className="w-max origin-top-left" style={{ transform: `scale(${scale})` }}>
                {children}
            </div>
        </div>
    );
}
