import assert from 'node:assert/strict'
import { baseUrl, exportedCareer, openTestBrowser } from './browser.mjs'

const { browser, page } = await openTestBrowser()
try {
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  const button = (name) => page.getByRole('button', { name, exact: true })
  const confirm = () => page.locator('dialog[open] .primary').click()
  const home = () => page.getByRole('link', { name: 'Studio', exact: true }).click()
  const tracker = page.getByRole('region', { name: 'Box office tracker' })
  const banner = page
    .getByRole('region', { name: 'Studio headquarters' })
    .getByRole('region', { name: 'Active productions' })
  const harbor = banner
    .getByRole('listitem')
    .filter({ has: page.getByRole('button', { name: /Harbor Point .*complete/ }) })
  const advance = async (count) => {
    for (let i = 0; i < count; i++) await button('Advance week').click()
  }
  await page.goto(baseUrl)
  await button('Settings').click()
  await button('New career').click()
  await page.getByLabel('Studio name').fill('Screen Test Pictures')
  await page.getByLabel('World seed').fill('42')
  await button('Start career').click()
  await page.getByRole('heading', { name: 'Screen Test Pictures', exact: true }).waitFor()
  await banner.getByText('No films in production yet').waitFor()
  assert.equal(await tracker.count(), 0)
  await button('Develop Harbor Point').click()
  await button('Continue').click()
  await button('Continue').click()
  await button('Create draft').click()
  await home()
  await harbor.getByRole('button', { name: 'Start development' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Cancel' }).click()
  await harbor.getByRole('button', { name: 'Start development' }).click()
  await confirm()
  await harbor.getByRole('button', { name: 'Cast a writer' }).click()
  for (const role of ['Writer', 'Director', 'Lead actor']) {
    await button(role).click()
    await page
      .getByRole('button', { name: /^Sign .+ for/ })
      .first()
      .click()
    await confirm()
  }
  await home()
  await button('Develop Black Ridge').click()
  await button('Continue').click()
  await button('Continue').click()
  await button('Create draft').click()
  await home()
  await banner.getByRole('button', { name: 'View Harbor Point', exact: true }).waitFor()
  assert.equal(await banner.getByRole('listitem').count(), 2)
  await page.setViewportSize({ width: 390, height: 844 })
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false)
  await harbor.getByRole('button', { name: 'Advance 1 week' }).click()
  await page.setViewportSize({ width: 1024, height: 768 })
  await advance(3)
  await harbor.getByRole('button', { name: 'Reserve soundstage' }).click()
  await confirm()
  await harbor.getByRole('button', { name: 'Greenlight film' }).click()
  await confirm()
  await advance(20)
  await harbor.getByRole('button', { name: 'Plan campaign' }).click()
  await page.getByRole('button', { name: /^Fund campaign ·/ }).click()
  await confirm()
  await home()
  await harbor.getByRole('button', { name: 'Schedule release' }).click()
  await page.getByLabel('Weeks from now').fill('1')
  await button('Schedule release').click()
  await confirm()
  await home()
  await page.getByRole('button', { name: /Harbor Point Screen Test Pictures · Theatrical opening/ }).waitFor()
  await harbor.getByRole('button', { name: 'Advance 1 week' }).click()
  await harbor.waitFor({ state: 'detached' })
  await tracker.getByRole('heading', { name: 'Harbor Point' }).waitFor()
  await tracker.getByText('Studio receipts', { exact: true }).waitFor()
  await page.getByRole('link', { name: 'Records', exact: true }).click()
  await page
    .getByRole('button', { name: /Harbor Point/ })
    .first()
    .click()
  await page.getByText('Opening weekend', { exact: true }).waitFor()
  await page.locator('footer').getByText('Saved locally').waitFor()
  await page.reload()
  await page.getByText('Opening weekend', { exact: true }).waitFor()
  await tracker.getByText('Worldwide gross', { exact: true }).waitFor()
  await advance(16)
  await tracker.waitFor({ state: 'detached' })
  for (const name of ['Market', 'Talent', 'Facilities', 'Awards', 'Records']) {
    await page.getByRole('link', { name, exact: true }).click()
    await page.getByRole('main').getByRole('heading', { level: 1 }).waitFor()
    assert.equal(
      await page.evaluate(() => document.documentElement.scrollWidth > innerWidth),
      false,
      name + ' overflow',
    )
  }
  await page.getByText('Harbor Point', { exact: true }).first().waitFor()
  await button('Settings').click()
  const career = await exportedCareer(page)
  const film = career.projects[0]
  assert.equal(film.phase, 'Catalog')
  assert.equal(film.releasedAt, 25)
  assert.ok(film.gross > film.receipts && film.receipts > 0 && film.spent > 0)
  assert.ok(career.journal.some((row) => row.category === 'Theatrical' && row.paid))
  assert.deepEqual(errors, [])
  console.log(
    'Passed first-film career, tablet navigation, release report, receipts, reload, export and records.',
  )
} finally {
  await browser.close()
}
