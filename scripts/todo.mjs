import { readFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { join } from 'node:path';

const [method = 'GET', endpoint = 'check-in', payload] = process.argv.slice(2);
const origin = process.env.TODO_ORIGIN || 'https://item-dc-calculator.vercel.app';
const root = new URL('/api/todo/', origin);
const target = new URL(endpoint, root);
if (target.origin !== root.origin || !target.pathname.startsWith(root.pathname)) {
  throw new Error('Supply a relative To Do endpoint, such as items or check-in.');
}
const token = process.env.TODO_AGENT_TOKEN || (await readFile(join(homedir(), '.config/item-dc/todo-agent.token'), 'utf8')).trim();
const headers = { Authorization: 'Bearer ' + token };
let body;
if (payload !== undefined) {
  body = payload;
  if (payload === '-') {
    const chunks = [];
    for await (const chunk of process.stdin) chunks.push(chunk);
    body = Buffer.concat(chunks).toString('utf8');
  }
  JSON.parse(body);
  headers['Content-Type'] = 'application/json';
}
const response = await fetch(target, { method, headers, body, redirect: 'error' });
const result = await response.text();
if (result) console.log(result);
if (!response.ok) process.exitCode = 1;
