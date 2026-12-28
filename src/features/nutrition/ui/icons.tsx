const paths = {
  plus: 'M12 5v14M5 12h14',
  close: 'M6 6l12 12M6 18L18 6',
  left: 'M15 5l-7 7 7 7',
  right: 'M9 5l7 7-7 7',
  back: 'M20 12H4m7-7-7 7 7 7',
  controls: 'M3 7h5m4 0h9M3 17h9m4 0h5M8 4v6m8 4v6',
  edit: 'M4 16 16 4l4 4L8 20H4zm10-10 4 4',
  diary: 'M4 5a2 2 0 0 1 2-2h13v18H6a2 2 0 0 1-2-2zm0 14q0-2 2-2h13M9 8h6m-6 4h4',
  overview: 'M3 3h7v9H3zM3 16h7v5H3zM14 3h7v5h-7zM14 12h7v9h-7z',
  trends: 'M3 18l6-7 4 3 8-10m-6 0h6v6',
  nutrients: 'M4 6h16M4 12h16M4 18h16M7 5v2m9 4v2m-5 4v2',
  down: 'm5 9 7 7 7-7',
  refresh: 'M20 6v5h-5M4 18v-5h5M4 9a8 8 0 0 1 15-1l1 3M4 13l1 3a8 8 0 0 0 15-1',
  clock: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0M12 6v6l4 2',
  flame: 'M12 22c-5 0-8-4-8-8s3-6 4-9c2 1 3 4 3 5 3-3 3-5 3-8 4 4 6 8 6 12s-3 8-8 8z',
  leaf: 'M3 21 15 9M6 18C0 7 13 4 21 3c-1 10-3 20-15 15Z',
  target: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0',
  scale: 'M4 5q0-2 2-2h12q2 0 2 2v14q0 2-2 2H6q-2 0-2-2zM8 9q4-3 8 0m-4 3 2-5',
};

export function Icon({ name, size = 18 }: { name: keyof typeof paths; size?: number }) {
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24"
    fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d={paths[name]} />
  </svg>;
}
