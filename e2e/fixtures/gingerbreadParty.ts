import { expect, type Browser, type Page } from '@playwright/test';
import type { Matchup, ScoringMode } from '@/contest/contexts/contest/contestTypes';

export const categories = ['Cookie Construction', 'Icing Artistry', 'Candy Creativity', 'Story & Theme'];
const houses = ['Teacup Cottage', 'Peppermint Post', 'Cinnamon Mill', 'Snowdrop Inn', 'Sugar Chalet',
  'Gumdrop Hall', 'Clove Cottage', 'Maple Manor', 'Toffee Tower', 'Marzipan Mill'];

export interface PartyGuest { page: Page; name: string; house: string; contestantId?: string }

export async function createBirthdayParty(host: Page, roundCount: number, scoringMode: ScoringMode = 'bracketed', prompted = false) {
  await host.goto('/admin/contest-setup');
  await host.getByLabel('Contest Name').fill('The Gingerbread Jubilee');
  await host.getByLabel('URL Slug').fill(`jubilee-${Date.now()}`);
  await host.getByLabel('Contest Template').selectOption({ label: 'Gingerbread Birthday' });
  if (scoringMode === 'simultaneous') await host.getByRole('radio', { name: /^Simultaneous/ }).check();
  const option = host.getByRole('checkbox', { name: 'Prompted advance' });
  await expect(option).not.toBeChecked();
  if (prompted) await option.check();
  for (const category of categories) await expect(host.getByText(category, { exact: true })).toBeVisible();
  await expect(host.getByText('How clear is the concept, and how fully did they commit to it?')).toBeVisible();
  await expect(host.locator('.bakery-judging-card svg')).toHaveCount(4);
  const created = host.waitForResponse(r => r.url().endsWith('/api/contest/contests') && r.request().method() === 'POST');
  await host.getByRole('button', { name: 'Create Contest', exact: true }).click();
  const { id } = await (await created).json();
  const party = host.getByRole('link', { name: 'Open birthday party' });
  await expect(party).toBeVisible();
  await expect(party).toHaveAttribute('href', `/contest/${id}`);
  const partyUrl = new URL((await party.getAttribute('href'))!, host.url());
  for (let n = 1; n <= roundCount; n++) {
    await host.getByRole('button', { name: 'Add round' }).click();
    await expect(host.getByRole('button', { name: new RegExp(`^Round ${n}\\b`) })).toBeVisible();
  }
  return partyUrl;
}

export async function joinGuests(browser: Browser, party: URL, count: number, bakerCount: number) {
  const guests = await Promise.all(Array.from({ length: count }, async (_, index): Promise<PartyGuest> => {
    const context = await browser.newContext({
      viewport: index % 2 ? { width: 1280, height: 800 } : { width: 375, height: 812 },
      reducedMotion: index === 0 ? 'reduce' : 'no-preference',
    });
    const page = await context.newPage();
    const name = `Baker ${index + 1}`;
    await page.goto(party.href, { waitUntil: 'domcontentloaded' });
    await page.getByLabel('Your name').fill(name);
    await page.getByRole('button', { name: 'Join party' }).click();
    await expect(page.getByRole('button', { name: 'Be a Baker' })).toBeVisible();
    return { page, name, house: houses[index] };
  }));
  // All the register requests start together, including in odd-sized fields.
  await Promise.all(guests.slice(0, bakerCount).map(async (guest) => {
    const response = guest.page.waitForResponse((r) => r.url().endsWith('/register') && r.request().method() === 'POST');
    await guest.page.getByRole('button', { name: 'Be a Baker' }).click();
    const result = await response;
    expect(result.ok()).toBeTruthy();
    guest.contestantId = (await result.json()).contestantId;
    await expect(guest.page.getByText('You are a Baker')).toBeVisible();
  }));
  await expect(guests[0].page.locator('.contest-entry-row')).toHaveCount(bakerCount);
  return guests;
}

export async function seedBirthdayRound(host: Page, n: number): Promise<Matchup[]> {
  await host.getByRole('button', { name: new RegExp(`^Round ${n}\\b`) }).click();
  const response = host.waitForResponse((r) => r.url().endsWith('/seed') && r.request().method() === 'POST');
  await host.getByRole('button', { name: 'Seed round', exact: true }).click();
  const result = await response;
  expect(result.ok(), await result.text()).toBeTruthy();
  const { matchups } = await result.json() as { matchups: Matchup[] };
  return matchups.sort((a, b) => a.slotIndex - b.slotIndex);
}

export async function nameHouses(guests: PartyGuest[], matchups: Matchup[]) {
  await Promise.all(matchups.filter((m) => m.entries.length === 2).flatMap((matchup) => matchup.entries.map(async (entry) => {
    const baker = guests.find((guest) => guest.contestantId === entry.contestantId)!;
    const input = baker.page.getByLabel('Build name');
    if (entry.name) {
      await expect(input).toHaveValue(baker.house);
    } else {
      await input.fill(baker.house);
      await baker.page.getByRole('button', { name: 'Submit', exact: true }).click();
      await expect(baker.page.getByText('Saved!', { exact: true })).toBeVisible();
    }
  })));
}
