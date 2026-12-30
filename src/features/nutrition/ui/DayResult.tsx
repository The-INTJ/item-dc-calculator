import { shortDate } from '../calendar';
import { fmt, signed } from '../energy';
import { modes } from '../plans';
import { outcomeLabel, outcomes, splitResult, type Recovery, type Result } from '../progress';
import { Icon } from './icons';

function difference(result: Result) {
  const { mode, rawOutcome, net, target } = result;
  const delta = net - target;
  if (mode === 'maintain') return (rawOutcome === 'maintain' ? 'Within' : 'Outside') + ' ±' + fmt(result.band) + ' kcal';
  if (Math.round(delta) === 0) return 'Right on goal';
  return fmt(Math.abs(delta)) + ' kcal ' + (delta > 0 ? 'over' : 'under') + ' goal';
}

export function resultClass(result: Result) {
  return splitResult(result) ? result.rawOutcome + ' split after-' + result.outcome : result.outcome;
}

function carryText({ carriedIn, remaining, net, target, mode }: Result) {
  if (carriedIn) return signed(carriedIn) + ' kcal carried in' + (mode === 'maintain' ? '' :
    ' · ' + fmt(net + carriedIn) + ' net vs ' + fmt(target) + ' goal');
  return remaining > 0 ? fmt(remaining, 1) + ' kcal carried forward' : '';
}

function afterText({ balance, carriedIn, remaining }: Result) {
  return remaining > 0 ? fmt(remaining, 1) + ' kcal left' : signed(balance + carriedIn) + ' kcal';
}

export function resultDescription(result: Result) {
  return [outcomeLabel(result), resultText(result), carryText(result), result.carriedIn && afterText(result)]
    .filter(Boolean).join(' · ');
}

function resultText(result: Result) {
  const { balance, mode, rawOutcome } = result;
  const energy = rawOutcome === 'maintain' ? 'Maintenance' : fmt(Math.abs(balance)) + ' kcal ' +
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
      <small>{returned ? 'Logged days offset the balance from ' + shortDate(start) + '.' :
        stopped ? 'Tracking the balance from ' + shortDate(start) + ' ended with this change.' :
        fmt(remaining) + ' kcal left from ' + shortDate(start) + ' through yesterday, at ' + fmt(pace) + ' kcal per on-target day.'}</small>
    </div>
  </div>;
}

export function DayResult({ result, live, date }: { result: Result; live: boolean; date?: string }) {
  const { outcome, balance, pace, samples } = result;
  const carry = carryText(result);
  const split = splitResult(result);
  const sample = samples ? 'the median of ' + samples + ' prior on-target ' + (samples === 1 ? 'day' : 'days') :
    'one day at the ' + (balance > 0 ? 'Cut' : 'Bulk') + ' goal';
  return <div className={'day-result ' + resultClass(result)}>
    <div className="row">
      <b>{date && shortDate(date) + ' · '}{outcome === 'cheat' && <span aria-hidden="true">🎉 </span>}
        {split ? outcomes[result.rawOutcome] : outcomeLabel(result)}</b>
      <b>{signed(balance)} kcal</b>
    </div>
    <div>{live && 'Full-day estimate · '}{resultText(result)}</div>
    {split ? <div className={'adjusted ' + outcome}>
      <div className="row"><b>{outcomeLabel(result)}</b><b>{afterText(result)}</b></div>
      <div>{carry}</div>
    </div> : carry && <small>{carry}{result.carriedIn !== 0 && ' · ' + afterText(result)}</small>}
    {outcome === 'setback' && <small>This exceeds {fmt(pace)} kcal, {sample}.</small>}
  </div>;
}
