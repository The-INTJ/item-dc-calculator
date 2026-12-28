import { core, groups, keys, nutrients, type Key } from '../content';
import type { Meal, Values } from '../types';

export function numberValue(form: FormData, name: string) {
  const raw = form.get(name);
  return raw === null || raw === '' ? undefined : Number(raw);
}

export function values(form: FormData) {
  const result: Values = {};
  for (const k of keys) {
    const n = numberValue(form, 'value-' + k);
    if (n != null) result[k] = n;
  }
  return result;
}

export function Fields({ meal, goals }: { meal?: Meal; goals?: Values }) {
  function field(k: Key) {
    const [label, unit] = nutrients[k];
    const value = (goals ?? meal?.values)?.[k];
    const source = meal?.provenance?.[k] ?? meal?.source;
    return <label key={k}>
      <span>{goals && k === 'calories' ? 'Net calories' : label} ({unit})</span>
      <input type="number" name={'value-' + k} defaultValue={value}
        required={!goals && k === 'calories'} inputMode="decimal" placeholder="—"
        min={goals ? 0.0001 : 0} max="10000000" step="any" />
      {value != null && source && <small>{source}</small>}
    </label>;
  }
  return <>
    <div className="fields">{core.map(field)}</div>
    <details>
      <summary>{goals ? 'Other daily targets' : 'More nutrients'} · {keys.length - core.length}</summary>
      <p>Leave unknowns blank. A zero means a known zero.</p>
      {groups.slice(1).map(group => <div key={group}>
        <h3>{group}</h3>
        <div className="fields">{keys.filter(k => nutrients[k][2] === group && !core.some(c => c === k)).map(field)}</div>
      </div>)}
    </details>
  </>;
}
