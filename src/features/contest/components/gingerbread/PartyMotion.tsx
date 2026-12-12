'use client';

import { createContext, useContext, useState, type ReactNode } from 'react';
import { MaterialSymbol } from '../ui/MaterialSymbol';

const Motion = createContext({ still: false, toggle: () => {} });

/** Pause decorative motion without pausing votes or the host's award cues. */
export function PartyMotion({ children }: { children: ReactNode }) {
  const [still, setStill] = useState(false);
  return (
    <Motion.Provider value={{ still, toggle: () => setStill((value) => !value) }}>
      <div data-bakery-still={still || undefined}>{children}</div>
    </Motion.Provider>
  );
}

export function MotionButton() {
  const { still, toggle } = useContext(Motion);
  const label = still ? 'Resume effects' : 'Pause effects';
  return (
    <button type="button" className="bakery-sound bakery-motion" aria-label={label} title={label} onClick={toggle}>
      <MaterialSymbol name={still ? 'play_arrow' : 'pause'} />
      {label}
    </button>
  );
}
