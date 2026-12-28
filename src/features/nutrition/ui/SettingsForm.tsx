import type { Change, Settings } from '../types';
import { Fields, values } from './Fields';

export function settingsChange(form: FormData): Change {
  return { op: 'settings', settings: {
    resting: Number(form.get('resting')), active: Number(form.get('active')),
    weeklyGoal: Number(form.get('weeklyGoal')), bulk: form.has('bulk'), goals: values(form),
  } };
}

export function SettingsForm({ settings, logout }: { settings: Settings; logout: () => void }) {
  return <>
    <h3>Daily targets</h3>
    <Fields goals={settings.goals} />
    <p>Net calories are food minus workouts and 90% of other Watch activity. The running balance uses full expenditure.</p>
    <h3>Weekly balance</h3>
    <label>Target magnitude (kcal)<input type="number" name="weeklyGoal" min="0" max="100000" required
      defaultValue={settings.weeklyGoal} /></label>
    <label className="check"><input name="bulk" type="checkbox" defaultChecked={settings.bulk} /> Bulk mode</label>
    <p>Zero targets maintenance. Deficits are negative. Bulk switches the weekly target to positive and turns surpluses green.</p>
    <h3>Estimated daily burn</h3>
    <div className="fields">
      <label>Resting / BMR<input name="resting" type="number" min="1" required defaultValue={settings.resting} /></label>
      <label>Active<input name="active" type="number" min="0" required defaultValue={settings.active} /></label>
    </div>
    <p>Fallback kcal for days without readings. Changes apply to today and new dates. Edit past days in History.</p>
    <button className="soft" type="button" onClick={logout}>Sign out</button>
  </>;
}
