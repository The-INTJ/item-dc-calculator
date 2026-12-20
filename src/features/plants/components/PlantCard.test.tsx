import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { useState } from 'react';
import { afterEach, expect, it, vi } from 'vitest';

import { plantsApi } from '../lib/api/plantsApi';
import { MS_PER_DAY } from '../lib/stats';
import type { Plant } from '../lib/types';
import { PlantCard } from './PlantCard';

vi.mock('../lib/api/plantsApi', () => ({
  plantsApi: { setWateringPreference: vi.fn(), updateCareEvent: vi.fn() },
}));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

const now = Date.now();
const fern: Plant = {
  id: 'fern', name: 'Fern', createdAt: now,
  events: [
    { id: 'a', type: 'watered', at: now - 22 * MS_PER_DAY, weightBefore: '10g' },
    { id: 'b', type: 'watered', at: now - 10 * MS_PER_DAY },
    { id: 'c', type: 'fertilized', at: now },
    { id: 'd', type: 'replanted', at: now },
  ],
};

function Card() {
  const [plant, setPlant] = useState(fern);
  return <PlantCard plant={plant} onChanged={setPlant} onRemoved={vi.fn()} />;
}

it('changes the dot and toggles back without logging water', async () => {
  vi.mocked(plantsApi.setWateringPreference).mockImplementation(async (_, wateringPreference) =>
    ({ success: true, data: { ...fern, wateringPreference } }));
  const { container } = render(<Card />);
  fireEvent.click(screen.getByText('Fern'));
  const more = screen.getByText('Water more');
  fireEvent.click(more);
  await waitFor(() => expect(container.firstElementChild?.getAttribute('data-status')).toBe('due'));
  fireEvent.click(more);
  await waitFor(() => expect(container.firstElementChild?.getAttribute('data-status')).toBe('ok'));
  expect(plantsApi.setWateringPreference).toHaveBeenLastCalledWith('fern', 'normal');
});

it.each([['Watered', 'a'], ['Fertilized', 'c'], ['Replanted', 'd']])(
  'submits a local time correction for %s', async (label, id) => {
    vi.mocked(plantsApi.updateCareEvent).mockResolvedValue({ success: true, data: fern });
    render(<Card />);
    fireEvent.click(screen.getByText('Fern'));
    fireEvent.click(screen.getAllByLabelText(`Edit time for ${label} entry`).at(-1)!);
    const value = '2024-06-20T11:32';
    fireEvent.change(screen.getByLabelText('Date and time'), { target: { value } });
    fireEvent.click(screen.getByLabelText(/^Save (time|watering)$/));
    await waitFor(() => expect(plantsApi.updateCareEvent).toHaveBeenCalledWith(
      'fern', id, { at: new Date(value).getTime() },
    ));
  },
);
