import { useState } from 'react';
import { offset, shortDate } from '../calendar';
import { modes, planAt } from '../plans';
import type { Change, Mode, Plan, Snapshot } from '../types';
import { Fields, values } from './Fields';

export function settingsChange(form: FormData): Change {
  const mode = form.get('mode') as Mode;
  const targets = { cut: Number(form.get('cut')), bulk: Number(form.get('bulk')) };
  const goal = { mode, targets, maintenanceBand: Number(form.get('maintenanceBand')) };
  const from = form.get('from');
  if (from) return { op: 'goal', from: String(from), goal };
  const resting = Number(form.get('resting'));
  return { op: 'settings', settings: {
    ...goal,
    resting, active: Number(form.get('burn')) - resting,
    weeklyGoal: Number(form.get('weeklyGoal')), goals: values(form),
  } };
}

function GoalFields({ plan }: { plan: Plan }) {
  const [mode, setMode] = useState(plan.mode);
  return <>
    <input type="hidden" name="mode" value={mode} />
    <div className="mode-switch" role="group" aria-label="Calorie goal">
      {(Object.keys(modes) as Mode[]).map(key =>
        <button type="button" key={key} aria-pressed={mode === key} onClick={() => setMode(key)}>{modes[key]}</button>)}
    </div>
    <div className="fields">
      {(['cut', 'bulk'] as const).map(key => <label key={key}>{modes[key]} net (kcal)
        <input name={key} type="number" min="1" max="10000000" step="any" required defaultValue={plan.targets[key]} />
      </label>)}
    </div>
    <label>Maintenance range (± kcal)
      <input type="number" name="maintenanceBand" min="0" max="10000" required defaultValue={plan.maintenanceBand} />
    </label>
    <p>{mode === 'maintain' ? 'Aim for full burn. Blue is in range. Small misses are orange and large ones are red.' :
      'Net is food minus workouts and 90% of other Watch activity. Orange means you’re still in a ' +
      (mode === 'cut' ? 'deficit' : 'surplus') + ' but missed your target.'}</p>
  </>;
}

interface Props { data: Snapshot; selected: string; logout: () => void }

export function SettingsForm({ data, selected, logout }: Props) {
  const [from, setFrom] = useState('');
  const plan = planAt(data, from || data.today);
  const next = from && data.plans?.find(p => p.from > from);
  const [resting, setResting] = useState(String(plan.resting));
  return <>
    <h3>Calorie goal</h3>
    {selected !== data.today && <label>Starts on
      <select name="from" value={from} onChange={e => setFrom(e.target.value)}>
        <option value="">Today · {shortDate(data.today, true)}</option>
        <option value={selected}>Selected day · {shortDate(selected, true)}</option>
      </select>
    </label>}
    <GoalFields key={from} plan={plan} />
    {from ? <p>Changes calorie goals from {shortDate(from, true)} {next ?
      'through ' + shortDate(offset(next.from, -1), true) : 'onward'}. Recorded burn and balances stay unchanged.</p> :
      <p>Applies from today, {shortDate(data.today)} ET, until you change it. Earlier days keep their goals.</p>}
    {!from && <>
      <h3>Estimated daily burn</h3>
      <div className="fields">
        <label>Resting / BMR<input name="resting" type="number" min="1" required step="any"
          value={resting} onChange={e => setResting(e.target.value)} /></label>
        <label>Total without readings<input name="burn" type="number" min={Number(resting) || 1} required step="any"
          defaultValue={plan.resting + plan.active} /></label>
      </div>
      <p>Total includes resting and estimated activity. Only logged activity earns net calorie credit.</p>
      <label>Weekly balance goal (kcal)
        <input type="number" name="weeklyGoal" min="0" max="100000" required defaultValue={plan.weeklyGoal} />
      </label>
      <p>Enter a positive amount for Cut or Bulk. Maintain uses zero. This is separate from your daily net goal.</p>
      <h3>Nutrient targets</h3>
      <Fields goals={data.settings.goals} />
      <button className="soft" type="button" onClick={logout}>Sign out</button>
    </>}
  </>;
}
