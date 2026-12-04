import { useState, type FormEvent } from 'react';
import { fetchJson } from '@/contest/lib/api/fetchWithAuth';
import type { Todo } from '../types';
import { TaskRow } from './TaskRow';
import { base, taskHeaders, useBoard } from './useBoard';
import styles from './todo.module.scss';

export function TaskBoard() {
  const { board, error, busy, act, refresh } = useBoard();
  const [title, setTitle] = useState('');
  const [plan, setPlan] = useState('today');
  async function add(event: FormEvent) {
    event.preventDefault();
    if (!title.trim()) return;
    if (await act(() => fetchJson(base, { method: 'POST', body: JSON.stringify({ title, plan }) }))) setTitle('');
  }
  function group(label: string, items: Todo[], empty: string) {
    return <section className={styles.group} aria-label={label}>
      <h2>{label}<small>{items.length}</small></h2>
      {items.length ? <ul>{items.map(task => <TaskRow key={task.id} task={task} today={board!.date} busy={busy} act={act} />)}</ul>
        : <p className={styles.empty}>{empty}</p>}
    </section>;
  }
  const date = board && new Date(board.date + 'T12:00:00Z').toLocaleDateString('en-US',
    { weekday: 'long', month: 'long', day: 'numeric', timeZone: board.timeZone });
  return <>
    <header className={styles.heading}><h1>To Do</h1><span>{date}</span></header>
    {error && <div role="alert" className={styles.error}>{error} <button onClick={() => void refresh()}>Refresh</button></div>}
    {!board ? !error && <p role="status">Loading tasks…</p> : <>
      <form className={styles.capture} onSubmit={add}>
        <input aria-label="Task title" placeholder="Add a task…" maxLength={240} required value={title}
          onChange={event => setTitle(event.target.value)} disabled={busy} />
        <select aria-label="Add task to" value={plan} onChange={event => setPlan(event.target.value)}>
          <option value="today">Today</option><option value="backlog">Everything else</option>
        </select>
        <button className={styles.primary} disabled={busy || !title.trim()}>Add</button>
      </form>
      {group('Today', board.today, 'Nothing planned for today.')}
      {group('Everything else', board.everythingElse, 'No other tasks.')}
      {board.completed.length > 0 && <details className={styles.history}><summary>Completed today ({board.completed.length})</summary>
        <ul>{board.completed.map(task => <li key={task.id}><label>
          <input type="checkbox" checked disabled={busy} aria-label={'Reopen ' + task.title}
            onChange={() => void act(() => fetchJson(base + '/' + task.id + '/reopen', { method: 'POST', headers: taskHeaders(task) }))} />
          {task.title}
        </label></li>)}</ul>
      </details>}
    </>}
  </>;
}
