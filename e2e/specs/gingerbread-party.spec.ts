import { test, expect } from '../fixtures/auth';
import { createBirthdayParty, joinGuests, nameHouses, seedBirthdayRound } from '../fixtures/gingerbreadParty';
import { fillBirthdayBallot, submitTogether, verifyTally } from '../fixtures/gingerbreadBallot';

for (const [people, bakers] of [[8, 4], [9, 9], [10, 10]]) {
  test(`birthday party with ${people} guests and ${bakers} bakers crowns the winning house`, async ({
    adminPage: host, browser, page: display,
  }, info) => {
    test.setTimeout(12 * 60_000);
    let hostScoreReads = 0;
    host.on('request', (request) => {
      const url = new URL(request.url());
      if (url.pathname.endsWith('/scores') && url.searchParams.has('entryId')) hostScoreReads++;
    });
    const rounds = Math.ceil(Math.log2(bakers));
    const prompted = people === 8;
    const party = await createBirthdayParty(host, rounds, 'bracketed', prompted);
    const guests = await joinGuests(browser, party, people, bakers);
    try {
      const partyPage = guests[0].page;
      await partyPage.context().grantPermissions(['clipboard-read', 'clipboard-write'], { origin: party.origin });
      await partyPage.bringToFront();
      await partyPage.getByRole('button', { name: 'Copy party link' }).click();
      await expect(partyPage.getByRole('button', { name: 'Link copied' })).toBeVisible();
      expect(await partyPage.evaluate(() => navigator.clipboard.readText())).toBe(party.href);
      await expect(host.getByRole('heading', { name: `Participants (${bakers})` })).toBeVisible();
      await display.goto(`${party.href}/display`);
      await display.getByLabel('Name for this screen').fill('Party TV');
      await display.getByRole('button', { name: 'Start display' }).click();
      await expect(display.getByText(/Under construction/)).toBeVisible();

      let advancing = guests.slice(0, bakers).map((guest) => guest.contestantId!);
      for (let n = 1; n <= rounds; n++) {
        const matchups = await seedBirthdayRound(host, n);
        const ids = matchups.flatMap((matchup) => matchup.entries.map((entry) => entry.contestantId));
        expect([...ids].sort()).toEqual([...advancing].sort());
        expect(matchups).toHaveLength(Math.ceil(advancing.length / 2));
        await nameHouses(guests, matchups);
        if (prompted) {
          const owner = guests.find((guest) => guest.contestantId === matchups[0].entries[0].contestantId)!;
          const done = owner.page.getByRole('group', { name: 'Build status' }).getByRole('button', { name: 'Done' });
          if (n === 1) await done.click();
          await expect(done).toHaveAttribute('aria-pressed', 'true');
        }
        advancing = [];

        for (const matchup of matchups) {
          const slot = matchup.slotIndex + 1;
          const [left, right] = matchup.entries;
          advancing.push(left.contestantId);
          if (!right) {
            expect(matchup.phase).toBe('scored');
            expect(matchup.winnerEntryId).toBe(left.id);
            continue;
          }
          const open = host.getByRole('button', { name: `Mark matchup ${slot} as Judging` });
          await open.click();
          await expect(open).toHaveAttribute('aria-pressed', 'true');
          await expect(display.getByText(/Judgement time/)).toBeVisible();
          await Promise.all(guests.map((guest) => fillBirthdayBallot(guest, matchup)));
          if (prompted && slot === 1) {
            const chips = partyPage.getByRole('dialog').locator('.bakery-build-badge');
            await expect(chips).toHaveText(['Done', 'In progress']);
            await expect(display.locator('.sugar-snow')).toBeVisible();
          }
          if (people === 10 && n === 1 && slot === 1) {
            await guests[0].page.screenshot({ path: info.outputPath('mobile-ballot.png') });
          }
          await submitTogether(guests);
          const scores = await verifyTally(host, party, matchup, people);
          const guestPage = guests[0].page;
          const row = guestPage.getByRole('listitem', { name: new RegExp(`^Matchup ${slot}:`) });
          await expect(row.locator('.contest-rounds__matchup-score')).toHaveText(scores.map(String));

          if (n === 1 && slot === 1) {
            const editor = guests.find((g) => g.contestantId !== left.contestantId && g.contestantId !== right.contestantId)!;
            await editor.page.reload();
            await expect(editor.page.getByText('Change vote', { exact: true })).toBeVisible();
            await fillBirthdayBallot(editor, matchup, true);
            await submitTogether([editor]);
            await verifyTally(host, party, matchup, people, true);
            if (people === 10) {
              await guestPage.screenshot({ path: info.outputPath('mobile-party.png'), fullPage: true });
              await guests[1].page.screenshot({ path: info.outputPath('party.png'), fullPage: true });
              await display.screenshot({ path: info.outputPath('live-display.png') });
            }
          }
          await expect(host.getByRole('combobox', { name: `Winner for matchup ${slot}` })).toHaveValue(left.id);
          await host.getByRole('button', { name: `Mark matchup ${slot} as Awarded` }).click();
          await expect(row.getByRole('button', { name: /^Vote matchup/ })).toHaveCount(0);
        }
      }
      const winner = guests.find((guest) => guest.contestantId === advancing[0])!;
      if (prompted) {
        const remote = host.getByRole('region', { name: 'Award reveal' });
        await expect(display.getByText('Gather ’round, bakers!')).toBeVisible();
        for (let step = 1; step <= 15; step++) {
          await remote.getByRole('button', { name: 'Next', exact: true }).click();
          await expect(remote.getByText(`${step} of 15 revealed`, { exact: true })).toBeVisible();
        }
      }
      await expect(display.getByRole('region', { name: 'Category winners' })).toBeVisible();
      const podium = display.getByRole('region', { name: 'Overall top three' });
      await expect(podium.getByRole('listitem').first()).toContainText(winner.house, { timeout: 22_000 });
      await expect(podium.getByRole('listitem')).toHaveCount(3);
      await expect(host.getByRole('heading', { name: `Participants (${people})` })).toBeVisible();
      await display.reload();
      await expect(podium.getByRole('listitem').first()).toContainText(winner.house, { timeout: 22_000 });
      await info.attach('host-score-reads', { body: String(hostScoreReads), contentType: 'text/plain' });
      expect(hostScoreReads).toBeLessThan(2 * people * (bakers - 1) + 24);
      if (people === 10) {
        expect(await display.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
        await display.screenshot({ path: info.outputPath('birthday-champion.png') });
      }
    } finally {
      await Promise.all(guests.map((guest) => guest.page.context().close()));
    }
  });
}
