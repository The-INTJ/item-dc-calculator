import { expect, type Page } from '@playwright/test';
import type { Matchup } from '@/contest/contexts/contest/contestTypes';
import { categories, type PartyGuest } from './gingerbreadParty';

export async function nameBuild(page: Page, name: string) {
  await page.getByLabel('Build name').fill(name);
  await page.getByRole('button', { name: 'Submit', exact: true }).click();
  await expect(page.getByText('Saved!', { exact: true })).toBeVisible();
}

export async function score(page: Page, name: string, points: number[], edit = false) {
  await page.getByRole('button', { name: `${edit ? 'Edit score for' : 'Score'} ${name}`, exact: true }).click();
  const dialog = page.getByRole('dialog', { name: 'Score this build' });
  for (const [index, label] of categories.entries()) {
    const slider = dialog.getByRole('slider', { name: label, exact: true });
    const value = points[index];
    await slider.press(value > 5 ? 'End' : 'Home');
    const steps = value > 5 ? 10 - value : value;
    for (let n = 0; n < steps; n++) await slider.press(value > 5 ? 'ArrowLeft' : 'ArrowRight');
    await expect(slider).toHaveValue(String(value));
  }
  await dialog.getByRole('button', { name: 'Submit scores' }).click();
  await expect(dialog).toBeHidden();
  await expect(page.getByRole('button', { name: `Edit score for ${name}` })).toBeVisible();
}

/** Fill both scorecards through their labeled sliders, leaving them poised for simultaneous submission. */
export async function fillBirthdayBallot(guest: PartyGuest, matchup: Matchup, revise = false) {
  const { page } = guest;
  await page.getByRole('button', { name: new RegExp(`^Vote matchup ${matchup.slotIndex + 1}:`) }).click();
  const dialog = page.getByRole('dialog', { name: 'Score builds' });
  await expect(dialog).toBeVisible();
  for (const [side, entry] of matchup.entries.entries()) {
    const self = guest.contestantId === entry.contestantId;
    for (const [index, category] of categories.entries()) {
      const slider = dialog.getByRole('slider', { name: category, exact: true });
      if (self) {
        await expect(slider).toBeDisabled();
        await expect(slider).toHaveValue('10');
      } else {
        // Left scores 7.5, right scores 2.5. A revised ballot rates both at 10.
        const high = revise || (side === 0 ? index < 3 : index === 3);
        await slider.press(high ? 'End' : 'Home');
        await expect(slider).toHaveValue(high ? '10' : '0');
      }
    }
    if (side === 0) await dialog.getByRole('button', { name: 'Next entry' }).click();
  }
}

export async function submitTogether(guests: PartyGuest[]) {
  await Promise.all(guests.map(async ({ page }) => {
    const dialog = page.getByRole('dialog');
    const response = page.waitForResponse((r) => r.url().endsWith('/ballot') && r.request().method() === 'POST');
    await dialog.getByRole('button', { name: 'Submit scores' }).click();
    const result = await response;
    expect(result.ok(), await result.text()).toBeTruthy();
    await expect(dialog).toBeHidden({ timeout: 20_000 });
    await expect(page.getByText('Voted', { exact: true }).first()).toBeVisible();
  }));
}

export async function verifyTally(host: Page, party: URL, matchup: Matchup, count: number, revised = false) {
  const response = await host.request.get(`/api/contest/contests/${party.pathname.split('/').pop()}/matchups`);
  expect(response.ok()).toBeTruthy();
  const { matchups } = await response.json() as { matchups: Matchup[] };
  const live = matchups.find((m) => m.id === matchup.id)!;
  const sums = [7.5, 2.5].map((score) => 10 + (count - 1) * score + (revised ? 10 - score : 0));
  expect(live.entries.map((entry) => [entry.voteCount, entry.sumScore])).toEqual(sums.map((sum) => [count, sum]));
  return sums.map((sum) => Math.round(sum / count));
}
