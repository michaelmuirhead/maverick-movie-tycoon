import assert from 'node:assert/strict'
import { baseUrl, exportedCareer, openTestBrowser } from './browser.mjs'

const { browser, page } = await openTestBrowser()
try {
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  const button = (name) => page.getByRole('button', { name, exact: true })
  const confirm = () => page.locator('dialog[open] .project-btn.primary').click()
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
  await button('Develop Harbor Point').click()
  await button('Continue').click()
  await button('Continue').click()
  await button('Create draft').click()
  await button('Start development').click()
  await confirm()
  await button('Casting').click()
  for (const role of ['Writer', 'Director', 'Lead actor']) {
    await button(role).click()
    await page
      .getByRole('button', { name: /^Sign .+ for/ })
      .first()
      .click()
    await confirm()
  }
  await button('Production').click()
  await page.getByRole('button', { name: /^Reserve stage/ }).click()
  await confirm()
  await advance(4)
  await button('Overview').click()
  await button('Greenlight film').click()
  await confirm()
  await advance(20)
  await button('Marketing').click()
  await page.getByRole('button', { name: /^Fund campaign ·/ }).click()
  await confirm()
  await page.getByLabel('Weeks from now').fill('1')
  await button('Schedule release').click()
  await confirm()
  await page.getByRole('link', { name: 'Studio', exact: true }).click()
  await page.getByRole('button', { name: /Harbor Point Screen Test Pictures · Theatrical opening/ }).waitFor()
  await page.getByRole('button', { name: /Harbor Point Ready/ }).click()
  await advance(1)
  await button('Overview').click()
  await page.getByText('Opening weekend', { exact: true }).waitFor()
  await page.locator('footer').getByText('Saved locally').waitFor()
  await page.reload()
  await page.getByText('Opening weekend', { exact: true }).waitFor()
  await advance(16)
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
