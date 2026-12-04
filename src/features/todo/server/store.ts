import 'server-only';
import { randomUUID } from 'node:crypto';
import type { DocumentSnapshot } from 'firebase-admin/firestore';
import { getFirebaseAdminFirestore } from '@/contest/lib/firebase/admin';
import { localDay, midnight } from '../calendar';
import { boardFor, createTask, editTask, followingTask } from '../tasks';
import type { CreateInput, EditInput } from '../schema';
import type { Todo } from '../types';
import { TodoError } from './http';

export function database() {
  const db = getFirebaseAdminFirestore();
  if (!db) throw new TodoError(503, 'To Do storage is unavailable.');
  return db;
}
const items = () => database().collection('todoItems');
export const itemRef = (id: string) => items().doc(id);
export const fileRef = (id: string) => itemRef(id).collection('attachments').doc('file');

export function fromSnapshot(snap: DocumentSnapshot): Todo {
  if (!snap.exists) throw new TodoError(404, 'Task not found.');
  return snap.data() as Todo;
}
export function checkVersion(task: Todo, version?: number) {
  if (version !== undefined && task.version !== version) {
    throw new TodoError(412, 'This task changed. Reload its details and try again.');
  }
}
export function requireOpen(task: Todo) {
  if (task.completedAt !== null) throw new TodoError(409, 'This task is already complete.');
}

export async function listBoard(now: number, since = midnight(localDay(now))) {
  return database().runTransaction(async tx => {
    const [open, done] = await Promise.all([
      tx.get(items().where('completedAt', '==', null)),
      tx.get(items().where('completedAt', '>=', since)),
    ]);
    return boardFor(open.docs.map(fromSnapshot), done.docs.map(fromSnapshot), now);
  }, { readOnly: true });
}

export async function addItem(input: CreateInput) {
  const task = createTask(input, input.id ?? randomUUID(), Date.now());
  const ref = itemRef(task.id);
  await database().runTransaction(async tx => {
    if ((await tx.get(ref)).exists) throw new TodoError(409, 'Task ID already exists.');
    tx.create(ref, task);
  });
  return task;
}

export async function changeItem(id: string, input: EditInput, version?: number) {
  const ref = itemRef(id);
  return database().runTransaction(async tx => {
    const task = fromSnapshot(await tx.get(ref));
    checkVersion(task, version);
    requireOpen(task);
    const updated = editTask(task, input, Date.now());
    tx.set(ref, updated);
    return updated;
  });
}

export async function completeItem(id: string, version?: number) {
  const ref = itemRef(id);
  const nextId = randomUUID();
  return database().runTransaction(async tx => {
    const task = fromSnapshot(await tx.get(ref));
    if (task.completedAt !== null) return task;
    checkVersion(task, version);
    const now = Date.now();
    const next = followingTask(task, nextId, now);
    const done = { ...task, completedAt: now, nextId: next?.id ?? null, version: task.version + 1 };
    if (next) {
      if (task.attachment) {
        const file = await tx.get(fileRef(id));
        if (!file.exists) throw new TodoError(503, 'Task attachment is unavailable.');
        tx.create(fileRef(nextId), file.data()!);
      }
      tx.create(itemRef(nextId), next);
    }
    tx.set(ref, done);
    return done;
  });
}

export async function removeItem(id: string, version?: number) {
  const ref = itemRef(id);
  await database().runTransaction(async tx => {
    const snap = await tx.get(ref);
    if (!snap.exists) return;
    checkVersion(fromSnapshot(snap), version);
    tx.delete(fileRef(id));
    tx.delete(ref);
  });
}
