import type { Page, TestInfo } from '@playwright/test';
import { test, expect } from '../fixtures/auth';
import { categories, createBirthdayParty, joinGuests, type PartyGuest } from '../fixtures/gingerbreadParty';
import { nameBuild, score } from '../fixtures/gingerbreadBallot';

async function mark(page: Page, label: 'Done' | 'In progress') {
  const choice = page.getByRole('group', { name: 'Build status' }).getByRole('button', { name: label });
  await choice.click();
  await expect(choice).toHaveAttribute('aria-pressed', 'true');
}

async function unfinishedVote(judge: Page, baker: PartyGuest, tv: Page, info: TestInfo) {
  const entry = tv.getByRole('listitem').filter({ hasText: baker.house });
  const row = judge.locator('.judging-table li').filter({ hasText: baker.house });
  await expect(row.getByText('In progress')).toBeVisible();
  await row.getByRole('button', { name: `Score ${baker.house}` }).click();
  const dialog = judge.getByRole('dialog');
  const status = dialog.locator('.bakery-build-badge');
  await expect(status).toHaveText('In progress');
  const first = dialog.getByRole('slider').first();
  await first.press('Home');
  await mark(baker.page, 'Done');
  await expect(entry.getByText('Done')).toBeVisible();
  await expect(status).toHaveText('Done');
  await mark(baker.page, 'In progress');
  await expect(status).toHaveText('In progress');
  await expect(dialog.getByText(/You can still vote/)).toBeVisible();
  await expect(first).toHaveValue('0');
  for (const slider of await dialog.getByRole('slider').all()) await slider.press('Home');
  await judge.screenshot({ path: info.outputPath('unfinished-ballot.png') });
  await dialog.getByRole('button', { name: 'Submit scores' }).click();
  await expect(dialog).toBeHidden();
  await expect(tv.getByRole('listitem').first()).toContainText(baker.house);
  await expect(row.getByRole('button', { name: /Edit score/ })).toBeVisible();
}

async function hostTheAwards(host: Page, tv: Page, judge: Page, bakers: PartyGuest[], info: TestInfo) {
  const remote = host.getByRole('region', { name: 'Award reveal' });
  const screens = [tv, judge].map(page => page.getByRole('region', { name: 'Gingerbread awards' }));
  await host.getByRole('button', { name: 'Close judging and start awards' }).click();
  await expect(remote.getByText('0 of 15 revealed', { exact: true })).toBeVisible();
  for (const screen of screens) {
    await expect(screen.getByText('Gather ’round, bakers!')).toBeVisible();
    await expect(screen.getByText(categories[0])).toHaveCount(0);
    await expect(screen.locator('strong')).toHaveCount(0);
    await expect(screen.getByRole('button', { name: 'Next' })).toHaveCount(0);
  }
  await host.setViewportSize({ width: 375, height: 812 });
  await remote.screenshot({ path: info.outputPath('host-control.png') });
  const announcements = [...categories, 'Third place', 'Second place', 'Overall champion'];
  const winners = [0, 1, 2, 3, 2, 1, 0];
  for (const [i, title] of announcements.entries()) {
    const next = remote.getByRole('button', { name: 'Next', exact: true });
    await next.click();
    for (const screen of screens) {
      await expect(screen.getByRole('heading', { name: title, exact: true })).toBeVisible();
      await expect(screen.locator('strong')).toHaveCount(0);
    }
    if (i === 0) {
      await tv.screenshot({ path: info.outputPath('announcement.png'), animations: 'disabled' });
      await Promise.all([host.reload(), tv.reload(), judge.reload()]);
      await expect(remote.getByText('1 of 15 revealed', { exact: true })).toBeVisible();
      for (const screen of screens) {
        await expect(screen.getByText(title)).toBeVisible();
        await expect(screen.locator('strong')).toHaveCount(0);
      }
    }
    await next.click();
    for (const screen of screens) {
      await expect(screen.locator('strong')).toHaveText(bakers[winners[i]].house);
    }
    if (i === 3) await tv.screenshot({ path: info.outputPath('story-award.png'), animations: 'disabled' });
  }
  await expect(tv.getByRole('region', { name: 'Overall top three' })).toHaveCount(0);
  await tv.screenshot({ path: info.outputPath('champion.png'), animations: 'disabled' });
  await remote.getByRole('button', { name: 'Next', exact: true }).click();
  for (const screen of screens) {
    await expect(screen.getByRole('region', { name: 'Overall top three' }).locator('strong'))
      .toHaveText(bakers.slice(0, 3).map(({ house }) => house));
  }
  await expect(tv.getByRole('listitem')).toHaveCount(7);
  await expect(tv.getByRole('button', { name: 'Replay awards' })).toHaveCount(0);
  await tv.screenshot({ path: info.outputPath('final.png'), animations: 'disabled' });
  await remote.getByRole('button', { name: 'Restart awards' }).click();
  await expect(screens[0].getByText('Gather ’round, bakers!')).toBeVisible();
  await remote.getByRole('button', { name: 'Next', exact: true }).click();
  await host.getByRole('button', { name: 'Reopen judging' }).click();
  await expect(tv.getByText('Judging open', { exact: true })).toBeVisible();
  await host.getByRole('button', { name: 'Close judging and start awards' }).click();
  await expect(screens[0].getByText('Gather ’round, bakers!')).toBeVisible();
}

