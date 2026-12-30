import { useState } from 'react';
import { monday, offset, shortDate } from '../calendar';
import { core, nutrients } from '../content';
import { credit, daily, emptyDay, expenditure, fmt, label, signed, totals } from '../energy';
import { netTarget, planAt, weekTarget } from '../plans';
import type { Progress } from '../progress';
import { DayResult, RecoveryNote, resultClass, resultDescription } from './DayResult';
import { runningPoints } from '../series';
import type { Day, Snapshot } from '../types';
import { Chart } from './Chart';
import { Icon } from './icons';
import { Meals } from './Meals';
import type { Open } from './panels';

interface Props { data: Snapshot; report: Progress; open: Open; visit: (date: string) => void }

function Balance({ data, open }: Pick<Props, 'data' | 'open'>) {
  const { running, balance } = data;
  const points = runningPoints(data);
  const current = data.days.find(day => day.date === data.today);
  const live = current && daily(current, data.time);
  return <section className="hero panel">
    <header className="row">
      <span className="eyebrow">Running balance</span>
      <button className="hero-edit" onClick={() => open({ kind: 'balance' })}>
        <Icon name="edit" size={14} /> Adjust
      </button>
    </header>
    <div className="hero-value">
      <strong>{signed(running)}</strong> kcal
    </div>
    <div className="summary-line">
      <b>{label(running)}</b> · {balance.since ? 'Since ' + shortDate(balance.since) : 'All logged days'} · Through yesterday
    </div>
    {live != null && <div className="summary-line today-estimate">
      With today so far <b>{signed(running + live)} kcal</b>
    </div>}
    {points.length ? <Chart compact points={points.slice(-30)} unit="kcal" title="Running balance" signedAxis />
      : <div className="empty-chart">Your trend starts with the first closed day.</div>}
  </section>;
}

function Week({ data, visit, report }: Omit<Props, 'open'>) {
  const { today } = data;
  const [weeksAgo, setWeeksAgo] = useState(0);
  const start = offset(monday(today), -7 * weeksAgo);
  const week = Array.from('MTWTFSS', (name, i) => {
    const date = offset(start, i);
    const result = report.results.get(date);
    return { date, name, result, value: result?.balance, target: weekTarget(planAt(data, date)) };
  });
  const recorded = week.filter(d => d.value != null);
  const sum = recorded.reduce((n, d) => n + (d.value ?? 0), 0);
  const missed = week.filter(d => d.date < today && d.value == null).length;
  const max = Math.max(...week.map(d => Math.abs(d.value ?? 0)), 1);
  const goal = Math.round(week.reduce((n, d) => n + d.target, 0) / 7);
  return <section className="panel week">
    <header className="row">
      <span className="eyebrow">{weeksAgo === 0 ? 'This week' : weeksAgo === 1 ? 'Last week' : 'Weekly'}</span>
      <div className="week-nav">
        <button disabled={weeksAgo >= 3} onClick={() => setWeeksAgo(weeksAgo + 1)} aria-label="Previous week">
          <Icon name="left" size={15} /></button>
        <small>{shortDate(start)} – {shortDate(offset(start, 6))}</small>
        <button disabled={!weeksAgo} onClick={() => setWeeksAgo(weeksAgo - 1)} aria-label="Next week">
          <Icon name="right" size={15} /></button>
      </div>
    </header>
    <div className="week-total">{signed(sum)} <span>kcal</span></div>
    <div className="muted">{recorded.length} closed {recorded.length === 1 ? 'day' : 'days'}
      {missed > 0 && ' · ' + missed + ' incomplete'}
      {goal !== 0 && ' · Target ' + signed(goal) + ' kcal'}</div>
    <div className="week-bars">
      {week.map(({ date, name, value, result }) => <button key={date} disabled={date > today}
        aria-label={shortDate(date) + (result ? ' · ' + resultDescription(result) : '')}
        onClick={() => visit(date)} className={date === today ? 'current' : ''}>
        <span className="bar-slot">{result && value != null && <i className={resultClass(result)}
          style={{ height: Math.max(3, Math.abs(value) / max * 47) + '%', [value > 0 ? 'bottom' : 'top']: '50%' }} />}</span>
        <span>{name}</span>
      </button>)}
    </div>
  </section>;
}

