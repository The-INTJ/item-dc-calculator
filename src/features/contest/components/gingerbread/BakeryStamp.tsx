import type { ReactNode } from 'react';

// Small two-color cutter shapes. The surrounding label supplies the accessible name.
const cutters: Record<string, ReactNode> = {
  construction: <>
    <path fill="#ba7145" d="M5 13 16 4l11 9v14H5z" />
    <path d="m3 14 13-11 13 11M8 13l2 2 3-2 3 2 3-2 3 2 2-2m-11 14v-7a3 3 0 0 1 6 0v7" />
  </>,
  icing: <>
    <path fill="#4b8374" d="m7 22 6-13 3 1 3-5 8 5-3 5 2 2-13 9z" />
    <path d="m13 10 11 7M8 22l5 4-7 2 2-6Zm-4 7c-2 1-2-2-3-1" />
  </>,
  candy: <>
    <circle cx="16" cy="16" r="12" fill="#aa3840" />
    <path d="M16 16Q7 17 5 11m11 5Q12 8 17 4m-1 12q5-8 11-5m-11 5q10 1 9 8m-9-8q3 9-3 12m3-12q-4 9-11 6" />
  </>,
  story: <>
    <path fill="#76518c" d="M2 7q7-3 14 2 7-5 14-2v19q-7-3-14 2-7-5-14-2z" />
    <path d="M16 10v17M6 13q3-1 6 1m-6 4q3-1 6 1" />
    <path fill="#f4c767" d="m23 10 1.4 3.6 3.6 1.4-3.6 1.4L23 20l-1.4-3.6L18 15l3.6-1.4z" />
  </>,
  birthday: <>
    <path fill="#b67448" d="M5 16h22v11H5z" />
    <path d="M5 18q3 5 6 0 3 5 6 0 3 5 6 0 2 3 4 0M16 16v-5M4 28h24" />
    <path d="M16 10c-5-2-1-6 1-8 1 4 3 7-1 8Z" fill="#e8ad46" />
  </>,
};

export function BakeryStamp({ shape }: { shape: string }) {
  return (
    <svg className="bakery-stamp" data-shape={shape} viewBox="0 0 32 32" fill="none" stroke="currentColor"
      strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      {cutters[shape] ?? cutters.candy}
    </svg>
  );
}
