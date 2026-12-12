'use client';

import { useSyncExternalStore } from 'react';
import { soundState, subscribeToSound, toggleSound } from '../../lib/gingerbreadSounds';
import { MaterialSymbol } from '../ui/MaterialSymbol';

export function SoundToggle({ compact = false }: { compact?: boolean }) {
  const state = useSyncExternalStore(subscribeToSound, soundState, () => 'unavailable' as const);
  if (state === 'unavailable') return null;
  const on = state === 'playing';
  const label = on ? 'Mute sounds' : 'Enable sounds';
  return (
    <button type="button" className="bakery-sound" onClick={toggleSound} aria-label={label} title={label}>
      <MaterialSymbol name={on ? 'volume_up' : 'volume_off'} />
      {!compact && label}
    </button>
  );
}
