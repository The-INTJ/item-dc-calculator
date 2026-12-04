import { fetchJson, fetchWithAuth } from '@/contest/lib/api/fetchWithAuth';
import type { Todo } from '../types';
import { base, taskHeaders, type Action } from './useBoard';
import styles from './todo.module.scss';

export function Attachment({ task, act, busy }: { task: Todo; act: Action; busy: boolean }) {
  const url = base + '/' + task.id + '/attachment';
  async function download() {
    const response = await fetchWithAuth(url);
    if (!response.ok) throw new Error('Could not download the attachment.');
    const anchor = document.createElement('a');
    anchor.href = URL.createObjectURL(await response.blob());
    anchor.download = task.attachment!.name;
    anchor.click();
    window.setTimeout(() => URL.revokeObjectURL(anchor.href), 1000);
  }
  return <div className={styles.file}>
    {task.attachment && <div className={styles.actions}>
      <button disabled={busy} onClick={() => void act(download)}>Download {task.attachment.name}</button>
      <button disabled={busy} onClick={() => void act(() => fetchJson(url, {
        method: 'DELETE', headers: taskHeaders(task),
      }))}>Remove file</button>
    </div>}
    <label>{task.attachment ? 'Replace file' : 'Attach a file'} (up to 512 KiB)
      <input type="file" disabled={busy} onChange={event => {
        const file = event.target.files?.[0];
        event.target.value = '';
        if (file) void act(() => {
          if (file.size > 512 * 1024) throw new Error('Choose a file up to 512 KiB or add its link.');
          return fetchJson(url + '?name=' + encodeURIComponent(file.name), {
            method: 'PUT', body: file, headers: { ...taskHeaders(task), 'Content-Type': file.type || 'application/octet-stream' },
          });
        });
      }} />
    </label>
  </div>;
}
