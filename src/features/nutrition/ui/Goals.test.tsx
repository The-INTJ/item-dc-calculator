import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { emptyDay, emptyLedger } from '../energy';
import { applyChanges } from '../ledger';
import { progress } from '../progress';
import type { Snapshot } from '../types';
import { Calendar } from './Calendar';
import { DayForm, dayChange } from './DayForm';
import { History } from './History';
import { Trends } from './Trends';
import { SettingsForm, settingsChange } from './SettingsForm';
import { Overview } from './Overview';

afterEach(cleanup);

function fixture(): Snapshot {
  const ledger = emptyLedger();
  const settings = { ...ledger.settings, goals: { calories: 1600, protein: 120 } };
  const days = [1600, 3100, 1800].map((calories, i) => ({
    ...emptyDay('2026-01-' + (29 + i), settings),
    meals: [{ id: crypto.randomUUID(), time: '19:00', source: 'reported' as const, name: 'Test', values: { calories } }],
  }));
  return { ...ledger, settings, days, today: '2026-01-31', time: '19:00', version: 1, running: 500 };
}

it('shows the net gap beside the full-day deficit while today is open', () => {
  const data = fixture();
  const { container } = render(<Overview data={data} report={progress(data)} visit={vi.fn()} open={vi.fn()} />);
  const status = container.querySelector('.day-result');
  expect(status?.classList.contains('close')).toBe(true);
  expect(status?.textContent).toContain('300 kcal deficit');
  expect(status?.textContent).toContain('200 kcal over goal');
  expect(status?.textContent).toContain('Carryover miss');
  expect(status?.textContent).toContain('700 kcal left');
  expect(container.querySelectorAll('.week-bars i')).toHaveLength(2);
});

it('marks and unmarks a date without conflating the flag with the food log or energy settings', () => {
  const day = fixture().days[1];
  day.energy = { source: 'manual', total: 2100, workout: 150, note: 'Training' };
  day.weightLb = 175;
  const { container, rerender } = render(<form><DayForm day={day} /></form>);
  const save = () => dayChange(new FormData(container.querySelector('form')!), day);
  const toggle = () => screen.getByRole('checkbox', { name: /Cheat day/ }) as HTMLInputElement;
  expect(toggle().checked).toBe(false);
  fireEvent.click(toggle());
  expect(save()).toEqual({ op: 'day', date: day.date, status: 'auto', cheatDay: true,
    energy: day.energy, weightLb: 175 });
  rerender(<form key="saved"><DayForm day={{ ...day, cheatDay: true }} /></form>);
  expect(toggle().checked).toBe(true);
  fireEvent.click(toggle());
  expect(save()).toMatchObject({ cheatDay: false, status: 'auto', energy: day.energy });
});

it('shows cheat days without red, keeps their true balance and gives History a direct edit action', () => {
  const data = fixture();
  data.days[1].cheatDay = true;
  data.today = '2026-02-01';
  const open = vi.fn();
  const props = { data, report: progress(data), date: data.days[1].date, open, visit: vi.fn() };
  const { container, rerender } = render(<History {...props} />);
  const marked = screen.getByRole('button', { name: /Jan 30 · Cheat day.*1,000 kcal surplus/ });
  expect(marked.classList.contains('cheat')).toBe(true);
  expect(marked.textContent).toContain('🎉');
  expect(marked.matches('.miss,.setback,.split')).toBe(false);
  fireEvent.click(screen.getByRole('button', { name: 'Edit day' }));
  expect(open).toHaveBeenCalledWith({ kind: 'day', day: data.days[1] });
  const carried = screen.getByRole('button', { name: /Jan 31 · Carryover miss.*300 kcal deficit.*700 kcal left/ });
  expect(carried.matches('.close.split.after-miss')).toBe(true);
  expect(container.querySelector('.recent .food .cheat')?.textContent).toContain('Cheat day · +1,000');
  rerender(<History {...props} date={data.days[2].date} />);
  expect(container.querySelector('.calendar-detail .adjusted')?.textContent).toContain('2,800 net vs 1,600 goal');
  expect(container.querySelector('.calendar-detail .adjusted')?.textContent).toContain('700 kcal left');
});

