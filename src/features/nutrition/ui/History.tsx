import { useState } from 'react';
import { offset, shortDate } from '../calendar';
import { daily, emptyDay, fmt, signed, tone, totals } from '../energy';
import type { Snapshot } from '../types';
import type { Open } from './panels';
import { Icon } from './icons';
import { Macros } from './Overview';
import { Meals } from './Meals';

interface Props {
  data: Snapshot;
  date: string;
  visit: (date: string) => void;
}

function Calendar({ data, date, visit }: Props) {
  const start = date.slice(0, 7) + '-01';
  const first = offset(start, -((new Date(start).getUTCDay() + 6) % 7));
  const next = offset(start, 32).slice(0, 7) + '-01';
  const days = new Map(data.days.map(d => [d.date, d]));
  return <section className="panel calendar">
    <header className="row">
      <button aria-label="Previous month" disabled={start === '1900-01-01'} onClick={() => visit(offset(start, -1))}>
        <Icon name="left" /></button>
      <h2>{new Date(start).toLocaleDateString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' })}</h2>
      <button aria-label="Next month" disabled={next > data.today} onClick={() => visit(next)}><Icon name="right" /></button>
    </header>
    <div className="month">
      {Array.from('MTWTFSS', (n, i) => <small key={i}>{n}</small>)}
      {Array.from({ length: 42 }, (_, i) => {
        const key = offset(first, i);
        if (key < start) return <span key={key} />;
        if (key >= next) return null;
        const day = days.get(key);
        const value = day && key < data.today ? daily(day) : null;
        const desc = value != null ? signed(value) + ' kcal' : day?.meals.length ? 'Open or partial' : '';
        return <button key={key} aria-label={shortDate(key) + ' ' + desc} aria-pressed={key === date}
          onClick={() => visit(key)} disabled={key > data.today}>
          {+key.slice(-2)}
          {day && <i className={value !== null ? tone(value, data.settings.bulk) : day.meals.length ? 'partial' : ''} />}
        </button>;
      })}
    </div>
    <div className="key">
      <span className={tone(-1, data.settings.bulk)}>● Deficit</span>
      <span className={tone(1, data.settings.bulk)}>● Surplus</span>
      <span className="maintain">● Even</span><span className="partial">● Open</span>
    </div>
    <div className="row">
      <input type="date" aria-label="View date" value={date} min="1900-01-01" max={data.today}
        onChange={e => { if (e.target.value && e.target.validity.valid) visit(e.target.value); }} />
      <button className="soft" onClick={() => visit(data.today)}>Today</button>
    </div>
  </section>;
}

function Lifetime({ data }: { data: Snapshot }) {
  const { calories, meals, protein, days } = data.lifetime;
  return <section className="panel lifetime">
    <div className="eyebrow">Lifetime intake</div>
    <div className="stat"><b>{fmt(calories)}</b> kcal</div>
    <div className="row">{[[fmt(protein / 1000, 3), 'kg protein'], [fmt(meals), 'meals'], [fmt(days), 'days logged']]
      .map(([value, name]) => <div key={name}><b>{value}</b><small>{name}</small></div>)}</div>
  </section>;
}

function Search({ data, visit, date }: Props) {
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
      const net = daily(day);
      return <button key={day.date} className="food" aria-pressed={day.date === date}
        onClick={() => { visit(day.date); document.getElementById('selected-day')?.scrollIntoView({ block: 'start' }); }}>
        <span><b>{shortDate(day.date, true)}</b><small>{day.meals.map(m => m.name).join(' · ')}</small></span>
        <span><b>{fmt(food.calories ?? 0)} kcal</b>
          {net === null || day.date === data.today ? <small>{day.date === data.today ? 'Today' : 'Partial'}</small> :
            <small className={tone(net, data.settings.bulk)}>{signed(net)} kcal</small>}</span>
        <Icon name="right" size={14} />
      </button>;
    })}
    {matching.length > limit && <button className="soft" onClick={() => setLimit(limit + 12)}>Show older days</button>}
  </section>;
}

export function History({ data, date, visit, open }: Props & { open: Open }) {
  const day = data.days.find(d => d.date === date) ?? emptyDay(date, data.settings);
  return <>
    <div className="grid history">
      <div className="stack">
        <Calendar data={data} date={date} visit={visit} />
        <Lifetime data={data} />
      </div>
      <div className="stack" id="selected-day">
        <Meals day={day} open={open} today={data.today} />
        <Macros day={day} open={open} data={data} />
      </div>
    </div>
    <Search data={data} date={date} visit={visit} />
  </>;
}
