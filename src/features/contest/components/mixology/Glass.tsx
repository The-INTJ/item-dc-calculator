import { useId } from 'react';

const glasses = [
  { bowl: 'M12 34H108L60 83Z', stem: 83, light: '#ffad7b', dark: '#ee3459' },
  { bowl: 'M33 23H87L83 123H37Z', light: '#c7ee83', dark: '#15ac97' },
  { bowl: 'M12 41H108Q106 75 60 75Q14 75 12 41Z', stem: 75, light: '#ffde6b', dark: '#ff733a' },
  { bowl: 'M22 59H98L92 123H28Z', light: '#ffbb4e', dark: '#e64a31' },
  { bowl: 'M39 17H81L77 61Q74 83 60 83Q46 83 43 61Z', stem: 83, light: '#ffe593', dark: '#ee9055' },
];

const secondPalette = [
  ['#bbdcff', '#8373ed'], ['#ffc6cb', '#f34d86'], ['#b4ffea', '#12b4c9'],
  ['#f8d5fc', '#bb54ce'], ['#ddf899', '#5cc99c'],
];

function Citrus({ lime }: { lime: boolean }) {
  return <g transform="translate(86 30) rotate(18)">
    <circle r="21" fill={lime ? '#8ecc61' : '#ff873e'} />
    <circle r="18" fill={lime ? '#cdef84' : '#ffc354'} stroke="#fff7bf" strokeWidth="2" />
    <path d="M-17 0H17M0 -17V17M-12 -12L12 12M-12 12L12 -12" stroke="#fff7bf" strokeWidth="2" />
  </g>;
}

function Garnish({ kind }: { kind: number }) {
  if (kind === 1) return <>
    <path d="M56 58L41 6" stroke="#fff2cd" strokeWidth="4" />
    <path fill="#2aa98c" d="M70 40Q52 9 75 2Q85 16 70 40M72 40Q77 12 100 15Q99 35 72 40" />
    <Citrus lime />
  </>;
  if (kind === 0) return <>
    <path d="M33 14L83 56" stroke="#ffd67d" strokeWidth="3" />
    <circle cx="31" cy="12" r="4" fill="#ffe3a0" />
    <circle cx="56" cy="33" r="11" fill="#ed3253" /><circle cx="53" cy="29" r="3" fill="#ffc6b4" />
  </>;
  if (kind === 3) return <path d="M39 70Q26 38 58 40T80 18" stroke="#ff9a39" strokeWidth="9" fill="none" />;
  return <Citrus lime={kind === 4} />;
}

function Ice() {
  return <g fill="#fffeee" fillOpacity=".34" stroke="#fffbd3" strokeOpacity=".8" strokeWidth="1.4">
    <rect x="44" y="53" width="25" height="25" rx="5" transform="rotate(-23 56 65)" />
    <rect x="60" y="78" width="26" height="26" rx="5" transform="rotate(16 73 91)" />
    <rect x="34" y="89" width="24" height="24" rx="5" transform="rotate(18 46 101)" />
  </g>;
}

/** Keep a glass with its owner when the live table reorders. */
export function Glass({ index = 0, fill = 1 }: { index?: number; fill?: number }) {
  const id = useId();
  const slot = Math.max(index, 0) % (2 * glasses.length);
  const alternate = slot >= glasses.length;
  const kind = (slot + (alternate ? 2 : 0)) % glasses.length;
  const { bowl, stem, light, dark } = glasses[kind];
  const [top, base] = alternate ? secondPalette[kind] : [light, dark];
  const rim = [34, 23, 41, 59, 17][kind];
  const height = (stem ?? 123) - rim - 7;
  const level = (stem ?? 123) - height * Math.max(0, Math.min(1, fill));
  return (
    <svg className="mix-glass" viewBox="0 0 120 132" aria-hidden="true">
      <defs>
        <clipPath id={id}><path d={bowl} /></clipPath>
        <linearGradient id={id + 'juice'} x2="0" y2="1">
          <stop stopColor={top} /><stop offset="1" stopColor={base} />
        </linearGradient>
      </defs>
      {stem && <path d={`M60 ${stem}V115Q59 121 37 123H83Q61 121 60 115`}
        fill="#fff2d8" stroke="#fff2d8" strokeWidth="3" strokeLinejoin="round" />}
      <Garnish kind={alternate ? [4, 2, 0, 3, 1][kind] : kind} />
      <g clipPath={`url(#${id})`}>
        <path fill="#bfebff" opacity=".2" d={bowl} />
        <g className="mix-liquid" style={{ transform: `translateY(${level}px)` }}>
          <path fill={`url(#${id}juice)`} d={`M0 0Q30 -5 60 0T120 0V${height + 2}H0Z`} />
          <path d="M0 0Q30 -5 60 0T120 0" fill="none" stroke="#fff7c6" strokeWidth="2" />
        </g>
        {!stem && <Ice />}
        <path d={bowl} fill="none" stroke="#fff" strokeWidth="13" opacity=".15" />
        <path d={stem ? `M32 ${rim + 7}L49 ${rim + 25}` : 'M43 36L46 112'} stroke="#fff" strokeWidth="4" opacity=".53" />
        <g className="mix-fizz" fill="#fff9d6">
          <circle cx="56" cy="65" r="2.4" /><circle cx="68" cy="58" r="1.6" /><circle cx="64" cy="74" r="2" />
        </g>
      </g>
      <path d={bowl} fill="none" stroke="#fff2d8" strokeWidth="3.2" strokeLinejoin="round" />
    </svg>
  );
}
