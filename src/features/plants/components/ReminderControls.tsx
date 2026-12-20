import { useState } from 'react';

import { plantsApi } from '../lib/api/plantsApi';
import { reminderDays } from '../lib/stats';
import type { Plant } from '../lib/types';
import styles from './PlantCard.module.scss';

interface Props {
  plant: Plant;
  average: number | null;
  busy: boolean;
  onChanged: (plant: Plant) => void;
  setError: (error: string | null) => void;
}

export function ReminderControls({ plant, average, busy, onChanged, setError }: Props) {
  const [saving, setSaving] = useState(false);
  const current = plant.wateringPreference ?? 'normal';

  async function select(choice: 'more' | 'less') {
    setSaving(true);
    setError(null);
    const next = current === choice ? 'normal' : choice;
    const result = await plantsApi.setWateringPreference(plant.id, next);
    setSaving(false);
    if (result.success && result.data) onChanged(result.data);
    else setError(result.error ?? 'Could not save reminder.');
  }

  return (
    <section>
      <h3 className={styles.sectionLabel}>Watering reminder</h3>
      <div className={styles.reminders}>
        {(['more', 'less'] as const).map((choice) => (
          <button key={choice} type="button" className={styles.inlineButton}
            disabled={busy || saving} aria-pressed={current === choice}
            onClick={() => select(choice)}>
            Water {choice}
          </button>
        ))}
      </div>
      <span className={styles.sub} aria-live="polite">
        {average && average > 0
          ? `Orange at about ${Number(reminderDays(average, current).toFixed(1))} days.`
          : 'Log two waterings to see the reminder interval.'}
        {current !== 'normal' && ' Tap again to reset.'}
      </span>
    </section>
  );
}
