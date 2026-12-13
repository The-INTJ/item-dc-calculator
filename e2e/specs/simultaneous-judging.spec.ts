import { test, expect } from '../fixtures/auth';
import { categories, createBirthdayParty, joinGuests, type PartyGuest } from '../fixtures/gingerbreadParty';
import type { Matchup } from '@/contest/contexts/contest/contestTypes';

async function submitHouse(guest: PartyGuest, baker: PartyGuest, high: boolean, edit = false) {
  const { page } = guest;
  if (guest === baker) {
    const row = page.locator('.judging-table li').filter({ hasText: baker.house });
    await expect(row.getByText(/Outside judges only/)).toBeVisible();
    await expect(row.getByRole('button')).toHaveCount(0);
    return;
  }
  await page.getByRole('button', { name: `${edit ? 'Edit score for' : 'Score'} ${baker.house}`, exact: true }).click();
  const dialog = page.getByRole('dialog', { name: 'Score this build' });
  for (const label of categories) {
    const slider = dialog.getByRole('slider', { name: label, exact: true });
    if (edit) await expect(slider).toHaveValue('0');
    await slider.press(high ? 'End' : 'Home');
  }
  const saved = page.waitForResponse((r) => r.url().endsWith('/ballot') && r.request().method() === 'POST');
  await dialog.getByRole('button', { name: 'Submit scores' }).click();
  expect((await saved).status()).toBe(200);
  await expect(dialog).toBeHidden();
  await expect(page.getByRole('button', { name: `Edit score for ${baker.house}`, exact: true })).toBeVisible();
}

for (const [people, bakers] of [[8, 4], [9, 9], [10, 10]]) {
  test(`simultaneous judging with ${people} guests and ${bakers} houses`, async ({ adminPage: host, browser, page: tv }, info) => {
    test.setTimeout(8 * 60_000);
    const party = await createBirthdayParty(host, 0, 'simultaneous');
    const open = host.getByRole('button', { name: 'Open judging', exact: true });
    const close = host.getByRole('button', { name: 'Close judging and reveal results' });
    await expect(open).toBeDisabled();
    await tv.goto(`${party.href}/display`);
    await tv.getByLabel('Name for this screen').fill('Party TV');
    await tv.getByRole('button', { name: 'Start display' }).click();
    await expect(tv.getByText('No builds yet. Someone pass the icing.')).toBeVisible();
    const guests = await joinGuests(browser, party, people, bakers);
    const entries = guests.slice(0, bakers);
    try {
      await Promise.all(entries.map(async ({ page, house }) => {
        await page.getByLabel('Build name').fill(house);
        await page.getByRole('button', { name: 'Submit', exact: true }).click();
        await expect(page.getByText('Saved!', { exact: true })).toBeVisible();
      }));
      await open.click();
      await expect(tv.getByText('Judging open', { exact: true })).toBeVisible();
      await expect(tv.getByRole('listitem')).toHaveCount(bakers);
      const last = guests.at(-1)!;
      // The eight-person party converges on each house together. The others rotate independently.
      for (let pass = 0; pass < bakers; pass++) {
        await Promise.all(guests.map((guest, i) => {
          const j = (pass + (people === 8 ? 0 : i)) % bakers;
          return submitHouse(guest, entries[j], j < 2);
        }));
      }
      const eligible = people === bakers ? bakers - 1 : bakers;
      await expect(last.page.getByText(`${eligible} of ${eligible} scored`)).toBeVisible();
      await expect(tv.getByRole('progressbar', { name: 'Sugar ballots received' }))
        .toHaveAttribute('aria-valuetext', `${(people - 1) * bakers} of ${(people - 1) * bakers}`);
      await expect(tv.getByText(/\bavg\b/)).toHaveCount(0);
      await last.page.reload();
      await submitHouse(last, entries[2], true, true);
      const response = await host.request.get(`/api/contest/contests/${party.pathname.split('/').pop()}/matchups`);
      const { matchups } = await response.json() as { matchups: Matchup[] };
      expect(matchups).toHaveLength(bakers);
      for (const [i, baker] of entries.entries()) {
        const card = matchups.find((m) => m.entries[0].contestantId === baker.contestantId)!;
        expect(card.entries).toHaveLength(1);
        expect(card.entries[0]).toMatchObject({ name: baker.house, voteCount: people - 1, sumScore: i < 2 ? 10 * (people - 1) : i === 2 ? 10 : 0 });
      }
      await guests[0].page.getByRole('button', { name: `Edit score for ${entries[1].house}` }).click();
      if (people === 10) {
        await tv.setViewportSize({ width: 1280, height: 720 });
        await tv.screenshot({ path: info.outputPath('judging-table-tv.png') });
        expect(await tv.getByRole('listitem').last().evaluate(el => el.getBoundingClientRect().bottom <= innerHeight)).toBe(true);
        expect(await last.page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      }
      await close.click();
      await expect(guests[0].page.getByRole('button', { name: 'Submit scores' })).toBeDisabled();
      await expect(tv.getByRole('heading', { name: 'Category winners' })).toBeVisible();
      await expect(tv.getByRole('heading', { name: 'Overall top three' })).toHaveCount(0);
      const podium = tv.getByRole('region', { name: 'Overall top three' });
      await expect(podium.getByText('Overall champion')).toBeVisible({ timeout: 22_000 });
      await expect(podium.getByRole('listitem')).toHaveCount(3);
      await expect(podium.getByText('10.0 avg', { exact: true })).toHaveCount(2);
      await expect(podium.getByRole('listitem').last()).toContainText(entries[2].house);
      const order = await podium.getByRole('listitem').allTextContents();
      const phone = last.page.getByRole('region', { name: 'Overall top three' });
      await expect(phone.getByRole('listitem')).toHaveText(order);
      await expect(tv.getByText(entries[3].house, { exact: true })).toHaveCount(0);
      await tv.reload();
      await expect(podium.getByRole('listitem')).toHaveText(order, { timeout: 22_000 });
      if (people === 10) {
        expect(await tv.getByRole('listitem').last().evaluate(el => el.getBoundingClientRect().bottom <= innerHeight)).toBe(true);
        await tv.screenshot({ path: info.outputPath('final-standings-tv.png') });
      }
      await host.getByRole('button', { name: 'Reopen judging' }).click();
      await expect(guests[0].page.getByRole('button', { name: 'Submit scores' })).toBeEnabled();
      await expect(last.page.getByText(`${eligible} of ${eligible} scored`)).toBeVisible();
    } finally {
      await Promise.all(guests.map((guest) => guest.page.context().close()));
    }
  });
}
