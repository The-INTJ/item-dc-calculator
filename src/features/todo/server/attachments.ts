import { z } from 'zod';
import { TodoError } from './http';
import { checkVersion, database, fileRef, fromSnapshot, itemRef, requireOpen } from './store';

const maxBytes = 512 * 1024;
const tooLarge = () => new TodoError(413, 'Choose a file up to 512 KiB or add its link.');

async function readFile(request: Request) {
  if (Number(request.headers.get('content-length')) > maxBytes) throw tooLarge();
  const reader = request.body?.getReader();
  if (!reader) throw new TodoError(400, 'A file is required.');
  const chunks: Uint8Array[] = [];
  let size = 0;
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > maxBytes) {
      await reader.cancel();
      throw tooLarge();
    }
    chunks.push(value);
  }
  if (!size) throw new TodoError(400, 'Choose a non-empty file.');
  return Buffer.concat(chunks);
}

export async function replaceFile(id: string, request: Request | null, version?: number) {
  const name = request && z.string().trim().min(1).max(180)
    .parse(new URL(request.url).searchParams.get('name'));
  const bytes = request && await readFile(request);
  const attachment = name && bytes ? {
    name, size: bytes.length,
    type: (request?.headers.get('content-type') ?? 'application/octet-stream').slice(0, 120),
  } : null;
  return database().runTransaction(async tx => {
    const task = fromSnapshot(await tx.get(itemRef(id)));
    requireOpen(task);
    checkVersion(task, version);
    if (bytes) tx.set(fileRef(id), { bytes, name });
    else tx.delete(fileRef(id));
    const updated = { ...task, attachment, version: task.version + 1 };
    tx.set(itemRef(id), updated);
    return updated;
  });
}

export async function downloadFile(id: string) {
  const snap = await fileRef(id).get();
  if (!snap.exists) throw new TodoError(404, 'Attachment not found.');
  const { bytes, name } = snap.data() as { bytes: Buffer; name: string };
  return new Response(new Uint8Array(bytes), { headers: {
    'Content-Type': 'application/octet-stream',
    'Content-Disposition': "attachment; filename*=UTF-8''" + encodeURIComponent(name).replace(/'/g, '%27'),
    'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'private, no-store',
  } });
}
