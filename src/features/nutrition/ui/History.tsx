import { useState } from 'react';
import { shortDate } from '../calendar';
import { emptyDay, fmt, signed, totals } from '../energy';
import type { Snapshot } from '../types';
import type { Open } from './panels';
import { Icon } from './icons';
import { Macros } from './Overview';
import { Meals } from './Meals';
import { Calendar, type CalendarProps as Props } from './Calendar';
import { planAt } from '../plans';
import { outcomeLabel } from '../progress';

function Lifetime({ data }: { data: Snapshot }) {
  const { calories, meals, protein, days } = data.lifetime;
  return <section className="panel lifetime">
    <div className="eyebrow">Lifetime intake</div>
    <div className="stat"><b>{fmt(calories)}</b> kcal</div>
    <div className="row">{[[fmt(protein / 1000, 3), 'kg protein'], [fmt(meals), 'meals'], [fmt(days), 'days logged']]
      .map(([value, name]) => <div key={name}><b>{value}</b><small>{name}</small></div>)}</div>
  </section>;
}

function Search({ data, visit, date, report }: Props) {
  const [query, setQuery] = useState('');
  const matching = data.days.filter(d => d.meals.some(m => m.name.toLowerCase().includes(query.trim().toLowerCase())));
  const [limit, setLimit] = useState(12);
  return <section className="panel recent">
    <header className="row">
      <h2>Food log</h2>
      <input type="search" placeholder="Find a meal" aria-label="Find a meal" value={query}
        onChange={e => setQuery(e.target.value)} />
    </header>
    {!matching.length && <p>No meals found.</p>}
    {matching.slice(-limit).reverse().map(day => {
      const food = totals(day);
      const result = report.results.get(day.date);
      return <button key={day.date} className="food" aria-pressed={day.date === date}
        onClick={() => { visit(day.date); document.getElementById('selected-day')?.scrollIntoView({ block: 'start' }); }}>
        <span><b>{shortDate(day.date, true)}</b><small>{day.meals.map(m => m.name).join(' · ')}</small></span>
        <span><b>{fmt(food.calories ?? 0)} kcal</b>
          {!result ? <small>{day.cheatDay && '🎉 Cheat day · '}{day.date === data.today ? 'Today' : 'Partial'}</small> :
            <small className={result.outcome}>{outcomeLabel(result)} · {signed(result.balance)}</small>}</span>
        <Icon name="right" size={14} />
      </button>;
    })}
    {matching.length > limit && <button className="soft" onClick={() => setLimit(limit + 12)}>Show older days</button>}
  </section>;
}

export function History({ data, date, visit, open, report }: Props & { open: Open }) {
  const day = data.days.find(d => d.date === date) ?? emptyDay(date, planAt(data, date));
  return <>
    <div className="grid history">
      <div className="stack">
        <Calendar report={report} data={data} date={date} visit={visit} editDay={() => open({ kind: 'day', day })} />
        <Lifetime data={data} />
      </div>
      <div className="stack" id="selected-day">
        <Meals day={day} open={open} today={data.today} />
        <Macros report={report} day={day} data={data} />
      </div>
    </div>
    <Search report={report} data={data} date={date} visit={visit} />
  </>;
}