export function Macros({ day, data, open, report }: Pick<Props, 'data' | 'report'> & { day: Day; open?: Open }) {
  const { settings, today, time } = data;
  const food = totals(day);
  const live = today === day.date;
  const burn = expenditure(day, live ? time : undefined);
  const exercise = credit(day);
  const balance = daily(day, live ? time : undefined);
  const plan = planAt(data, day.date);
  const result = live ? report.preview : report.results.get(day.date);
  return <section className="panel macros">
    <header className="row"><h2>{live ? 'Today' : 'Daily totals'}</h2>
      {open && <button className="soft" onClick={() => open({ kind: 'day', day })}>
        <Icon name="edit" size={14} /> Edit day
      </button>}</header>
    {day.cheatDay && !result && <div className="day-result cheat">🎉 Cheat day</div>}
    {core.map(k => {
      const target = k === 'calories' ? netTarget(plan, day) : settings.goals[k];
      const goal = k === 'calories' && target != null ? target + exercise : target;
      const [name, unit] = nutrients[k];
      const amount = food[k];
      return <div className={'macro ' + k + ' ' + (k === 'calories' && result ? resultClass(result) : '')} key={k}>
        <div className="row"><b>{name}</b>
          <span><b>{amount == null ? k === 'calories' ? '0' : '—' : fmt(amount, 1)}</b>
            {goal ? ' / ' + fmt(goal, 1) : ''} {unit}</span></div>
        {goal != null && goal > 0 && <div className="track"><i style={{ width: Math.min(100, (amount ?? 0) / goal * 100) + '%' }} /></div>}
        {k === 'calories' && <small className="net-note">
          {amount == null ? '—' : fmt(amount - exercise)} net{target ? ' / ' + fmt(target) : ''} · {fmt(exercise)} activity credit
        </small>}
        {k === 'calories' && live && result && <DayResult result={result} live />}
      </div>;
    })}
    <div className="burn row">
      <span><small>{live ? 'Burn so far' : 'Expenditure'}</small><b>≈ {fmt(burn)} kcal</b></span>
      <span><small>{day.status === 'partial' ? 'Partial day' : live ? 'Balance so far' : 'Energy balance'}</small>
        {balance == null ? <b>{day.status === 'partial' ? 'Excluded' : 'No log yet'}</b> : <b>{signed(balance)} kcal</b>}</span>
    </div>
    {day.energy && <details className="calculation">
      <summary>Activity credit breakdown</summary>
      <small>Logged workouts · {fmt(day.energy.workout ?? 0)} kcal at 100%</small>
      <small>Other activity · {fmt(Math.max(0, (day.energy.active ?? 0) - (day.energy.workout ?? 0)))} kcal
        {' '}at {day.energy.source === 'health' ? '90%' : '100%'}</small>
      <small>Credit affects your net target only. The balance uses full burn.</small>
    </details>}
    <small className="footnote">{day.energy?.note || (day.energy?.source === 'health' ? 'Apple Health' :
      day.energy ? 'Custom burn' : fmt(expenditure(day)) + ' kcal estimated daily burn.')}
      {day.weightLb ? ' · ' + fmt(day.weightLb, 1) + ' lb' : ''}</small>
  </section>;
}

export function Overview({ data, open, visit, report }: Props) {
  const day = data.days.find(d => d.date === data.today) ?? emptyDay(data.today, data.settings);
  return <div className="overview">
    <div className="grid intro">
      <Balance data={data} open={open} />
      <Week report={report} data={data} visit={visit} />
    </div>
    <div className="grid">
      <div className="stack">
        <Macros report={report} data={data} day={day} open={open} />
        {report.active && <RecoveryNote recovery={report.active} />}
      </div>
      <Meals day={day} open={open} today={data.today} />
    </div>
  </div>;
}
