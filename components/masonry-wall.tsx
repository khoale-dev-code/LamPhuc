'use client';

import { useLayoutEffect, useRef, type ReactNode } from 'react';

/** CSS-column fallback before hydration, measured grid after hydration. */
export function MasonryWall({ children, few }: { children: ReactNode; few: boolean }) {
  const root = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const wall = root.current;
    if (!wall || typeof ResizeObserver === 'undefined') return;
    const items = Array.from(wall.querySelectorAll<HTMLElement>(':scope > .fp-wall-item'));
    wall.dataset.masonry = 'ready';
    function update() {
      if (!wall) return;
      const gap = parseFloat(getComputedStyle(wall).columnGap) || 0;
      const spans = items.map(item => Math.max(1, Math.ceil(item.getBoundingClientRect().height + gap)));
      items.forEach((item, i) => {
        const next = `span ${spans[i]}`;
        if (item.style.gridRowEnd !== next) item.style.gridRowEnd = next;
      });
    }
    update();
    const observer = new ResizeObserver(update);
    items.forEach(item => observer.observe(item));
    window.addEventListener('resize', update);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', update);
      delete wall.dataset.masonry;
      items.forEach(item => item.style.removeProperty('grid-row-end'));
    };
  }, [children]);
  return <div ref={root} className="fp-photo-wall" data-few={few ? 'true' : 'false'} aria-label="Photographs from all projects">{children}</div>;
}
