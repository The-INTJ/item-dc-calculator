import { useState } from 'react';
import { sources } from '../content';
import type { Change, Meal, Snapshot, Source } from '../types';
import { Fields, values } from './Fields';
import type { Panel } from './panels';

type MealPanel = Extract<Panel, { kind: 'meal' }>;

export function mealChange(form: FormData, panel: MealPanel, id: string): Change {
  const { meal, date: previousDate } = panel;
  const date = String(form.get('date'));
  const source = form.get('source') as Source;
  const amounts = values(form);
  const provenance: Meal['provenance'] = {};
  if (meal) {
    for (const k of Object.keys(amounts) as (keyof typeof amounts)[]) {
      if (meal.values[k] !== amounts[k]) provenance[k] = 'reported';
      else if (meal.provenance?.[k]) provenance[k] = meal.provenance[k];
    }
  }
  const item: Meal = {
    id, name: String(form.get('name')), time: String(form.get('time')),
    values: { ...amounts, calories: amounts.calories! }, source, provenance,
    note: String(form.get('note')).trim(),
  };
  return meal ? { op: 'edit', meal: item, date, previousDate } : { op: 'add', meal: item, date };
}

interface Props {
  panel: MealPanel;
  data: Snapshot;
  remove: (change: Change) => void;
}

export function MealForm({ panel, data, remove }: Props) {
  const [confirm, setConfirm] = useState(false);
  const { meal, date } = panel;
  return <>
    <label>Meal or food
      <input name="name" required maxLength={180} placeholder="Chicken burrito" defaultValue={meal?.name} />
    </label>
    <div className="fields">
      <label>Date<input name="date" type="date" required defaultValue={date} min="1900-01-01" max={data.today} /></label>
      <label>Time (Eastern)<input name="time" type="time" required
        defaultValue={meal?.time ?? (date === data.today ? data.time : '12:00')} /></label>
    </div>
    <Fields meal={meal} />
    <label>Source
      <select name="source" defaultValue={meal?.source ?? 'reported'}>
        {sources.map(s => <option key={s} value={s}>{s[0].toUpperCase() + s.slice(1)}</option>)}
      </select>
    </label>
    <label>Notes<textarea name="note" maxLength={1000} rows={2} defaultValue={meal?.note}
      placeholder="Portions, ingredients or estimate details" /></label>
    {meal && <div className="delete">
      {confirm ? <>
        <p>Delete this entry and update your totals?</p>
        <button type="button" className="danger" onClick={() => remove({ op: 'delete', date, id: meal.id })}>Yes, delete</button>
        <button type="button" className="soft" onClick={() => setConfirm(false)}>Keep meal</button>
      </> : <button className="danger" type="button" onClick={() => setConfirm(true)}>Delete meal</button>}
    </div>}
  </>;
}
