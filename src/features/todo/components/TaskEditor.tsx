import { useState, type FormEvent } from 'react';
import { fetchJson } from '@/contest/lib/api/fetchWithAuth';
import type { Todo } from '../types';
import { base, taskHeaders, type Action } from './useBoard';
import styles from './todo.module.scss';

interface Props { task: Todo; busy: boolean; act: Action; close: () => void }
export function TaskEditor({ task, act, busy, close }: Props) {
  const [original] = useState(task);
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const date = String(data.get('date'));
    const body = {
      title: data.get('title'), notes: data.get('notes'), priority: data.get('priority'), repeat: data.get('repeat'),
      links: String(data.get('links')).split(/\r?\n/).map(line => line.trim()).filter(Boolean),
      ...(date !== (original.plannedFor ?? '') ? { plan: date || 'backlog' } : {}),
    };
    if (await act(() => fetchJson(base + '/' + task.id, {
      method: 'PATCH', headers: taskHeaders(original), body: JSON.stringify(body),
    }))) close();
  }
  return <form className={styles.editor} onSubmit={save}>
    <label>Task<input name="title" maxLength={240} defaultValue={original.title} required /></label>
    <div className={styles.fields}>
      <label>Planned date<input type="date" name="date" defaultValue={original.plannedFor ?? ''} /></label>
      <label>Priority<select name="priority" defaultValue={original.priority}>
        <option value="none">None</option><option value="medium">Medium · this week</option><option value="high">High · 24 hours</option>
      </select></label>
      <label>Repeat<select name="repeat" defaultValue={original.repeat}>
        <option value="none">Once</option><option value="daily">Daily</option><option value="weekly">Weekly</option>
      </select></label>
    </div>
    <label>Notes<textarea name="notes" maxLength={16000} rows={3} defaultValue={original.notes} /></label>
    <label>Links (one per line)<textarea name="links" rows={2} defaultValue={original.links.join('\n')} /></label>
    {original.version !== task.version && <p role="status">This task changed. Cancel and reopen to edit the latest version.</p>}
    <div className={styles.actions}><button className={styles.primary} disabled={busy || original.version !== task.version}>Save changes</button>
      <button type="button" onClick={close}>Cancel</button></div>
  </form>;
}
