import { useState } from 'react';
import { groups, keys, nutrients, references, referenceUrl, type Key } from '../content';
import { fmt, totals } from '../energy';
import { mean, type Point } from '../series';
import type { Day, Snapshot } from '../types';
import { Chart } from './Chart';
import { Icon } from './icons';
import { Range } from './Range';

function Detail({ k, days, points, target }: { k: Key; days: Day[]; points: Point[]; target?: number }) {
  const [title, unit] = nutrients[k];
  const meals = days.flatMap(d => d.meals);
  const known = meals.filter(m => m.values[k] != null);
  const estimated = known.filter(m => (m.provenance?.[k] ?? m.source) === 'estimated').length;
  const sources = new Map<string, number>();
  for (const m of known) sources.set(m.name, (sources.get(m.name) ?? 0) + m.values[k]!);
  const top = [...sources].sort((a, b) => b[1] - a[1]).slice(0, 4);
  return <div className="detail">
    <Chart title={title} unit={unit} points={points} target={target} color="#11695a" />
    <p>Recorded for {known.length} of {meals.length} meals · {estimated} estimated</p>
    {top.length > 0 && <><h3>Top sources</h3>
      {top.map(([name, v]) => <div className="row" key={name}><span>{name}</span><b>{fmt(v, 2)} {unit}</b></div>)}
    </>}
  </div>;
}

function Breakdown({ days, data }: { days: Day[]; data: Snapshot }) {
  const [expanded, setExpanded] = useState<Key | null>(null);
  const [onlyLogged, setOnlyLogged] = useState(false);
  const [filter, setFilter] = useState('');
  const sums = days.map(day => ({ date: day.date, values: totals(day) }));
  const matches = keys.filter(k => nutrients[k][0].toLowerCase().includes(filter.trim().toLowerCase()) &&
    (!onlyLogged || sums.some(d => d.values[k] != null)));
  const logged = days.filter(d => d.meals.length).length;
  function item(k: Key) {
    const [name, unit] = nutrients[k];
    const points = sums.flatMap(d => d.values[k] == null ? [] : [{ date: d.date, value: d.values[k]! }]);
    const value = mean(points);
    const goal = k === 'calories' ? undefined : data.settings.goals[k];
    const target = goal ?? references[k];
    const pct = target && value != null ? value / target * 100 : undefined;
    const open = expanded === k;
    return <div className="nutrient" key={k}>
      <button aria-expanded={open} onClick={() => setExpanded(open ? null : k)}>
        <span><b>{name}</b><small>{points.length} / {logged} days</small></span>
        <span className="n-value">{value == null ? '—' : fmt(value, 2) + ' ' + unit}
          {target && <small>{goal ? 'Goal ' : 'DV '}{fmt(target, 2)} {unit}</small>}</span>
        <span>{pct != null ? fmt(pct) + '%' : '—'}
          {pct != null && <span className="track"><i style={{ width: Math.min(100, pct) + '%' }} /></span>}</span>
        <Icon name={open ? 'down' : 'right'} size={14} />
      </button>
      {open && <Detail k={k} days={days} points={points} target={target} />}
    </div>;
  }
  return <>
    <section className="panel explorer">
      <header className="row"><h2>Daily averages</h2>
        <input type="search" placeholder="Find a nutrient" aria-label="Find a nutrient" value={filter}
          onChange={e => setFilter(e.target.value)} />
      </header>
      <p>Each average uses days with a recorded value. A dash means unknown. Partial meal data can understate totals.
        {' '}<a href={referenceUrl} target="_blank" rel="noreferrer">FDA Daily Values</a> are label references,
        not personal targets. Calories show food intake before activity credit.</p>
    </section>
    <label className="closed-filter"><input type="checkbox" checked={onlyLogged}
      onChange={e => setOnlyLogged(e.target.checked)} />Only nutrients with data</label>
    <div className="columns">
      {groups.map(group => {
        const entries = matches.filter(k => nutrients[k][2] === group);
        return entries.length > 0 && <section className="panel" key={group}>
          <h2>{group}</h2>{entries.map(item)}
        </section>;
      })}
    </div>
    {!matches.length && <p>No nutrients match that search.</p>}
  </>;
}

export function Nutrients({ data }: { data: Snapshot }) {
  return <Range data={data} initial="7D">{days => <Breakdown data={data} days={days} />}</Range>;
}
