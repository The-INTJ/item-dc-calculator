import type { ContestConfig } from '../../contexts/contest/contestTypes';
import { useId } from 'react';

interface Props {
  theme: ContestConfig['theme'];
  checked: boolean;
  disabled: boolean;
  onChange: (checked: boolean) => void;
}

export function PromptedAdvanceField({ checked, disabled, onChange, theme }: Props) {
  const help = useId();
  return (
    <div className="bakery-prompt" data-bakery={theme === 'gingerbread' || undefined} data-mixology={theme === 'mixology' || undefined}>
      <label>
        <input type="checkbox" aria-describedby={help} checked={checked} disabled={disabled}
          onChange={e => onChange(e.target.checked)} />
        Prompted advance
      </label>
      <p id={help}>Press Next to announce each award, then again to reveal its winner on every screen.
        {' '}Leave unchecked to play the awards automatically.</p>
    </div>
  );
}
