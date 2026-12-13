import { test, expect } from '../fixtures/auth';
import { createBirthdayParty, joinGuests, type PartyGuest } from '../fixtures/gingerbreadParty';
import { nameBuild, score } from '../fixtures/gingerbreadBallot';
import type { Matchup } from '@/contest/contexts/contest/contestTypes';

async function joinTeam({ page }: PartyGuest, owner: PartyGuest) {
  await page.getByText('Helped bake? Join a team').click();
  await page.getByLabel('Choose your team').selectOption(owner.contestantId!);
  await page.getByRole('button', { name: 'Join team', exact: true }).click();
  await expect(page.getByText(`On ${owner.name}’s team`)).toBeVisible();
  await expect(page.getByRole('button', { name: 'Be a Baker' })).toHaveCount(0);
}

test('ten guests, two teammates, a late team change and a baker who leaves without voting', async ({
  adminPage: host, browser, voterPage: tv,
}, info) => {
  test.setTimeout(180_000);
  const party = await createBirthdayParty(host, 0, 'simultaneous');
  const guests = await joinGuests(browser, party, 10, 5);
  const [first, second, third, , absent, helper, late, judge, partial, last] = guests;
  const progress = tv.getByRole('progressbar', { name: 'Sugar ballots received' });
  async function readBuild(owner: PartyGuest) {
    const response = await host.request.get(`/api/contest/contests/${party.pathname.split('/').pop()}/matchups`);
    expect(response.ok()).toBeTruthy();
    const { matchups } = await response.json() as { matchups: Matchup[] };
    return matchups.flatMap(card => card.entries).find(entry => entry.contestantId === owner.contestantId);
  }

  try {
    await tv.goto(party.href + '/display');
    await Promise.all(guests.slice(0, 5).map(guest => nameBuild(guest.page, guest.house)));
    await joinTeam(helper, first);
    await absent.page.context().close();
    await host.getByRole('button', { name: 'Open judging', exact: true }).click();
    await expect(helper.page.getByText('0 of 4 scored')).toBeVisible();
    await Promise.all([
      score(late.page, first.house, [10, 10, 10, 10]),
      score(judge.page, first.house, [4, 5, 6, 7]),
      score(partial.page, absent.house, [9, 9, 9, 9]),
      score(last.page, third.house, [2, 2, 2, 2]),
      score(helper.page, second.house, [4, 4, 4, 4]),
    ]);
    await partial.page.context().close();
    await score(late.page, second.house, [6, 6, 6, 6]);
    await expect(progress).toHaveAttribute('aria-valuetext', '6 of 44');
    await joinTeam(late, first);
    await expect(progress).toHaveAttribute('aria-valuetext', '5 of 43');
    await expect(tv.getByRole('progressbar', { name: `Ballots for ${first.house}` }))
      .toHaveAttribute('aria-valuetext', '1 of 7');
    expect(await readBuild(first)).toMatchObject({
      voteCount: 1, sumScore: 5.5, categoryTotals: { construction: 4, icing: 5, candy: 6, story: 7 },
    });

    await late.page.reload();
    await expect(late.page.getByText('1 of 4 scored')).toBeVisible();
    await expect(late.page.getByRole('button', { name: `Edit score for ${second.house}` })).toBeVisible();
    for (const guest of [first, helper, late]) {
      const row = guest.page.locator('.judging-table li').filter({ hasText: first.house });
      await expect(row.getByText(/Outside judges only/)).toBeVisible();
      await expect(row.getByRole('button')).toHaveCount(0);
      await expect(row).toContainText('Baker 1 & Baker 6 & Baker 7');
    }
    expect(await late.page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await late.page.screenshot({ path: info.outputPath('teammate.png'), fullPage: true });

    await late.page.getByRole('button', { name: `Edit score for ${second.house}` }).click();
    const ballot = late.page.getByRole('dialog', { name: 'Score this build' });
    await expect(ballot).toBeVisible();
    const participant = host.getByRole('button', { name: /Baker 7 voter/ });
    await expect(participant).toContainText('1 of 4 scored');
    await participant.click();
    await host.getByText('Manage team', { exact: true }).click();
    await host.getByLabel('Team for Baker 7').selectOption(second.contestantId!);
    await host.getByRole('button', { name: 'Save team' }).click();
    await expect(late.page.getByText('On Baker 2’s team')).toBeVisible();
    await expect(ballot).toBeHidden();
    await expect(late.page.getByText('0 of 4 scored')).toBeVisible();
    await expect(late.page.getByRole('button', { name: `Score ${first.house}`, exact: true })).toBeVisible();
    await expect(progress).toHaveAttribute('aria-valuetext', '4 of 43');
    expect(await readBuild(second)).toMatchObject({ voteCount: 1, sumScore: 4 });
    expect(await readBuild(first)).toMatchObject({ voteCount: 1, sumScore: 5.5 });

    await host.getByLabel('Team for Baker 7').selectOption('independent');
    await host.getByRole('button', { name: 'Save team' }).click();
    await expect(late.page.getByText('0 of 5 scored')).toBeVisible();
    await expect(ballot).toBeHidden();
    await expect(late.page.getByRole('button', { name: `Score ${second.house}`, exact: true })).toBeVisible();
    await expect(progress).toHaveAttribute('aria-valuetext', '4 of 44');

    await host.getByRole('button', { name: 'Close judging and reveal results' }).click();
    await expect(host.getByText('Manage team', { exact: true })).toHaveCount(0);
    const podium = tv.getByRole('region', { name: 'Overall top three' });
    await expect(podium.getByRole('listitem').first()).toContainText(absent.house, { timeout: 25_000 });
    await expect(podium.getByRole('listitem').first()).toContainText('9.0 avg');
  } finally {
    await Promise.all(guests.filter(guest => !guest.page.isClosed()).map(guest => guest.page.context().close()));
  }
});
