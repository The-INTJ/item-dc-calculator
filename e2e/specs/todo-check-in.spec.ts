import { randomUUID } from 'node:crypto';
import { expect, test, type APIRequestContext } from '@playwright/test';

// Use the loopback Auth emulator only. The HTTP caller and browser sign in
// independently and exercise the same list through separate clients.
const email = 'drew@taylorspot.com';
const password = 'todo-e2e-emulator';
const auth = 'http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:';
async function agentHeaders(request: APIRequestContext) {
  const data = { email, password, returnSecureToken: true };
  const signup = await request.post(auth + 'signUp?key=fake-api-key', { data });
  if (!signup.ok()) expect((await signup.json()).error.message).toBe('EMAIL_EXISTS');
  const signin = await request.post(auth + 'signInWithPassword?key=fake-api-key', { data });
  expect(signin.ok()).toBeTruthy();
  return { Authorization: 'Bearer ' + (await signin.json()).idToken };
}

test('a browser completion reaches the next agent check-in and produces one weekly occurrence', async ({ page, request }) => {
  const headers = await agentHeaders(request);
  const id = randomUUID();
  const path = '/api/todo/items/' + id;
  const title = 'Weekly task ' + id;
  const created = await request.post('/api/todo/items', {
    headers, data: { id, title, priority: 'high', repeat: 'weekly', plan: 'today' },
  });
  expect(created.status()).toBe(201);
  try {
    await page.goto('/to-do');
    await page.getByLabel('Email').fill(email);
    await page.getByLabel('Password').fill(password);
    await page.getByRole('button', { name: 'Sign in', exact: true }).click();
    const complete = page.getByRole('checkbox', { name: 'Complete ' + title, exact: true });
    await expect(complete).toBeVisible();
    const profileRequests: string[] = [];
    page.on('request', req => {
      if (/\/api\/contest\/auth\/(register-)?profile$/.test(req.url())) profileRequests.push(req.url());
    });
    await page.reload();
    await expect(complete).toBeVisible();
    expect(profileRequests).toEqual([]);
    await complete.click();
    await expect.poll(async () => {
      const check = await (await request.get('/api/todo/check-in', { headers })).json();
      return check.completed.some((task: { id: string }) => task.id === id);
    }).toBe(true);
    const retry = await request.post(path + '/complete', { headers });
    expect(retry.ok()).toBeTruthy();
    const board = await (await request.get('/api/todo/items', { headers })).json();
    const next = board.everythingElse.filter((task: { title: string }) => task.title === title);
    expect(next).toHaveLength(1);
    expect(next[0].id).toBe((await retry.json()).nextId);
    await page.getByText(/^Completed today \(/).click();
    await page.getByRole('checkbox', { name: 'Reopen ' + title, exact: true }).click();
    await expect(page.getByRole('region', { name: 'Today', exact: true })
      .getByRole('checkbox', { name: 'Complete ' + title, exact: true })).toBeVisible();
    expect((await request.get('/api/todo/items/' + next[0].id, { headers })).status()).toBe(404);
  } finally {
    const current = await (await request.get(path, { headers })).json();
    if (current.nextId) await request.delete('/api/todo/items/' + current.nextId, { headers });
    await request.delete(path, { headers });
  }
});
