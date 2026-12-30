import { useState } from 'react';
import { offset, shortDate } from '../calendar';
import { outcomes, type Progress } from '../progress';
import type { Snapshot } from '../types';
import { Icon } from './icons';
import { DayResult, RecoveryNote, resultClass, resultDescription } from './DayResult';

export interface CalendarProps {
  data: Snapshot;
  date: string;
  visit: (date: string) => void;
  report: Progress;
}

export function OutcomeKey() {
  return <div className="key">
    {(['good', 'close', 'maintain', 'miss'] as const).map(name =>
      <span key={name}><i className={name} />{outcomes[name]}</span>)}
    <span className="special">
      <span><i className="good split after-miss" />Day / after carryover</span>
      <span><span aria-hidden="true">🎉</span>{outcomes.cheat}</span>
    </span>
  </div>;
}

function Month({ data, report, date, visit, start }: CalendarProps & { start: string }) {
  const first = offset(start, -((new Date(start).getUTCDay() + 6) % 7));
  const days = new Map(data.days.map(d => [d.date, d]));
  return <div className="month">
    {Array.from('MTWTFSS', (n, i) => <small key={i}>{n}</small>)}
    {Array.from({ length: 42 }, (_, i) => {
      const key = offset(first, i);
      if (key < start) return <span key={key} />;
      if (key.slice(0, 7) !== start.slice(0, 7)) return null;
      const day = days.get(key);
      const result = report.results.get(key);
      const recovery = report.recoveries.get(key);
      const back = recovery?.returned === key;
      const forecast = report.active?.estimate === key;
      const open = day?.status === 'partial' || day?.meals.length;
      const style = result ? resultClass(result) : day?.cheatDay ? 'cheat' : open ? 'partial' : '';
      const description = result ? resultDescription(result)
        : [day?.cheatDay && 'Cheat day', open && 'Open or partial'].filter(Boolean).join(' · ');
      const text = [shortDate(key), description, back ? 'Back on track' : forecast ? 'Estimated return' : '']
        .filter(Boolean).join(' · ');
      return <button key={key} aria-label={text} title={text} aria-pressed={key === date}
        aria-current={key === data.today ? 'date' : undefined}
        className={[style, forecast ? 'forecast' : '', back ? 'returned' : ''].join(' ')}
        onClick={() => visit(key)} disabled={key > data.today}>
        <span className="date-number">{+key.slice(-2)}</span>
        {day?.cheatDay ? <span className="celebration" aria-hidden="true">🎉</span> : (result || open) ? <i /> : null}
        {(back || forecast) && <span className="return-marker"><Icon name="trends" size={13} /></span>}
      </button>;
    })}
  </div>;
}

export function Calendar(props: CalendarProps & { editDay?: () => void }) {
  const { data, date, visit, report } = props;
  const [showEstimate, setShowEstimate] = useState(false);
  const estimate = report.active?.estimate;
  const forecasting = showEstimate && estimate && estimate.slice(0, 7) > data.today.slice(0, 7);
  const start = (forecasting ? estimate : date).slice(0, 7) + '-01';
  const next = offset(start, 32).slice(0, 7) + '-01';
  const selected = forecasting ? undefined : report.results.get(date);
  const recovery = forecasting || date === data.today ? report.active : report.recoveries.get(date);
  function select(key: string) {
    setShowEstimate(false);
    visit(key);
  }
  return <section className="panel calendar">
    <header className="row">
      <button aria-label="Previous month" disabled={start === '1900-01-01'}
        onClick={() => select(forecasting ? data.today : offset(start, -1))}><Icon name="left" /></button>
      <h2>{new Date(start).toLocaleDateString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' })}</h2>
      <button aria-label="Next month" disabled={next > (estimate ?? data.today)}
        onClick={() => next > data.today ? setShowEstimate(true) : select(next)}><Icon name="right" /></button>
    </header>
    <Month {...props} start={start} visit={select} />
    <OutcomeKey />
    <div className="marker-key">
      <span><i className="partial" /> Open / partial</span>
      <span><Icon name="trends" size={15} /> Back on track</span>
      {estimate && <span><i className="projected" /> Estimate</span>}
    </div>
    <div className="calendar-detail" aria-live="polite">
      {selected && <DayResult result={selected} live={false} date={date} />}
      {recovery && <RecoveryNote recovery={recovery} />}
    </div>
    <div className="row date-actions">
      <input type="date" aria-label="View date" value={date} min="1900-01-01" max={data.today}
        onChange={e => { if (e.target.value && e.target.validity.valid) select(e.target.value); }} />
      <button className="soft" onClick={() => select(data.today)}>Today</button>
      {props.editDay && !forecasting && <button className="soft" onClick={props.editDay}>
        <Icon name="edit" size={14} /> Edit day
      </button>}
    </div>
  </section>;
}
