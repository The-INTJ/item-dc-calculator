import { useState } from 'react';
import { fetchJson } from '@/contest/lib/api/fetchWithAuth';
import type { Todo } from '../types';
import { TIME_ZONE } from '../calendar';
import { base, taskHeaders, type Action } from './useBoard';
import { TaskEditor } from './TaskEditor';
import { Attachment } from './Attachment';
import styles from './todo.module.scss';

interface Props { task: Todo; today: string; busy: boolean; act: Action }
export function TaskRow({ task, today, busy, act }: Props) {
  const [editing, setEditing] = useState(false);
  const url = base + '/' + task.id;
  const inToday = today === task.plannedFor;
  const due = task.dueAt && new Date(task.dueAt - (task.priority === 'medium' ? 1 : 0)).toLocaleString('en-US', {
    month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit', timeZone: TIME_ZONE,
  });
  return <li className={styles.row}>
    <input type="checkbox" checked={false} disabled={busy} aria-label={'Complete ' + task.title}
      onChange={() => void act(() => fetchJson(url + '/complete', { method: 'POST', headers: taskHeaders(task) }))} />
    <details>
      <summary><span className={styles.taskTitle}>{task.title}</span>
        <span className={styles.meta}>
          {task.priority !== 'none' && <span data-priority={task.priority}>{task.priority} · due {due}</span>}
          {!inToday && task.plannedFor && <span>{task.plannedFor < today ? 'Previously planned' : 'Planned'} {task.plannedFor}</span>}
          {task.repeat !== 'none' && <span>{task.repeat}</span>}
        </span>
      </summary>
      {editing ? <TaskEditor task={task} busy={busy} act={act} close={() => setEditing(false)} /> : <div className={styles.details}>
        {task.notes && <p className={styles.notes}>{task.notes}</p>}
        {task.links.map((link, i) => <a key={i} href={link} target="_blank" rel="noreferrer">{link}</a>)}
        <Attachment task={task} act={act} busy={busy} />
        <div className={styles.actions}>
          <button onClick={() => setEditing(true)} disabled={busy}>Edit task</button>
          <button disabled={busy} onClick={() => void act(() => fetchJson(url, {
            method: 'PATCH', headers: taskHeaders(task), body: JSON.stringify({ plan: inToday ? 'backlog' : 'today' }),
          }))}>{inToday ? 'Move to everything else' : 'Do today'}</button>
          <button disabled={busy} onClick={() => {
            if (window.confirm('Delete this task?')) void act(() => fetchJson(url, { method: 'DELETE', headers: taskHeaders(task) }));
          }}>Delete</button>
        </div>
      </div>}
    </details>
  </li>;
}
