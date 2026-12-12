'use client';

import { Slider } from '@mui/material';
import { BakeryStamp } from '../../gingerbread/BakeryStamp';
import { playSlider } from '../../../lib/gingerbreadSounds';
import type { AttributeConfig } from '../../../contexts/contest/contestTypes';

interface VoteCategorySliderProps {
  bakery: boolean;
  category: AttributeConfig;
  entryId: string;
  value: number;
  disabled: boolean;
  onChange: (value: number) => void;
}

/** One scoring category, from its floor to its ceiling. */
export function VoteCategorySlider({
  bakery,
  category,
  entryId,
  value,
  disabled,
  onChange,
}: VoteCategorySliderProps) {
  const min = category.min ?? 0;
  const max = category.max ?? 10;
  const fieldId = `score-${entryId}-${category.id}`;

  return (
    <div className="contest-vote-slider">
      <div className="contest-vote-slider__label-row">
        <label className="contest-vote-slider__label" htmlFor={fieldId}>
          {bakery && <BakeryStamp shape={category.id} />}
          {category.label}
        </label>
        <span className="contest-vote-slider__value">
          {value}
          <span> / {max}</span>
        </span>
      </div>
      {bakery && category.description && <p className="bakery-score-hint" id={`${fieldId}-hint`}>{category.description}</p>}
      <Slider
        slotProps={{ input: { id: fieldId, 'aria-describedby': bakery && category.description ? `${fieldId}-hint` : undefined } }}
        className="contest-vote-slider__field"
        min={min}
        max={max}
        step={1}
        value={value}
        valueLabelDisplay="auto"
        disabled={disabled}
        onChange={(_, nextValue) => {
          if (disabled) return;
          const next = Array.isArray(nextValue) ? nextValue[0] : nextValue;
          if (bakery && next !== value) playSlider(next, min, max);
          onChange(next);
        }}
      />
      <div className="contest-vote-slider__scale" aria-hidden="true">
        <span>Poor</span>
        <span>Average</span>
        <span>Excellent</span>
      </div>
    </div>
  );
}
