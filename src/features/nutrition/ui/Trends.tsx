import { useState } from 'react';
import { daily, fmt, signed } from '../energy';
import { mean, series } from '../series';
import type { Day, Snapshot } from '../types';
import { Chart } from './Chart';
import { netTarget, planAt } from '../plans';
import type { Progress } from '../progress';
import { OutcomeKey } from './Calendar';
import { Range } from './Range';

const metrics = {
  calories: ['Calories eaten', 'kcal', '#af531c'],
  protein: ['Protein', 'g', '#11695a'],
  net: ['Net calories', 'kcal', '#a64c26'],
  burn: ['Expenditure', 'kcal', '#3767bc'],
  balance: ['Daily balance', 'kcal', '#516262'],
  cumulative: ['Cumulative change', 'kcal', '#11695a'],
  weight: ['Weight', 'lb', '#6851af'],
} as const;
type Metric = keyof typeof metrics;
interface Props { data: Snapshot; days: Day[]; report: Progress }

function Trend({ data, days, metric, report }: Props & { metric: Metric }) {
  const [title, unit, color] = metrics[metric];
  const points = series(days, metric, data);
  const compare = metric === 'calories' ? series(days.filter(d => d.meals.length), 'burn', data) : undefined;
  const balance = metric === 'balance' || metric === 'cumulative';
  const average = mean(points);
  const total = metric === 'cumulative' ? points.at(-1)?.value : points.reduce((n, p) => n + p.value, 0);
  const value = balance ? total : average;
  const goals = metric === 'net' ? days.filter(d => d.meals.length).map(day =>
    ({ date: day.date, value: netTarget(planAt(data, day.date), day) })) : undefined;
  const target = metric === 'protein' ? data.settings.goals.protein : undefined;
  return <section className="panel trend">
    <div className="row"><h2>{title}</h2><small>{points.length} {points.length === 1 ? 'day' : 'days'}</small></div>
    <div className="stat">
      <b>
        {value == null || !points.length ? '—' : balance ? signed(value) : fmt(value, metric === 'weight' ? 1 : 0)}
      </b> {unit} {balance ? 'total' : 'avg'}
    </div>
    <Chart key={metric} title={title} points={points} unit={unit} average={!balance} target={target} compare={compare}
      bars={metric === 'balance' ? report.results : undefined} signedAxis={balance} goals={goals} color={color} />
    {metric === 'balance' && points.length > 0 && <OutcomeKey />}
    {points.length > 0 && <div className="legend">
      {balance ? 'Closed days only · excludes manual balance changes' :
        <><span style={{ color }}>Daily</span> <span>7-day average</span>
          {compare && <span className="burn-label">Burned</span>}
          {goals && <span className="goal-label">Daily goal</span>}
          {target && <span className="goal-label">Goal {fmt(target)} {unit}</span>}</>}
    </div>}
    {metric === 'weight' && !points.length && <small>Use Edit day in History to record a weight.</small>}
  </section>;
}

function Patterns({ days, data }: Omit<Props, 'report'>) {
  const protein = series(days, 'protein', data);
  const goal = data.settings.goals.protein;
  const meals = days.flatMap(d => d.meals);
  const calories = meals.reduce((sum, m) => sum + m.values.calories, 0);
  const buckets = ['Before 11 am', '11 am – 3 pm', '3 – 8 pm', 'After 8 pm'].map((name, i) => {
    const bounds = [0, 11, 15, 20, 24];
    const amount = meals.filter(m => {
      const h = +m.time.slice(0, 2);
      return h >= bounds[i] && h < bounds[i + 1];
    }).reduce((sum, m) => sum + m.values.calories, 0);
    return { name, pct: calories ? amount / calories * 100 : 0 };
  });
  return <section className="panel patterns">
    <h2>Meal patterns</h2>
    <div className="stat"><b>{fmt(calories)}</b> kcal · {meals.length} meals</div>
    {buckets.map(b => <div className="pattern" key={b.name}>
      <span>{b.name}</span><div className="track"><i style={{ width: b.pct + '%' }} /></div><b>{fmt(b.pct)}%</b>
    </div>)}
    {goal && <p>Protein goal reached on {protein.filter(p => p.value >= goal).length} of {protein.length} days with protein data.</p>}
    <small>Meal timing uses the recorded Eastern time, including approximate times.</small>
  </section>;
}

export function Trends({ data, report }: Omit<Props, 'days'>) {
  const [closed, setClosed] = useState(false);
  return <Range data={data}>{days =>
    <Reports report={report} data={data} days={closed ? days.filter(d => d.date < data.today && daily(d) != null) : days}
      closed={closed} setClosed={setClosed} />}
  </Range>;
}

function Reports({ days, data, closed, setClosed, report }: Props & { closed: boolean; setClosed: (value: boolean) => void }) {
  return <>
    <label className="closed-filter"><input type="checkbox" checked={closed}
      onChange={e => setClosed(e.target.checked)} />Compare closed food logs only</label>
    <div className="grid">
      {(['calories', 'protein', 'balance', 'cumulative', 'net', 'burn'] as const).map(metric =>
        <Trend report={report} key={metric} data={data} days={days} metric={metric} />)}
      <Patterns days={days} data={data} />
      <Trend report={report} data={data} days={days} metric="weight" />
    </div>
    <p className="explain">{!closed && 'Intake averages include partial logs. '}Missing values are skipped. Expenditure includes
      estimated baselines on recorded days. Net calories subtract activity credit, not resting energy.</p>
  </>;
}
