'use client';

import { useLayoutEffect, useRef } from 'react';

/** Reconcile by contestant ID so names, badges and vote counts travel together as votes land. */
export function useMovingCards(order: string) {
  const grid = useRef<HTMLUListElement>(null);
  const positions = useRef(new Map<string, [number, number]>());
  useLayoutEffect(() => {
    const list = grid.current;
    if (!list) return;
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches || list.closest('[data-bakery-still]');
    const next = new Map<string, [number, number]>();
    list.querySelectorAll<HTMLElement>('[data-build]').forEach((item) => {
      const id = item.dataset.build!;
      const previous = positions.current.get(id);
      const x = item.offsetLeft;
      const y = item.offsetTop;
      next.set(id, [x, y]);
      if (still || !previous || !item.animate) return;
      const dx = previous[0] - x;
      const dy = previous[1] - y;
      if (dx || dy) item.animate([
        { transform: `translate(${dx}px, ${dy}px)` }, { transform: 'none' },
      ], { duration: 530, easing: 'cubic-bezier(.22,.9,.3,1)' });
    });
    positions.current = next;
  }, [order]);
  return grid;
}
