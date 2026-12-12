import type { ReactNode } from 'react';

// Small two-color cutter shapes. The surrounding label supplies the accessible name.
const cutters: Record<string, ReactNode> = {
  cookie: <>
    <path fill="#c57b44" d="M12 13a6 6 0 1 1 8 0l6-1a3 3 0 0 1 1 6l-5 1 3 6a3.3 3.3 0 0 1-6 3l-3-5-3 5a3.3 3.3 0 0 1-6-3l3-6-5-1a3 3 0 0 1 1-6z" />
    <path d="M14 7h.1M18 7h.1M14 10q2 2 4 0m-2 8v.1m0 2.5v.1" />
    <path fill="#a73644" strokeWidth="1" d="m12 13 4 1.5 4-1.5v4l-4-1.5-4 1.5z" />
  </>,
  star: <path fill="#ebaa48" d="m16 2 4.2 9 9.8 1.3-7.2 6.9 1.9 10L16 24l-8.7 5 1.9-9.8L2 12.3 11.8 11z" />,
  crown: <>
    <path fill="#f5b73e" d="m4 9 7 6 5-10 5 10 7-6-3 17H7z" />
    <path d="M7 22h18" />
    <circle fill="#af3145" cx="16" cy="17" r="2.3" />
  </>,
  cane: <>
    <path strokeWidth="7" d="m9 28 8-20a5.5 5.5 0 1 1 10 4" />
    <path strokeWidth="4.7" strokeDasharray="3 4" strokeLinecap="butt" stroke="#bd3f4c" d="m9 29 8-21a5.5 5.5 0 1 1 10 4" />
  </>,
  flake: <>
    {[0, 60, 120].map((angle) => <path key={angle} transform={`rotate(${angle} 16 16)`}
      d="M16 2v28M12 5l4 4 4-4m-8 22 4-4 4 4" />)}
  </>,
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
