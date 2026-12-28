import { clock, shortDate } from '../calendar';
import { fmt, totals } from '../energy';
import type { Day } from '../types';
import type { Open } from './panels';
import { Icon } from './icons';

export function Meals({ day, open, today }: { day: Day; open: Open; today: string }) {
  const { date, meals } = day;
  const values = totals(day);
  const proteinKnown = meals.filter(m => m.values.protein != null).length;
  return <section className="panel meals">
    <header className="row">
      <h2>{date === today ? 'Today’s meals' : shortDate(date, true)}</h2>
      <button className="soft" onClick={() => open({ kind: 'meal', date })}><Icon name="plus" size={15} /> Add</button>
    </header>
    {day.status === 'partial' && <p>Partial day · excluded from the running balance.</p>}
    {meals.length === 0 && <div className="empty">
      <Icon name="diary" size={28} /><b>No meals logged</b>
      <span>Tell your agent what you ate or add a meal here.</span>
    </div>}
    {meals.map(meal => <button className="food" key={meal.id} onClick={() => open({ kind: 'meal', date, meal })}>
      <span><b>{meal.name}</b><small>{clock(meal.time)} · {meal.source}</small></span>
      <span><b>{fmt(meal.values.calories)} kcal</b>
        <small>{meal.values.protein == null ? '—' : fmt(meal.values.protein, 1)} g protein</small></span>
      <Icon name="right" size={14} />
    </button>)}
    {meals.length > 0 && <div className="row subtotal">
      <b>{meals.length} {meals.length === 1 ? 'entry' : 'entries'}</b>
      <b>{fmt(values.calories ?? 0)} kcal · {values.protein == null ? '—' : fmt(values.protein, 1)} g</b>
    </div>}
    {proteinKnown > 0 && proteinKnown < meals.length && <small>Protein recorded for {proteinKnown} of {meals.length} entries.</small>}
  </section>;
}
