import { checkVersion, database, fileRef, fromSnapshot, itemRef } from './store';
import { TodoError } from './http';

export async function reopenItem(id: string, version?: number) {
  return database().runTransaction(async tx => {
    const ref = itemRef(id);
    const task = fromSnapshot(await tx.get(ref));
    if (task.completedAt === null) return task;
    checkVersion(task, version);
    if (task.nextId) {
      const nextRef = itemRef(task.nextId);
      const successor = await tx.get(nextRef);
      if (successor.exists && fromSnapshot(successor).version !== 1) {
        throw new TodoError(409, 'The next occurrence has already changed. Edit that occurrence instead.');
      }
      tx.delete(nextRef);
      tx.delete(fileRef(task.nextId));
    }
    const updated = { ...task, completedAt: null, nextId: null, version: task.version + 1 };
    tx.set(ref, updated);
    return updated;
  });
}
