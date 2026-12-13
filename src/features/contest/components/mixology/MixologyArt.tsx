import { Glass } from './Glass';

export function MixologyArt() {
  return <div className="mix-art" aria-hidden="true">
    <div className="mix-art__sun" />
    <Glass index={1} /><Glass index={0} /><Glass index={2} />
    <i /><i /><i /><i /><i />
  </div>;
}

function Mark({ shape }: { shape: string }) {
  switch (shape.toLowerCase()) {
    case 'aroma':
      return <>
        <path fill="#60dcb2" d="M23 40Q4 39 6 16Q27 19 23 40M23 40Q18 15 41 11Q42 32 23 40" />
        <path stroke="#165545" d="M23 39L12 25M23 39L35 20" />
        <path d="M15 12C9 8 19 7 14 4M24 15C17 9 28 9 23 3" />
      </>;
    case 'balance':
    case 'taste':
      return <>
        <path fill="#ff8e40" d="M4 14H44A20 20 0 0 1 4 14Z" />
        <path fill="#ffd161" d="M9 14H39A15 15 0 0 1 9 14Z" />
        <path d="M24 14V29M24 14L13 24M24 14L35 24" />
      </>;
    case 'presentation':
      return <>
        <path d="M23 31Q19 20 32 7Q28 14 35 30" />
        <path fill="#76dc97" d="M32 7Q21 20 10 6Q21 1 32 7Z" />
        <circle cx="32" cy="30" r="9" fill="#d63458" />
        <circle cx="16" cy="32" r="10" fill="#ff5671" />
        <path d="M11 30L14 27M30 26L33 25" />
      </>;
    case 'crown':
      return <path fill="#ed9e3f" d="M9 37L4 13L16 22L24 7L32 22L44 13L39 37ZM10 31H38" />;
    case 'overall':
    case 'glass':
      return <>
        <path d="M24 28V41M15 41H33M7 12H41L24 29Z" fill="#ff697b" />
        <circle cx="35" cy="11" r="7" fill="#afd765" />
      </>;
    default:
      return <path fill="#ffad50" d="M21 5Q23 23 39 25Q24 26 21 43Q19 27 4 25Q20 23 21 5ZM37 4V16M31 10H43" />;
  }
}

export function TastingIcon({ shape }: { shape: string }) {
  return <svg viewBox="0 0 48 48" className="mix-icon" aria-hidden="true" stroke="#fff1c8" strokeWidth="2"
    strokeLinejoin="round" strokeLinecap="round" fill="none"><Mark shape={shape} /></svg>;
}

export function Fizz() {
  return <div className="mix-bubbles" aria-hidden="true">
    {Array.from({ length: 24 }, (_, i) => <i key={i} style={{
      left: `${(i * 37) % 100}%`, width: `${6 + i % 5 * 4}px`,
      animationDuration: `${6 + i % 6}s`, animationDelay: `-${i * 0.87}s`,
    }} />)}
  </div>;
}
