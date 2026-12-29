import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { emptyDay, emptyLedger } from '../energy';
import { applyChanges } from '../ledger';
import { progress } from '../progress';
import type { Snapshot } from '../types';
import { Calendar } from './Calendar';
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
  expect(container.querySelectorAll('.week-bars i')).toHaveLength(2);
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
