import { useState } from 'react';
import type { Change, Day, Energy } from '../types';
import { shortDate } from '../calendar';
import { numberValue } from './Fields';

export function dayChange(form: FormData, day: Day): Change {
  const total = numberValue(form, 'total');
  const resting = numberValue(form, 'resting');
  const active = numberValue(form, 'active');
  const workout = numberValue(form, 'workout');
  const energy: Energy = { source: form.get('source') as Energy['source'] };
  if (total != null) energy.total = total;
  if (resting != null) energy.resting = resting;
  if (active != null) energy.active = active;
  if (workout != null) energy.workout = workout;
  if (form.get('note')) energy.note = String(form.get('note'));
  return {
    op: 'day', date: day.date, energy: [total, resting, active, workout].some(v => v != null) ? energy : null,
    cheatDay: form.has('cheatDay'),
    status: form.get('status') as Day['status'], weightLb: numberValue(form, 'weightLb') ?? null,
  };
}

export function DayForm({ day }: { day: Day }) {
  const { energy, baseline } = day;
  const [override, setOverride] = useState(energy?.total != null);
  return <>
    <label>{shortDate(day.date, true)} · Food log
      <select name="status" defaultValue={day.status}>
        <option value="auto">Count if meals are logged</option>
        <option value="partial">Partial · exclude from balance</option>
        <option value="complete">Complete · count even if empty</option>
      </select>
    </label>
    <p>Partial days still count toward lifetime intake. Days close at midnight Eastern.</p>
    <label className="check cheat-option">
      <input type="checkbox" name="cheatDay" defaultChecked={day.cheatDay} aria-describedby="cheat-description" />
      <span><span aria-hidden="true">🎉</span> Cheat day
        <small id="cheat-description">Any surplus still carries forward.</small>
      </span>
    </label>
    <h3>Expenditure</h3>
    <label className="check">
      <input type="checkbox" checked={override} onChange={e => setOverride(e.target.checked)} />
      Use a single total instead
    </label>
    {override ? <label>Total burn (kcal)<input name="total" type="number" min="0" step="any" required
      defaultValue={energy?.total} /></label> :
      <div className="fields">
        <label>Resting (kcal)<input name="resting" type="number" min="0" step="any" placeholder={String(baseline.resting)}
          defaultValue={energy?.resting} /></label>
        <label>Active incl. workouts<input name="active" type="number" min="0" step="any" placeholder={String(baseline.active)}
          defaultValue={energy?.active} /></label>
      </div>}
    <div className="fields">
      <label>Workouts (kcal)<input name="workout" type="number" min="0" step="any" defaultValue={energy?.workout} /></label>
      <label>Source<select name="source" defaultValue={energy?.source ?? 'health'}>
        <option value="health">Apple Health</option>
        <option value="manual">Manual</option>
        <option value="estimate">Estimate</option>
      </select></label>
    </div>
    <p>Workouts earn full credit. Remaining Apple Watch active calories earn 90%. Leave burn fields blank to use your baseline.</p>
    <label>Energy notes<input name="note" maxLength={1000} defaultValue={energy?.note} /></label>
    <label>Weight (lb)<input name="weightLb" type="number" min="0.1" step="any" defaultValue={day.weightLb ?? ''} /></label>
  </>;
}