test('eight builders and a judge see live progress and a host-stepped ceremony', async ({
  adminPage: host, browser, page: tv,
}, info) => {
  test.setTimeout(240_000);
  const party = await createBirthdayParty(host, 0, 'simultaneous', true);
  await expect(host.getByRole('checkbox', { name: 'Prompted advance' })).toBeChecked();
  const guests = await joinGuests(browser, party, 9, 8);
  const bakers = guests.slice(0, 8);
  const judge = guests[8].page;
  try {
    await tv.setViewportSize({ width: 1280, height: 720 });
    await tv.goto(`${party.href}/display`);
    await tv.getByLabel('Name for this screen').fill('Kitchen TV');
    await tv.getByRole('button', { name: 'Start display' }).click();
    await expect(tv.getByText("All your friend's houses (or the lack thereof) are here!")).toBeVisible();
    await expect(tv.getByRole('heading', { name: 'Under construction' })).toBeVisible();
    await expect(tv.getByText('Being constructed')).toHaveCount(8);
    const owner = bakers[0].page;
    await mark(owner, 'Done');
    await Promise.all(bakers.map(({ page, house }) => nameBuild(page, house)));
    await Promise.all(bakers.slice(1, 5).map(({ page }) => mark(page, 'Done')));
    await owner.reload();
    await expect(owner.getByLabel('Build name')).toHaveValue(bakers[0].house);
    await expect(owner.getByRole('button', { name: 'Done' })).toHaveAttribute('aria-pressed', 'true');
    await expect(tv.getByRole('progressbar', { name: 'Builds done' })).toHaveAttribute('aria-valuenow', '5');
    await tv.screenshot({ path: info.outputPath('construction.png'), animations: 'disabled' });
    await host.getByRole('button', { name: 'Open judging', exact: true }).click();
    await expect(tv.locator('s')).toHaveText('Harshly');
    await expect(tv.locator('.sugar-snow')).toBeVisible();
    await expect(tv.locator('.sugar-burst')).toBeVisible();
    await tv.getByRole('button', { name: 'Pause effects' }).click();
    await expect(tv.locator('.sugar-snow')).toBeHidden();
    await tv.getByRole('button', { name: 'Resume effects' }).click();
    await unfinishedVote(judge, bakers[7], tv, info);
    const low = [0, 0, 0, 0];
    const points = [[10, 9, 9, 9], [8, 10, 8, 8], [7, 7, 10, 7], [6, 6, 6, 10]];
    for (let offset = 1; offset <= 5; offset++) {
      await Promise.all(bakers.map(({ house }, i) => i + 1 < offset ? undefined
        : score(bakers[(i + offset) % 8].page, house, points[i] ?? low)));
    }
    const received = tv.getByRole('progressbar', { name: 'Sugar ballots received' });
    await expect(received).toHaveAttribute('aria-valuetext', '31 of 72');
    for (const page of [tv, judge]) {
      const sorted = page.locator('.sugar-board__grid h3, .judging-table li h3');
      await expect(sorted.first()).toHaveText(bakers[7].house);
      await expect(sorted.last()).toHaveText(bakers[0].house);
    }
    await expect(tv.getByText(/\bavg\b/)).toHaveCount(0);
    await expect(tv.getByRole('listitem').last()).toBeInViewport({ ratio: 1 });
    await tv.screenshot({ path: info.outputPath('judging.png') });
    await hostTheAwards(host, tv, judge, bakers, info);
  } finally {
    await Promise.all(guests.map(({ page }) => page.context().close()));
  }
});
