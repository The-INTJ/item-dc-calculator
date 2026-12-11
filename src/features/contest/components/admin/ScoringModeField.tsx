import type { ScoringMode } from '../../contexts/contest/contestTypes';

const formats = [
  { mode: 'bracketed', name: 'Bracketed', detail: 'Pair entries in rounds. Each winner advances.' },
  { mode: 'simultaneous', name: 'Simultaneous', detail: 'Everyone scores every entry in any order.' },
] as const;

export function ScoringModeField({ value, onChange, disabled }: {
  value: ScoringMode;
  onChange: (mode: ScoringMode) => void;
  disabled?: boolean;
}) {
  return (
    <fieldset className="scoring-mode-field" disabled={disabled}>
      <legend>Scoring mode</legend>
      <div>{formats.map(({ mode, name, detail }) => (
        <label key={mode}>
          <input type="radio" name="scoringMode" value={mode} checked={value === mode} onChange={() => onChange(mode)} />
          <span><strong>{name}</strong><small>{detail}</small></span>
        </label>
      ))}</div>
    </fieldset>
  );
}
