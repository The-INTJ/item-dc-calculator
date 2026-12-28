// Installed on Drew's PC alongside the private, nutrition-only credential.
import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { join } from 'node:path';

const [method = 'GET', data = ''] = process.argv.slice(2);
const url = new URL('https://item-dc-calculator.vercel.app/api/nutrition');
if (process.argv.length === 2) url.pathname += '/check-in';
const token = (await readFile(join(homedir(), '.config/item-dc/nutrition-agent.token'), 'utf8')).trim();
const headers = { Authorization: 'Bearer ' + token };
let body;
if (method === 'GET') {
  url.search = data;
} else if (method === 'POST') {
  body = data === '-' ? await readFileStdin() : data;
  const payload = JSON.parse(body);
  payload.requestId ??= randomUUID();
  for (const change of payload.changes ?? []) {
    if (change.op === 'add' && change.meal) change.meal.id ??= randomUUID();
  }
  body = JSON.stringify(payload);
  headers['Content-Type'] = 'application/json';
} else throw new Error('Use GET [query] or POST <JSON or ->.');

const response = await fetch(url, { method, body, headers, redirect: 'error' });
console.log(await response.text());
if (!response.ok) process.exitCode = 1;

async function readFileStdin() {
  const chunks = [];
  for await (const chunk of process.stdin) chunks.push(chunk);
  return Buffer.concat(chunks).toString('utf8').replace(/^\uFEFF/, '');
}
