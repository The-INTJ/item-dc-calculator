import { shortDate } from '../calendar';
import { fmt, signed } from '../energy';
import { modes } from '../plans';
import { outcomeLabel, type Recovery, type Result } from '../progress';
import { Icon } from './icons';

function difference(result: Result) {
  const { mode, outcome, net, target } = result;
  const delta = net - target;
  if (mode === 'maintain') return (outcome === 'maintain' ? 'Within' : 'Outside') + ' ±' + fmt(result.band) + ' kcal';
  if (Math.round(delta) === 0) return 'Right on goal';
  return fmt(Math.abs(delta)) + ' kcal ' + (delta > 0 ? 'over' : 'under') + ' goal';
}

export function resultText(result: Result) {
  const { balance, mode, outcome } = result;
  const energy = outcome === 'maintain' ? 'Maintenance' : fmt(Math.abs(balance)) + ' kcal ' +
    (balance < 0 ? 'deficit' : 'surplus');
  if (mode === 'maintain') return energy + ' · ' + difference(result);
  return modes[mode] + ' · ' + energy + ' · ' + difference(result);
}

export function RecoveryNote({ recovery }: { recovery: Recovery }) {
  const { start, estimate, returned, stopped, remaining, pace } = recovery;
  return <div className="recovery-note">
    <Icon name="trends" size={18} />
    <div><b>{returned ? 'Back on track ' + shortDate(returned) :
      stopped ? 'Mode changed ' + shortDate(stopped) : estimate ? 'Estimated return ' + shortDate(estimate) : 'Recovery in progress'}</b>
      <small>{returned ? 'Logged days offset the setback from ' + shortDate(start) + '.' :
        stopped ? 'Tracking for the ' + shortDate(start) + ' setback ended with this change.' :
        fmt(remaining) + ' kcal left from ' + shortDate(start) + ' at ' + fmt(pace) + ' kcal per on-target day.'}</small>
    </div>
  </div>;
}

export function DayResult({ result, live, date }: { result: Result; live: boolean; date?: string }) {
  const { outcome, balance, pace, samples } = result;
  const sample = samples ? 'the median of ' + samples + ' prior on-target ' + (samples === 1 ? 'day' : 'days') :
    'one day at the ' + (balance > 0 ? 'Cut' : 'Bulk') + ' goal';
  return <div className={'day-result ' + outcome}>
    <div className="row">
      <b>{date && shortDate(date) + ' · '}{live ? 'Full-day estimate' : outcomeLabel(result)}</b>
      <b>{signed(balance)} kcal</b>
    </div>
    <div>{resultText(result)}</div>
    {outcome === 'setback' && <small>This exceeds {fmt(pace)} kcal, {sample}.</small>}
  </div>;
}
