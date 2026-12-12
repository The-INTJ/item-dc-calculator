import type { Entry } from '../../contexts/contest/contestTypes';

export function BuildStatusMark({ done }: { done: boolean }) {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {done ? <path d="M4 12.5 9.5 18 20 6.5" /> : <>
        <circle cx="12" cy="13.5" r="8" />
        <path d="M10 2h4M12 2v3.5M19.5 4.5 18 7M12 9v4.5l3 2" />
      </>}
    </svg>
  );
}

export function BuildStatusBadge({ status = 'in-progress' }: { status?: Entry['buildStatus'] }) {
  const done = status === 'done';
  return (
    <span className="bakery-build-badge" data-status={status}>
      <BuildStatusMark done={done} />
      {done ? 'Done' : 'In progress'}
    </span>
  );
}
