import type { Page } from '@playwright/test';
import { test, expect } from '../fixtures/auth';
import { categories, createBirthdayParty, joinGuests } from '../fixtures/gingerbreadParty';

async function nameBuild(page: Page, name: string) {
  await page.getByLabel('Build name').fill(name);
  await page.getByRole('button', { name: 'Submit', exact: true }).click();
  await expect(page.getByText('Saved!', { exact: true })).toBeVisible();
}

async function score(page: Page, name: string, points: number[], edit = false) {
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

test('eight bakers, a voter, a voter who enters later, and a mid-game arrival see the same awards', async ({
  adminPage: host, browser, page: tv,
}, info) => {
  test.setTimeout(240_000);
  const party = await createBirthdayParty(host, 0, 'simultaneous');
  const guests = await joinGuests(browser, party, 10, 8);
  const bakers = guests.slice(0, 8);
  const voter = guests[8].page;
  const entrant = guests[9].page;
  const late = await browser.newPage({ viewport: { width: 375, height: 812 } });
  try {
    await tv.setViewportSize({ width: 1280, height: 720 });
    await tv.goto(`${party.href}/display`);
    await tv.getByLabel('Name for this screen').fill('Kitchen TV');
    await tv.getByRole('button', { name: 'Start display' }).click();
    await expect(tv.getByRole('button', { name: 'Mute sounds' })).toBeVisible();
    await Promise.all(bakers.map(({ page, house }) => nameBuild(page, house)));
    await host.getByRole('button', { name: 'Open judging', exact: true }).click();
    const low = [1, 1, 1, 1];
    const scores = [[9, 9, 9, 10], [8, 10, 8, 8], [7, 7, 10, 7], [6, 6, 6, 10]];
    await Promise.all(bakers.map(({ house }, i) => score(bakers[(i + 1) % 8].page, house, scores[i] ?? low)));
    await expect(tv.getByText(/8 scorecards saved/)).toBeVisible();
    // Keep the overall average unchanged but move the Story & Theme award to the fourth build.
    await score(bakers[1].page, bakers[0].house, [10, 9, 9, 9], true);
    await expect(tv.getByRole('region', { name: 'Category winners' })).toHaveCount(0);

    await test.step('A guest can stay a voter', async () => {
      await score(voter, bakers[5].house, low);
      await expect(host.getByRole('button', { name: /Baker 9 voter/ })).toContainText('1 of 8 scored');
      await expect(voter.getByRole('button', { name: 'Be a Baker' })).toBeVisible();
      await expect(voter.getByLabel('Build name')).toHaveCount(0);
    });

    await test.step('A voter enters a build and keeps their previous score', async () => {
      await score(entrant, bakers[6].house, low);
      await entrant.getByRole('button', { name: 'Be a Baker' }).click();
      await nameBuild(entrant, 'Cookie Rocket');
      await entrant.reload();
      await expect(entrant.getByText('1 of 9 scored')).toBeVisible();
      await expect(host.getByRole('button', { name: /Baker 10 competitor/ })).toHaveCount(1);
      await entrant.getByRole('button', { name: `Edit score for ${bakers[6].house}` }).click();
      await expect(entrant.getByRole('slider', { name: 'Story & Theme' })).toHaveValue('1');
      await entrant.getByRole('button', { name: 'Close', exact: true }).click();
      await expect(tv.getByText('Cookie Rocket', { exact: true })).toBeVisible();
    });

    await test.step('A new guest joins while judging is underway and enters a build', async () => {
      await late.goto(party.href);
      await late.getByLabel('Your name').fill('Late arrival');
      await late.getByRole('button', { name: 'Join party' }).click();
      await late.getByRole('button', { name: 'Be a Baker' }).click();
      await nameBuild(late, 'Sugar Sailboat');
      await score(late, 'Cookie Rocket', low);
      await score(voter, 'Sugar Sailboat', low);
      await expect(tv.getByText(/10 Builds · 12 scorecards saved/)).toBeVisible();
      await expect(host.getByRole('button', { name: /Baker 9 voter/ })).toContainText('2 of 10 scored');
      await expect(host.getByRole('heading', { name: 'Participants (11)' })).toBeVisible();
    });

    await host.getByRole('button', { name: 'Close judging and reveal results' }).click();
    const prizes = tv.getByRole('region', { name: 'Category winners' });
    const podium = tv.getByRole('region', { name: 'Overall top three' });
    await expect(prizes).toBeVisible();
    await tv.getByRole('button', { name: 'Pause reveal' }).click();
    await expect(podium).toHaveCount(0);
    await tv.getByRole('button', { name: 'Resume reveal' }).click();
    for (const [i, category] of categories.entries()) {
      const winner = prizes.getByRole('listitem').filter({ hasText: category });
      await expect(winner).toContainText(bakers[i].house);
      await expect(winner.locator('strong')).toHaveCount(1);
    }
    await expect(podium).toHaveCount(0);
    await tv.screenshot({ path: info.outputPath('category-winners.png'), animations: 'disabled' });
    await expect(podium.getByText('Third place')).toBeVisible();
    await expect(podium.getByText('Overall champion')).toHaveCount(0);
    await expect(podium.getByText('Second place')).toBeVisible();
    await expect(podium.getByText('Overall champion')).toBeVisible();
    await expect(podium.getByRole('listitem')).toHaveCount(3);
    await expect(podium.locator('strong')).toHaveText(bakers.slice(0, 3).map(({ house }) => house));
    await expect(tv.getByText('Sugar Sailboat')).toHaveCount(0);
    const replay = tv.getByRole('button', { name: 'Replay awards' });
    await expect(replay).toBeInViewport({ ratio: 1 });
    await tv.screenshot({ path: info.outputPath('overall-podium.png'), animations: 'disabled' });
    const guestAwards = voter.getByRole('region', { name: 'Gingerbread awards' });
    await expect(guestAwards.locator('strong')).toHaveText(await tv.locator('.bakery-awards strong').allTextContents());
    await expect(voter.getByRole('button', { name: 'Be a Baker' })).toHaveCount(0);
    await expect(voter.getByText('Sugar Sailboat')).toHaveCount(0);
    await voter.evaluate(() => window.scrollTo(0, 0));
    await voter.screenshot({ path: info.outputPath('mobile-awards.png'), fullPage: true, animations: 'disabled' });
    await replay.click();
    await expect(podium).toHaveCount(0);
    await expect(prizes.locator('strong')).toHaveCount(1);
  } finally {
    await Promise.all([...guests.map(({ page }) => page.context().close()), late.close()]);
  }
});
