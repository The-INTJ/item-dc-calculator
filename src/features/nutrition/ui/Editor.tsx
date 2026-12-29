import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useAuth } from '@/contest/contexts/auth/AuthContext';
import type { Change, Snapshot } from '../types';
import { Icon } from './icons';
import type { Panel } from './panels';
import { mealChange, MealForm } from './MealForm';
import { dayChange, DayForm } from './DayForm';
import { settingsChange, SettingsForm } from './SettingsForm';
import { balanceChange, BalanceForm } from './BalanceForm';

interface Props {
  panel: Panel;
  data: Snapshot;
  busy: boolean;
  close: () => void;
  save: (change: Change) => Promise<void>;
}

export function Editor({ panel, data, close, busy, save }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const { logout } = useAuth();
  const [error, setError] = useState('');
  const [id] = useState(() => crypto.randomUUID());
  useEffect(() => {
    const element = dialog.current!;
    element.showModal();
    return () => element.close();
  }, []);

  async function perform(change: Change) {
    setError('');
    try {
      await save(change);
      close();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not save changes.');
    }
  }

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    switch (panel.kind) {
      case 'meal': return void perform(mealChange(form, panel, panel.meal?.id ?? id));
      case 'day': return void perform(dayChange(form, panel.day));
      case 'settings': return void perform(settingsChange(form));
      case 'balance': return void perform(balanceChange(form));
    }
  }

  const title = panel.kind === 'meal' ? panel.meal ? 'Edit meal' : 'Add meal' :
    panel.kind === 'day' ? 'Edit day' : panel.kind === 'balance' ? 'Running balance' : 'Settings';
  return <dialog ref={dialog} aria-labelledby="editor-title" onCancel={e => busy ? e.preventDefault() : close()}>
    <form onSubmit={submit}>
      <header className="row"><h2 id="editor-title">{title}</h2>
        <button className="soft" disabled={busy} aria-label="Close" type="button" onClick={close}><Icon name="close" /></button>
      </header>
      <fieldset disabled={busy}>
        {panel.kind === 'meal' && <MealForm panel={panel} data={data} remove={perform} />}
        {panel.kind === 'day' && <DayForm day={panel.day} />}
        {panel.kind === 'settings' && <SettingsForm data={data} selected={panel.selected} logout={() => void logout()} />}
        {panel.kind === 'balance' && <BalanceForm data={data} />}
      </fieldset>
      <footer>
        {error && <p role="alert">{error}</p>}
        <div className="row">
          <button type="button" className="soft" onClick={close} disabled={busy}>Cancel</button>
          <button className="primary" type="submit" disabled={busy}>{busy ? 'Saving…' : 'Save changes'}</button>
        </div>
      </footer>
    </form>
  </dialog>;
}
