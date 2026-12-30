import 'server-only';
import { createHash } from 'node:crypto';
import { getFirebaseAdminFirestore } from '@/contest/lib/firebase/admin';
import { emptyDay, emptyLedger } from '../energy';
import { affectedDates, applyChanges, Conflict, running } from '../ledger';
import { eastern, offset } from '../calendar';
import type { Day, Ledger, Mutation, Snapshot } from '../types';
import { dateSchema } from './validation';

function root() {
  const db = getFirebaseAdminFirestore();
  if (!db) throw new Error('Missing storage');
  return db.doc('nutrition/owner');
}

export async function revision(now: Date) {
  const head = await root().get();
  return { version: head.get('version') ?? 0, ...eastern(now) };
}

export async function snapshot(params: URLSearchParams, now: Date): Promise<Snapshot> {
  const { today, time } = eastern(now);
  const from = dateSchema.parse(params.get('from') ?? offset(today, -29));
  const to = dateSchema.parse(params.get('to') ?? today);
  if (from > to || to > today) throw new Conflict('Use an ordered date range ending by today.');
  const ref = root();
  return ref.firestore.runTransaction(async tx => {
    const ledger = (await tx.get(ref)).data() as Ledger | undefined ?? emptyLedger();
    const collection = ref.collection('days');
    const range = collection.where('date', '>=', from).where('date', '<=', to).orderBy('date');
    const docs = (await tx.get(range.limit(91))).docs;
    const days: Day[] = [];
    let size = 0;
    for (const doc of docs) {
      const day = doc.data() as Day;
      size += Buffer.byteLength(JSON.stringify(day));
      if (days.length === 90 || (days.length > 0 && size > 3_000_000)) break;
      days.push(day);
    }
    const nextFrom = docs[days.length]?.id;
    const current = to === today && !nextFrom ? days.find(day => day.date === today)
      : (await tx.get(collection.doc(today))).data() as Day | undefined;
    return { ...ledger, today, time, days, nextFrom, running: running(ledger, current ?? emptyDay(today, ledger.settings)) };
  }, { readOnly: true });
}

export async function commit(mutation: Mutation, now: Date) {
  const { today } = eastern(now);
  const ref = root();
  const { changes, requestId, version } = mutation;
  const receipt = ref.collection('receipts').doc(requestId);
  const hash = createHash('sha256').update(JSON.stringify(mutation)).digest('hex');
  const dates = affectedDates(changes, today);
  return ref.firestore.runTransaction(async tx => {
    const [head, prior, ...rows] = await tx.getAll(ref, receipt, ...dates.map(d => ref.collection('days').doc(d)));
    if (prior.exists) {
      if (prior.get('hash') !== hash) throw new Conflict('Request ID already used for another operation.');
      return { version: prior.get('version') as number, repeated: true };
    }
    const previous = head.data() as Ledger | undefined ?? emptyLedger();
    if (previous.version !== version) throw new Conflict('Diary changed. Refresh and review before saving again.');
    const existing = rows.filter(row => row.exists).map(row => row.data() as Day);
    const { ledger, days } = applyChanges(previous, existing, changes, today, now.toISOString());
    for (const day of days) {
      const doc = ref.collection('days').doc(day.date);
      if (day.meals.length || day.status !== 'auto' || day.cheatDay || day.energy || day.weightLb) tx.set(doc, day);
      else if (existing.some(d => d.date === day.date)) tx.delete(doc);
    }
    tx.set(ref, ledger);
    tx.create(receipt, { hash, version: ledger.version, at: now });
    return { version: ledger.version, repeated: false };
  });
}
