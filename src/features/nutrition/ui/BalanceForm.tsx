import { useState } from 'react';
import { signed } from '../energy';
import type { Change, Event, Snapshot } from '../types';

export function balanceChange(form: FormData): Change {
  const action = form.get('action') as Event['action'];
  return form.has('amount') ? { op: 'balance', action, amount: Number(form.get('amount')) } : { op: 'balance', action };
}

export function BalanceForm({ data }: { data: Snapshot }) {
  const [action, setAction] = useState('adjust');
  return <>
    <div className="stat"><b>{signed(data.running)}</b> kcal</div>
    <label>Change running balance
      <select name="action" value={action} onChange={e => setAction(e.target.value)}>
        <option value="adjust">Add or subtract</option>
        <option value="set">Set starting balance</option>
        <option value="reset">Reset to zero</option>
        {data.undo && <option value="undo">Undo last change</option>}
      </select>
    </label>
    {['adjust', 'set'].includes(action) && <label>Signed calories (negative for a deficit)
      <input name="amount" type="number" step="1" min="-10000000" max="10000000" required placeholder="−400" />
    </label>}
    <p>{action === 'adjust' ? 'Adds a signed amount to your existing balance.' :
      action === 'undo' ? 'Restore the previous tracking period, including any meal corrections.' :
        'Start a new period today. Earlier edits will only affect historical reports. Today’s intake counts at midnight.'}
      {' '}Meals and lifetime totals stay intact.</p>
    {data.events.length > 0 && <h3>Recent changes</h3>}
    {data.events.map((e, i) => <div className="row event" key={i}>
      <span>{e.action} · {new Date(e.at).toLocaleDateString('en-US', { timeZone: 'America/New_York' })}</span>
      <b>{signed(e.before.value)} → {signed(e.after.value)}</b>
    </div>)}
  </>;
}
