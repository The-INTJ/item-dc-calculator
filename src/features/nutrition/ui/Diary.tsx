'use client';

import { useState } from 'react';
import Link from 'next/link';
import { shortDate } from '../calendar';
import { Overview } from './Overview';
import { Trends } from './Trends';
import { Nutrients } from './Nutrients';
import { History } from './History';
import { Editor } from './Editor';
import { Icon } from './icons';
import { useDiary } from './useDiary';
import type { Open, Panel } from './panels';
import type { Snapshot } from '../types';

const tabs = { Overview: 'overview', Trends: 'trends', Nutrients: 'nutrients', History: 'diary' } as const;
type Tab = keyof typeof tabs;

function Header({ open, data, date, reload }: { open: Open; data: Snapshot; date: string; reload: () => void }) {
  return <header className="heading">
    <div className="row">
      <Link href="/"><Icon name="back" size={15} /> Experiments</Link>
      <button onClick={reload} title="Refresh diary"><Icon name="refresh" size={14} />{shortDate(data.today, true)} · ET</button>
    </div>
    <div className="row">
      <h1><span><Icon name="leaf" size={25} /></span>Nutrition</h1>
      <div className="actions">
        <button className="soft" aria-label="Settings" onClick={() => open({ kind: 'settings' })}><Icon name="controls" /></button>
        <button className="primary" onClick={() => open({ kind: 'meal', date })}><Icon name="plus" />Add meal</button>
      </div>
    </div>
  </header>;
}

export function Diary() {
  const [tab, setTab] = useState<Tab>('Overview');
  const [all, setAll] = useState(false);
  const [day, setDay] = useState('');
  const [editor, setEditor] = useState<{ panel: Panel; snapshot: Snapshot }>();
  const { data, save, busy, reload, error } = useDiary(all ? 'all' : 'recent');
  if (!data) return <div className="waiting" role="status">
    <p>{error || 'Opening your diary…'}</p>
    {error && <button className="soft" onClick={reload}>Retry</button>}
    <Link href="/">← Experiments</Link>
  </div>;

  const open: Open = panel => setEditor({ panel, snapshot: data });
  const date = day || data.today;
  function choose(next: Tab) {
    if (next !== 'Overview') setAll(true);
    setTab(next);
  }
  function visit(date: string) {
    setDay(date);
    choose('History');
  }
  return <main className="shell">
    <Header data={data} open={open} date={tab === 'History' ? date : data.today} reload={reload} />
    <nav aria-label="Nutrition views">
      {(Object.keys(tabs) as Tab[]).map(name => <button key={name} aria-pressed={tab === name}
        onClick={() => choose(name)}><Icon name={tabs[name]} size={17} />{name}</button>)}
    </nav>
    {error && <p role="alert">{error} <button onClick={reload}>Retry</button></p>}
    {tab === 'Overview' && <Overview data={data} open={open} visit={visit} />}
    {tab === 'Trends' && <Trends data={data} />}
    {tab === 'Nutrients' && <Nutrients data={data} />}
    {tab === 'History' && <History data={data} date={date} visit={visit} open={open} />}
    {editor && <Editor panel={editor.panel} data={editor.snapshot} busy={busy}
      close={() => setEditor(undefined)} save={change => save(change, editor.snapshot.version)} />}
  </main>;
}
