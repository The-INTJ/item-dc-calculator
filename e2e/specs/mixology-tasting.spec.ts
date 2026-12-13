import type { Page } from '@playwright/test';
import { test, expect } from '../fixtures/auth';

const categories = ['Aroma', 'Taste', 'Presentation', 'X Factor', 'Overall'];

async function enterDrink(page: Page, url: string, drink: string) {
  await page.goto(url);
  await page.getByRole('button', { name: 'Be a Mixologist' }).click();
  await page.getByLabel('Drink name').fill(drink);
  await page.getByRole('button', { name: 'Submit', exact: true }).click();
  await expect(page.getByText('Saved!', { exact: true })).toBeVisible();
}

async function taste(page: Page, drink: string, edit = false) {
  await page.getByRole('button', { name: (edit ? 'Edit score for ' : 'Score ') + drink, exact: true }).click();
  const dialog = page.getByRole('dialog', { name: 'Score this drink' });
  await expect(dialog.locator('.mix-icon')).toHaveCount(5);
  for (const category of categories) {
    const slider = dialog.getByRole('slider', { name: category, exact: true });
    if (edit) await expect(slider).toHaveValue('10');
    await slider.press(edit ? 'ArrowLeft' : 'End');
    await expect(slider).toHaveValue(edit ? '9' : '10');
  }
  await dialog.getByRole('button', { name: 'Submit scores' }).click();
  await expect(dialog).toBeHidden();
  await expect(page.getByRole('button', { name: 'Edit score for ' + drink })).toBeVisible();
}

test('Mixology tasting cards, live counts and synchronized awards survive an edit and reopen', async ({
  adminPage: host, page: guest, voterPage: tv, voter1Page, voter2Page,
}) => {
  test.setTimeout(120_000);
  const slug = 'mix-night-' + Date.now();
  await host.goto('/admin/contest-setup');
  await host.getByLabel('Contest Name').fill('The Midnight Social');
  await host.getByLabel('URL Slug').fill(slug);
  await host.getByLabel('Contest Template').selectOption({ label: 'Mixology' });
  await host.getByRole('radio', { name: /^Simultaneous/ }).check();
  await host.getByRole('checkbox', { name: 'Prompted advance' }).check();
  await expect(host.locator('.bakery-judging-card .mix-icon')).toHaveCount(5);
  await host.getByRole('button', { name: 'Create Contest', exact: true }).click();
  const link = host.getByRole('link', { name: 'Open contest', exact: true });
  await expect(link).toBeVisible();
  const url = (await link.getAttribute('href'))!;
  await tv.goto(url + '/display');
  await tv.getByRole('button', { name: 'Pause effects' }).click();
  await tv.getByRole('button', { name: 'Show QR' }).click();
  const qr = tv.getByRole('dialog', { name: 'Join the tasting' });
  await expect(qr.locator('svg > title')).toHaveText('Scan to join this contest');
  await guest.setViewportSize({ width: 375, height: 812 });
  await guest.emulateMedia({ reducedMotion: 'reduce' });
  await guest.goto('/contest/' + slug);
  await guest.getByLabel('Your name').fill('River');
  await guest.getByRole('button', { name: 'Join contest' }).click();
  await expect(guest.getByRole('heading', { name: 'On the menu' })).toBeVisible();
  await enterDrink(voter1Page, url, 'Coral Sunset');
  await enterDrink(voter2Page, url, 'Basil Fizz');
  await expect(qr).toBeVisible();
  await host.getByRole('button', { name: 'Open judging', exact: true }).click();
  await expect(qr).toBeHidden();
  await tv.getByRole('button', { name: 'Resume effects' }).click();
  const total = tv.getByRole('progressbar', { name: 'Tasting cards received' });
  await taste(guest, 'Basil Fizz');
  await expect(total).toHaveAttribute('value', '1');
  await expect(tv.getByRole('listitem').first()).toContainText('Basil Fizz');
  await expect(guest.getByText('1 of 2 scored')).toBeVisible();
  await taste(guest, 'Basil Fizz', true);
  await expect(total).toHaveAttribute('value', '1');
  await taste(guest, 'Coral Sunset');
  await expect(total).toHaveAttribute('value', '2');
  await expect(guest.getByText('2 of 2 scored')).toBeVisible();
  await expect(tv.getByText(/avg|champion/i)).toHaveCount(0);
  await host.getByRole('button', { name: 'Close judging and start awards' }).click();
  for (const page of [tv, guest]) {
    await expect(page.getByText('Raise your glasses!')).toBeVisible();
    await expect(page.getByText('Coral Sunset')).toHaveCount(0);
  }
  const next = host.getByRole('button', { name: 'Next', exact: true });
  await next.click();
  await expect(tv.getByRole('heading', { name: 'Aroma' })).toBeVisible();
  await expect(tv.getByText('Coral Sunset')).toHaveCount(0);
  await next.click();
  await expect(tv.getByText('Coral Sunset')).toBeVisible();
  await expect(guest.getByText('Coral Sunset')).toBeVisible();
  await host.getByRole('button', { name: 'Reopen judging' }).click();
  await expect(guest.getByText('2 of 2 scored')).toBeVisible();
  const prompted = host.getByRole('checkbox', { name: 'Prompted advance' });
  await prompted.click();
  await expect(prompted).not.toBeChecked();
  await host.getByRole('button', { name: 'Close judging and reveal results' }).click();
  await expect(tv.getByRole('button', { name: 'Replay awards' })).toBeVisible({ timeout: 22_000 });
  const podium = tv.getByRole('region', { name: 'Overall top three' });
  await expect(podium.getByRole('listitem').first()).toContainText('Coral Sunset');
  await expect(podium.getByText('9.0 avg')).toBeVisible();
  for (const page of [guest, tv]) {
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
});
