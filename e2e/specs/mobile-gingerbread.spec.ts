import { test, expect, type Page } from '@playwright/test';
import { createContest } from '../fixtures/createContest';
import { gingerbreadBirthday } from '../../src/features/contest/lib/domain/gingerbreadBirthday';
import { categories } from '../fixtures/gingerbreadParty';

test.use({ contextOptions: { reducedMotion: 'reduce' }, storageState: { cookies: [], origins: [] } });

async function expectFits(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
}

test('a phone guest joins by slug, scores with the keyboard, and returns from the live display', async ({ page }) => {
  const slug = `mobile-birthday-${Date.now()}`;
  const { contestId } = await createContest({
    slug, name: 'The Gingerbread Jubilee', config: gingerbreadBirthday,
    matchups: [{ entryNames: ['Candlewick Cottage', 'The Gumdrop Observatory'], phase: 'shake' }],
  });
  await page.goto(`/contest/${slug}`);
  expect(await page.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches)).toBe(true);
  // A phone can deny clipboard access. The host should still receive a selectable, working invitation.
  await page.evaluate(() => Object.defineProperty(navigator, 'clipboard', { configurable: true, value: undefined }));
  await page.getByRole('button', { name: 'Copy party link' }).click();
  await expect(page.getByRole('textbox', { name: 'Party link' })).toHaveValue(new URL(`/contest/${contestId}`, page.url()).href);
  await page.getByLabel('Your name').fill('   ');
  await page.getByRole('button', { name: 'Join party' }).click();
  await expect(page.getByRole('alert').filter({ hasText: 'Enter a name' })).toBeVisible();
  await page.getByLabel('Your name').fill('Birthday guest');
  await page.getByRole('button', { name: 'Join party' }).click();
  await expect(page.getByRole('button', { name: /^Vote matchup/ })).toBeVisible();
  await page.getByText('Judging guide', { exact: false }).click();
  for (const category of categories) await expect(page.getByText(category, { exact: true })).toBeVisible();
  await expectFits(page);

  await page.getByRole('button', { name: /^Vote matchup/ }).click();
  const dialog = page.getByRole('dialog', { name: 'Score builds' });
  await expect(dialog.getByRole('slider')).toHaveCount(4);
  const first = dialog.getByRole('slider', { name: 'Cookie Construction' });
  await first.press('End');
  await expect(first).toHaveValue('10');
  await expect(first).toHaveAccessibleDescription(/how well the build stands/);
  await expect(dialog.getByRole('slider', { name: 'Story & Theme' })).toHaveAccessibleDescription(
    'How clear is the concept, and how fully did they commit to it?',
  );
  await expect(dialog.locator('.bakery-stamp')).toHaveCount(4);
  const audioAvailable = await page.evaluate(() => typeof window.AudioContext === 'function');
  const mute = dialog.getByRole('button', { name: 'Mute sounds' });
  const enable = dialog.getByRole('button', { name: 'Enable sounds' });
  if (audioAvailable) await mute.click();
  else await expect(dialog.locator('.bakery-sound')).toHaveCount(0);
  await expect(dialog.getByText('Candlewick Cottage', { exact: true })).toBeVisible();
  await dialog.getByRole('button', { name: 'Next entry' }).click();
  await dialog.getByRole('slider', { name: 'Icing Artistry' }).press('Home');
  if (audioAvailable) await expect(enable).toBeVisible();
  await dialog.getByRole('button', { name: 'Submit scores' }).click();
  await expect(dialog).toBeHidden({ timeout: 20_000 });
  await page.reload();
  await page.getByText('Change vote', { exact: true }).click();
  await expect(first).toHaveValue('10');
  if (audioAvailable) {
    await first.press('ArrowLeft');
    await enable.click();
    await expect(mute).toBeVisible();
  }
  await dialog.getByRole('button', { name: 'Next entry' }).click();
  await expect(dialog.getByRole('slider', { name: 'Icing Artistry' })).toHaveValue('0');
  await dialog.getByRole('button', { name: 'Close' }).click();

  await page.getByRole('link', { name: 'Display mode' }).click();
  await expect(page).toHaveURL(new RegExp(`/contest/${contestId}/display$`));
  await expect(page.getByText(/Judgement time/)).toBeVisible();
  await expect(page.locator('.sugar-snow')).toBeHidden();
  await expect(page.locator('.contest-display__icon-rain')).toBeHidden();
  await expectFits(page);
  await page.getByRole('link', { name: /On Air/ }).click();
  await expect(page.getByText('Change vote', { exact: true })).toBeVisible();
});