it('keeps the celebration visible before the first meal and on partial days without grading either', () => {
  const data = fixture();
  data.days[1].cheatDay = true;
  data.days[1].status = 'partial';
  data.days[2].cheatDay = true;
  data.days[2].meals = [];
  const report = progress(data);
  render(<Calendar data={data} date={data.today} report={report} visit={vi.fn()} />);
  expect(screen.getByRole('button', { name: /Jan 30 · Cheat day · Open or partial/ }).textContent).toContain('🎉');
  expect(screen.getByRole('button', { name: /Jan 31 · Cheat day/ }).textContent).toContain('🎉');
  expect(report.results.size).toBe(1);
  expect(report.preview).toBeUndefined();
  expect(report.active).toBeUndefined();
});

it.each([
  [1300, 300, 'good'], [1600, 300, 'close'], [1600, 500, 'maintain'],
  [1600, 550, 'close'], [1600, 700, 'miss'],
] as const)('uses the same two colors in the calendar, week and trends for %i with %i carried in', (kcal, surplus, grade) => {
  const data = fixture();
  data.today = '2026-02-01';
  data.days[1].cheatDay = true;
  data.days[1].meals[0].values.calories = 2100 + surplus;
  data.days[2].meals[0].values.calories = kcal;
  const report = progress(data);
  const props = { data, report, date: '2026-01-31', visit: vi.fn() };
  const { container, rerender } = render(<Calendar {...props} />);
  const split = '.good.split.after-' + grade;
  const cell = screen.getByRole('button', { name: /Jan 31 ·/ });
  expect(cell.matches(split)).toBe(true);
  expect(cell.classList.contains('returned')).toBe(surplus <= 2100 - kcal);
  rerender(<Overview {...props} open={vi.fn()} />);
  expect(container.querySelector('.week-bars i' + split)).toBeTruthy();
  rerender(<Trends data={data} report={report} />);
  const gradient = container.querySelector('linearGradient' + split);
  expect(gradient).toBeTruthy();
  expect(container.querySelector('rect[fill="url(#' + gradient!.id + ')"]')).toBeTruthy();
});

it('links a whole red day to a forecast across months and replaces it with a confirmed marker', () => {
  const data = fixture();
  const props = { data, report: progress(data), date: '2026-01-30', visit: vi.fn() };
  const { rerender } = render(<Calendar {...props} />);
  const cell = screen.getByRole('button', { name: /Jan 30.*Multi-day miss/ });
  expect(cell.classList.contains('setback')).toBe(true);
  expect(cell.getAttribute('aria-pressed')).toBe('true');
  expect(screen.getByText('Estimated return Feb 1')).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: 'Next month' }));
  const estimate = screen.getByRole('button', { name: /Feb 1.*Estimated return/ });
  expect(estimate.classList.contains('forecast')).toBe(true);
  expect(estimate.hasAttribute('disabled')).toBe(true);

  const next = { ...data, today: '2026-02-02', days: [...data.days,
    { ...data.days[0], date: '2026-02-01', meals: [{ ...data.days[0].meals[0], values: { calories: 1400 } }] },
  ] };
  rerender(<Calendar {...props} date="2026-02-01" data={next} report={progress(next)} />);
  const returned = screen.getByRole('button', { name: /Feb 1.*Back on track/ });
  expect(returned.classList.contains('returned')).toBe(true);
  expect(screen.queryByText(/Estimated return/)).toBeNull();
});

it('defaults a History switch to today, retains both targets, and only backdates on explicit selection', () => {
  const data = fixture();
  const { container } = render(<form><SettingsForm data={data} selected="2026-01-30" logout={vi.fn()} /></form>);
  const form = container.querySelector('form')!;
  const save = () => settingsChange(new FormData(form));
  const controls = within(screen.getByRole('group', { name: 'Calorie goal' }));
  fireEvent.click(controls.getByText('Bulk'));
  fireEvent.change(screen.getByLabelText('Bulk net (kcal)'), { target: { value: '2500' } });
  const change = save();
  expect(change).toMatchObject({ op: 'settings', settings: { mode: 'bulk', targets: { cut: 1600, bulk: 2500 } } });
  const result = applyChanges(data, [], [change], data.today, data.today);
  expect(result.ledger.settings.goals).toEqual({ calories: 2500, protein: 120 });
  expect(progress({ ...data, ...result.ledger }).results.get('2026-01-29')?.outcome).toBe('good');
  fireEvent.change(screen.getByLabelText('Starts on'), { target: { value: '2026-01-30' } });
  fireEvent.click(screen.getByRole('button', { name: 'Maintain' }));
  expect(save()).toMatchObject({ op: 'goal', from: '2026-01-30', goal: { mode: 'maintain', maintenanceBand: 100 } });
  expect(screen.queryByLabelText('Total without readings')).toBeNull();
});
