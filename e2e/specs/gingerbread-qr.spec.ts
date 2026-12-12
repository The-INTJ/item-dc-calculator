import type { Page } from '@playwright/test';
import { expect, test } from '../fixtures/auth';
import { createBirthdayParty } from '../fixtures/gingerbreadParty';

const invitation = '/contests?join=gingerbread';

async function scan(page: Page, party: URL) {
  await page.goto(invitation);
  // A single party opens directly. Other workers may also be hosting parties.
  if (new URL(page.url()).pathname === '/contests') {
    await page.locator(`.jury-choices a[href="${party.pathname}"]`).click();
  }
  await expect(page).toHaveURL(party.href);
}

test('one invitation reaches a replacement party and a fresh guest can join by name', async ({
  page: phone, adminPage: host, voterPage: tv,
}, info) => {
  test.setTimeout(120_000);
  await phone.setViewportSize({ width: 375, height: 812 });
  const party = await createBirthdayParty(host, 0, 'simultaneous');
  await tv.setViewportSize({ width: 1280, height: 720 });
  await tv.goto(party.href + '/display');
  const show = tv.getByRole('button', { name: 'Show QR' });
  const poster = tv.getByRole('dialog', { name: 'Join the gingerbread jury' });
  await show.click();
  await expect(poster.getByRole('img', { name: /Scan to open/ })).toBeInViewport({ ratio: 1 });
  await tv.screenshot({ path: info.outputPath('tv-qr.png') });
  await tv.keyboard.press('Escape');
  await expect(poster).toBeHidden();
  await show.click();

  await scan(phone, party);
  await phone.getByLabel('Your name').fill('Cookie Inspector');
  await phone.getByRole('button', { name: 'Join party' }).click();
  await phone.getByRole('button', { name: 'Be a Baker' }).click();
  await expect(phone.getByRole('group', { name: 'Build status' })).toBeVisible();
  await host.getByRole('button', { name: 'Open judging', exact: true }).click();
  await expect(poster).toBeHidden();
  await show.click();
  await poster.getByRole('button', { name: 'Close QR code' }).click();
  await expect(tv.getByText('Judging open', { exact: true })).toBeVisible();
  await host.getByRole('button', { name: 'Close judging and reveal results' }).click();
  await expect(host.getByRole('button', { name: 'Reopen judging' })).toBeVisible();

  const replacement = await createBirthdayParty(host, 0, 'simultaneous');
  await scan(phone, replacement);
  await expect(phone.getByRole('button', { name: 'Be a Baker' })).toBeVisible();
  await expect(phone.getByLabel('Your name')).toHaveCount(0);

  const other = await createBirthdayParty(host, 0);
  await phone.goto(invitation);
  await expect(phone.getByRole('heading', { name: 'Pick your gingerbread party' })).toBeVisible();
  const links = phone.locator('.jury-choices a');
  await expect(links.and(phone.locator(`a[href="${party.pathname}"]`))).toBeHidden();
  await expect(links.and(phone.locator(`a[href="${other.pathname}"]`))).toBeVisible();
  await phone.screenshot({ path: info.outputPath('party-picker.png') });
  await phone.locator(`.jury-choices a[href="${replacement.pathname}"]`).click();
  await expect(phone).toHaveURL(replacement.href);
});
