import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';

interface Props<T> {
  items: T[];
  itemHeight: number;
  render: (item: T, index: number) => ReactNode;
  overscan?: number;
  className?: string;
  getKey?: (item: T, index: number) => string;
}

/**
 * A minimal fixed-height virtual list. Only the rows in (and just around) the
 * viewport are mounted, so a page with thousands of links scrolls smoothly.
 * The scroll container is the element itself — give it a bounded height.
 */
export function VirtualList<T>({
  items,
  itemHeight,
  render,
  overscan = 6,
  className,
  getKey,
}: Props<T>) {
  const ref = useRef<HTMLDivElement>(null);
  const [scrollTop, setScrollTop] = useState(0);
  const [viewport, setViewport] = useState(480);

  useLayoutEffect(() => {
    const measure = () => setViewport(ref.current?.clientHeight ?? 480);
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, []);

  // Reset scroll when the item set shrinks below the current offset.
  useEffect(() => {
    if (ref.current && ref.current.scrollTop > items.length * itemHeight) {
      ref.current.scrollTop = 0;
      setScrollTop(0);
    }
  }, [items.length, itemHeight]);

  const total = items.length * itemHeight;
  const start = Math.max(0, Math.floor(scrollTop / itemHeight) - overscan);
  const visibleCount = Math.ceil(viewport / itemHeight) + overscan * 2;
  const end = Math.min(items.length, start + visibleCount);
  const slice = items.slice(start, end);

  return (
    <div ref={ref} className={className} onScroll={(e) => setScrollTop(e.currentTarget.scrollTop)}>
      <div style={{ height: total, position: 'relative' }}>
        <div style={{ transform: `translateY(${start * itemHeight}px)` }}>
          {slice.map((item, i) => (
            <div key={getKey ? getKey(item, start + i) : start + i} style={{ height: itemHeight }}>
              {render(item, start + i)}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
