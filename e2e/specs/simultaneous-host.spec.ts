import type { Page } from '@playwright/test';
import { test, expect } from '../fixtures/auth';

async function addChef(host: Page, name: string) {
  await host.getByRole('button', { name: 'Add contestant', exact: true }).click();
  await host.getByLabel('New contestant display name').fill(name);
  await host.getByRole('button', { name: 'Add', exact: true }).click();
  await expect(host.getByRole('button', { name: new RegExp(name) })).toBeVisible();
}

test('a host switches an empty contest to simultaneous, manages entries and closes a pending scorecard', async ({ adminPage: host, page: guest }) => {
  test.setTimeout(120_000);
  const slug = `chili-table-${Date.now()}`;
  await host.goto('/admin/contest-setup');
  await host.getByLabel('Contest Name').fill('Chili Supper');
  await host.getByLabel('URL Slug').fill(slug);
  await host.getByRole('button', { name: 'Custom Config' }).click();
  await host.getByLabel('Topic / Contest Type').fill('Chili');
  await host.getByLabel('Entry Label', { exact: true }).fill('Chili');
  await host.getByPlaceholder('Entries', { exact: true }).fill('Chilies');
  await host.getByLabel('Contestant Label', { exact: true }).fill('Chef');
  await host.getByPlaceholder('Contestants', { exact: true }).fill('Chefs');
  await expect(host.getByRole('radio', { name: /^Bracketed/ })).toBeChecked();
  await host.getByRole('button', { name: 'Create Contest', exact: true }).click();
  await expect(host.getByRole('button', { name: 'Add round' })).toBeVisible();
  await host.getByRole('radio', { name: /^Simultaneous/ }).click();
  await expect(host.getByRole('radio', { name: /^Simultaneous/ })).toBeChecked();
  await expect(host.getByRole('button', { name: 'Open judging', exact: true })).toBeDisabled();
  await addChef(host, 'Devon');
  await host.getByRole('button', { name: /Devon/ }).click();
  await host.getByRole('button', { name: 'Remove contestant' }).click();
  await host.getByRole('button', { name: 'Yes, remove' }).click();
  await expect(host.getByRole('button', { name: /Devon/ })).toHaveCount(0);
  await addChef(host, 'River');
  await host.getByRole('button', { name: /River/ }).click();
  const name = host.getByLabel('Chili name');
  await name.fill('Firehouse Red');
  await name.press('Tab');
  await host.getByRole('button', { name: 'Open judging', exact: true }).click();
  // This guest loses the streaming channel. The real HTTP snapshot must still carry the table.
  await guest.route(/google\.firestore\.v1\.Firestore\/Listen\/channel/, (route) => route.abort());
  await guest.goto(`/contest/${slug}`);
  await guest.getByLabel('Your name').fill('Jo');
  await guest.getByRole('button', { name: 'Join contest' }).click();
  await guest.getByRole('button', { name: 'Be a Chef' }).click();
  await expect(guest.getByRole('button', { name: 'Score Jo’s chili' })).toBeVisible();
  await guest.getByRole('button', { name: 'Score Firehouse Red', exact: true }).click();
  const dialog = guest.getByRole('dialog', { name: 'Score this chili' });
  await dialog.getByRole('slider').first().press('End');

  // Hold a real submission in flight until the host has closed every scorecard.
  let release!: () => void;
  const waitForClose = new Promise<void>((resolve) => { release = resolve; });
  await guest.route('**/ballot', async (route) => { await waitForClose; await route.continue(); });
  const inFlight = guest.waitForRequest((r) => r.url().endsWith('/ballot'));
  const rejected = guest.waitForResponse((r) => r.url().endsWith('/ballot'));
  await dialog.getByRole('button', { name: 'Submit scores' }).click();
  await inFlight;
  try {
    await host.getByRole('button', { name: 'Close judging and reveal results' }).click();
    await expect(host.getByRole('button', { name: 'Reopen judging' })).toBeVisible();
  } finally { release(); }
  expect((await rejected).status()).toBe(409);
  await expect(dialog.getByText(/closed before your scores arrived/)).toBeVisible();
  await dialog.getByRole('button', { name: 'Close' }).click();
  await guest.getByRole('link', { name: 'Display mode' }).click();
  await expect(guest.getByText('No scores were submitted.')).toBeVisible();
  await expect(guest.getByText('Unscored', { exact: true })).toHaveCount(2);
  await expect(guest.getByRole('listitem').filter({ hasText: 'Firehouse Red' })).toBeVisible();
  expect(await guest.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await host.getByRole('button', { name: 'Reopen judging' }).click();
  await guest.getByRole('link', { name: 'Open scorecards' }).click();
  await expect(guest.getByText('0 of 2 scored')).toBeVisible();
});
