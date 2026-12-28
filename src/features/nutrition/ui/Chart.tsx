import { useId, useState } from 'react';
import { fmt, signed, tone } from '../energy';
import { shortDate } from '../calendar';
import { movingAverage, type Point } from '../series';

interface Props {
  points: Point[];
  unit: string;
  title: string;
  target?: number;
  compact?: boolean;
  bars?: boolean;
  bulk?: boolean;
  average?: boolean;
  color?: string;
  compare?: Point[];
}

function geometry(points: Point[], signedAxis: boolean, target?: number, compare: Point[] = []) {
  const values = [...points, ...compare].map(p => p.value);
  if (target != null) values.push(target);
  const high = Math.max(0, ...values);
  const minimum = Math.min(...values);
  const low = signedAxis || minimum <= high / 2 || points.length < 2
    ? Math.min(0, minimum) : Math.floor(minimum - Math.max(1, (high - minimum) * .12));
  const span = high - low || 1;
  const y = (v: number) => high === low ? 75 : 12 + (high - v) / span * 126;
  const start = Date.parse(points[0].date);
  const end = Date.parse(points[points.length - 1].date);
  const x = (p: Point) => start === end ? 260 : 12 + 496 * (Date.parse(p.date) - start) / (end - start);
  const line = (data: Point[]) => data.map(p => x(p) + ',' + y(p.value)).join(' ');
  return { x, y, high, low, line, width: Math.max(1, Math.min(20, 335 / (1 + (end - start) / 86400000))) };
}

export function Chart({ points, unit, title, target, compact, bars, bulk, average, color, compare }: Props) {
  const id = useId().replace(/:/g, '');
  const [index, setIndex] = useState<number | null>(null);
  if (!points.length) return <div className="empty-chart">No {title.toLowerCase()} recorded in this period.</div>;
  const { x, y, high, low, line, width } = geometry(points, bulk !== undefined, target, compare);
  const start = points[0];
  const end = points[points.length - 1];
  const selected = index == null ? end : points[index] ?? end;
  const label = (v: number) => bulk === undefined ? fmt(v, 2) : signed(v);
  const other = compare?.find(p => p.date === selected.date);
  const dated = start.date.slice(0, 4) !== end.date.slice(0, 4);
  const info = shortDate(selected.date, dated) + ' · ' + label(selected.value) + ' ' + unit +
    (other ? ' · ' + fmt(other.value) + ' burned' : '');
  const zero = y(Math.max(0, low));
  const axis = [high, low].filter((v, i, a) => i === a.indexOf(v));
  const focusX = x(selected) / 5.2;
  return <div className={'plot' + (compact ? ' compact' : '')} style={{ color }}>
    {!compact && <div className="plot-readout" aria-live="polite">{info}</div>}
    <div className="canvas">
      {!compact && axis.map(v => <small key={v} style={{ top: y(v) / 1.5 + '%' }}>{label(v)}</small>)}
      <svg viewBox="0 0 520 150" preserveAspectRatio="none" role="img" aria-label={title + ', ' + info}>
        <defs><linearGradient id={id} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="currentColor" stopOpacity=".26" />
          <stop offset="1" stopColor="currentColor" stopOpacity=".015" />
        </linearGradient></defs>
        {[12, 75, 138].map(v => <path key={v} d={'M0 ' + v + 'h520'} className="guide" />)}
        <path d={'M0 ' + zero + 'h520'} className="zero" />
        {bars ? points.map(p => <rect key={p.date} x={x(p) - width / 2} y={Math.min(zero, y(p.value))}
          rx="2" width={width} height={Math.max(2, Math.abs(zero - y(p.value)))}
          className={tone(p.value, !!bulk)} fill="currentColor" />)
          : <>
            <polygon points={x(start) + ',' + zero + ' ' + line(points) + ' ' + x(end) + ',' + zero} fill={'url(#' + id + ')'} />
            <polyline points={line(points)} className="curve" />

          </>}
        {average && points.length > 1 && <polyline points={line(movingAverage(points))} className="curve avg" />}
        {compare && <polyline points={line(compare)} className="curve burn-line" />}
        {target != null && <path className="target-line" d={'M0 ' + y(target) + 'h520'} />}
      </svg>
      {points.length < 50 && !compact && !bars && points.map(p =>
        <span key={p.date} className="mark" style={{ left: x(p) / 5.2 + '%', top: y(p.value) / 1.5 + '%' }} />)}
      <span className="dot" style={{ left: focusX + '%', top: y(selected.value) / 1.5 + '%' }} />
      {compact && index !== null && <span className="bubble">{info}</span>}
      <input aria-label={'Inspect ' + title} type="range" min={0} max={points.length - 1}
        value={index ?? points.length - 1} aria-valuetext={info}
        onChange={e => setIndex(+e.target.value)} onBlur={() => setIndex(null)}
        onPointerMove={e => {
          const box = e.currentTarget.getBoundingClientRect();
          const pos = 520 * (e.clientX - box.left) / box.width;
          setIndex(points.reduce((best, p, i) => Math.abs(x(p) - pos) < Math.abs(x(points[best]) - pos) ? i : best, 0));
        }} onPointerLeave={() => setIndex(null)} />
    </div>
    <div className="axis"><span>{shortDate(start.date, dated)}</span>{points.length > 1 && <span>{shortDate(end.date, dated)}</span>}</div>
  </div>;
}
