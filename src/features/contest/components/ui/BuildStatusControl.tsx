'use client';

import { useState } from 'react';
import { useContestStore } from '../../contexts/contest/ContestContext';
import type { BuildStatus, Entry } from '../../contexts/contest/contestTypes';
import { playCue, unlockSound } from '../../lib/gingerbreadSounds';
import { BuildStatusMark } from '../gingerbread/BuildStatusBadge';

/** Save status independently, even before the baker has named the build. */
export function BuildStatusControl({ contestId, entry }: { contestId: string; entry: Entry }) {
  const { setMatchupEntryName } = useContestStore();
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);
  const current = entry.buildStatus ?? 'in-progress';

  async function save(buildStatus: BuildStatus) {
    if (saving || buildStatus === current) return;
    unlockSound();
    setSaving(true);
    setFailed(false);
    try {
      const result = await setMatchupEntryName(contestId, entry.matchupId, entry.id, { buildStatus });
      if (result) playCue('saved');
      else setFailed(true);
    } catch {
      setFailed(true);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="bakery-build-control" role="group" aria-label="Build status">
      <div className="bakery-build-control__heading">
        <strong>Build status</strong>
        <span role="status">{saving ? 'Saving…' : 'Saves automatically'}</span>
      </div>
      <div className="bakery-build-control__options" aria-busy={saving}>
        {(['in-progress', 'done'] as const).map((value) => (
          <button key={value} type="button" aria-pressed={current === value} aria-disabled={saving}
            onClick={() => void save(value)}>
            <BuildStatusMark done={value === 'done'} />
            {value === 'done' ? 'Done' : 'In progress'}
          </button>
        ))}
      </div>
      {failed && <p role="alert">Couldn’t save your build status. Tap to try again.</p>}
    </div>
  );
}
