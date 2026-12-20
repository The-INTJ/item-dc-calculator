'use client';

import { useEffect, useState, type FormEvent } from 'react';

import { isWateringEvent } from '../lib/stats';
import type { CareEdit, PlantEvent } from '../lib/types';
import { WateringWeightFields } from './WateringWeightFields';
import styles from './WateringWeightModal.module.scss';

interface WateringWeightModalProps {
  title: string;
  entry?: PlantEvent;
  initialBefore?: string;
  initialAfter?: string;
  error?: string | null;
  saving?: boolean;
  onClose: () => void;
  onSubmit: (edit: CareEdit) => void | Promise<void>;
}

function localMinute(at: number) {
  return new Date(at - new Date(at).getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}

function CareTime({ value, disabled, onChange }: {
  value: string;
  disabled: boolean;
  onChange: (value: string) => void;
}) {
  return (
    <label className={styles.field}>
      Date and time
      <input
        className={styles.input}
        type="datetime-local"
        required
        value={value}
        max={localMinute(Date.now())}
        disabled={disabled}
        onChange={(event) => onChange(event.target.value)}
      />
    </label>
  );
}

export function WateringWeightModal({
  title,
  entry,
  initialBefore = '',
  initialAfter = '',
  error = null,
  saving = false,
  onClose,
  onSubmit,
}: WateringWeightModalProps) {
  const initialTime = entry ? localMinute(entry.at) : '';
  const [time, setTime] = useState(initialTime);
  const watering = !entry || isWateringEvent(entry);
  const [weightBefore, setWeightBefore] = useState(initialBefore);
  const [weightAfter, setWeightAfter] = useState(initialAfter);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        onClose();
      }
    }

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const edit: CareEdit = {};
    if (entry && (!watering || time !== initialTime)) {
      edit.at = time === initialTime ? entry.at : new Date(time).getTime();
    }
    if (watering) {
      if (weightBefore !== initialBefore) edit.weightBefore = weightBefore.trim();
      if (weightAfter !== initialAfter) edit.weightAfter = weightAfter.trim();
    }
    await onSubmit(edit);
  }

  return (
    <div className={styles.overlay} role="presentation" onClick={onClose}>
      <form
        className={styles.modal}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(event) => event.stopPropagation()}
        onSubmit={submit}
      >
        <div className={styles.head}>
          <h2 className={styles.title}>{title}</h2>
          <button
            type="button"
            className={styles.close}
            onClick={onClose}
            aria-label="Close care dialog"
            disabled={saving}
          >
            x
          </button>
        </div>
        {error && <p className={styles.error}>{error}</p>}
        {entry && <CareTime value={time} disabled={saving} onChange={setTime} />}
        {watering ? <WateringWeightFields
          weightBefore={weightBefore}
          weightAfter={weightAfter}
          onWeightBefore={setWeightBefore}
          onWeightAfter={setWeightAfter}
          saving={saving}
        /> : (
          <button className={styles.check} type="submit" aria-label="Save time" disabled={saving}>
            ✓
          </button>
        )}
      </form>
    </div>
  );
}
