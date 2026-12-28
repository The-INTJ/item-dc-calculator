import { useState, type ReactNode } from 'react';
import { offset, shortDate } from '../calendar';
import type { Day, Snapshot } from '../types';

const periods = { Today: 1, '7D': 7, '30D': 30, '90D': 90, '1Y': 365, All: 0, Custom: -1 };
type Period = keyof typeof periods;

interface Props {
  data: Snapshot;
  children: (days: Day[]) => ReactNode;
  initial?: Period;
}

export function Range({ data, children, initial = '30D' }: Props) {
  const [range, setRange] = useState<Period>(initial);
  const [start, setStart] = useState(offset(data.today, -29));
  const [end, setEnd] = useState(data.today);
  const span = periods[range];
  const from = span === -1 ? start : span ? offset(data.today, 1 - span) : data.days[0]?.date ?? data.today;
  const to = span === -1 ? end : data.today;
  const days = data.days.filter(day => day.date >= from && day.date <= to);
  return <>
    <div className="range">
      <div className="pills" aria-label="Reporting period">
        {(Object.keys(periods) as Period[]).map(key =>
          <button key={key} aria-pressed={range === key} onClick={() => setRange(key)}>{key}</button>)}
      </div>
      {range === 'Custom' ? <div className="date-pair">
        <input aria-label="From" type="date" value={start} max={end} min="1900-01-01" onChange={e => setStart(e.target.value)} />
        <input aria-label="Through" type="date" value={end} max={data.today} min={start} onChange={e => setEnd(e.target.value)} />
      </div> : <small>{shortDate(from, from.slice(0, 4) !== to.slice(0, 4))} – {shortDate(to, true)}</small>}
    </div>
    {!from || !to || from > to ? <p>Choose a valid date range.</p> : children(days)}
  </>;
}
