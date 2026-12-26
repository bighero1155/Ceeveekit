import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';

/**
 * Scales a sheet of paper down so it fits the width of its container. The
 * sheet's own width is measured, so any paper size works. Printing ignores
 * the scaling and uses the real size.
 */
export default function ScaledPreview({ children }: { children: ReactNode }) {
    const outer = useRef<HTMLDivElement>(null);
    const inner = useRef<HTMLDivElement>(null);
    const [scale, setScale] = useState(1);
    const [height, setHeight] = useState(1123);

    // Before the first paint, so the sheet never flashes at full size.
    useLayoutEffect(() => {
        const measure = () => {
            if (!outer.current || !inner.current) return;
            const width = inner.current.offsetWidth || 1;
            setScale(Math.min(1, outer.current.clientWidth / width));
            setHeight(inner.current.offsetHeight);
        };
        measure();
        const observer = new ResizeObserver(measure);
        if (outer.current) observer.observe(outer.current);
        if (inner.current) observer.observe(inner.current);
        return () => observer.disconnect();
    }, []);

    return (
        // The sheet is positioned absolutely so its real width can't stretch
        // the page on small screens.
        <div ref={outer} className="relative w-full print:h-auto!" style={{ height: height * scale }}>
            <div
                ref={inner}
                className="absolute top-0 left-0 w-max origin-top-left print:static! print:transform-none!"
                style={{ transform: `scale(${scale})` }}
            >
                {children}
            </div>
        </div>
    );
}
