import type { CSSProperties } from 'react';
import { BakeryStamp } from './BakeryStamp';

// Deterministic lanes keep the same piece falling across live ballot updates.
const shapes = ['cookie', 'candy', 'star', 'cane', 'flake', 'icing', 'cookie', 'star', 'candy', 'construction'];

export function CandyShower() {
  return (
    <div className="sugar-snow" aria-hidden="true">
      {Array.from({ length: 32 }, (_, i) => (
        <i key={i} style={{
          left: `${(i * 37) % 100}%`,
          animationDuration: `${8 + i % 6 * 1.45}s`,
          animationDelay: `-${(i * 2.87) % 12}s`,
          fontSize: `${1.05 + (i % 7) * .32}rem`,
        }}>
          <BakeryStamp shape={shapes[i % shapes.length]} />
        </i>
      ))}
    </div>
  );
}

/** Two showers of sprinkles from the wings, keyed by the event that fired them. */
export function CandyBurst({ grand = false }: { grand?: boolean }) {
  return (
    <div className="sugar-burst" aria-hidden="true" data-grand={grand || undefined}>
      {Array.from({ length: grand ? 80 : 44 }, (_, i) => (
        <i key={i} style={{
          '--flight': `${(i % 2 ? -1 : 1) * (10 + (i * 47) % 55)}vw`,
          '--height': `-${28 + (i * 31) % 56}vh`,
          '--delay': `${(i * 73) % (grand ? 750 : 280)}ms`,
          '--speed': `${1400 + (i * 101) % 950}ms`,
        } as CSSProperties} />
      ))}
    </div>
  );
}
