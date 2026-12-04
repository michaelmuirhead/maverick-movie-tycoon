import assert from 'node:assert/strict'
import { applyCommand, newCareer, talentAvailable, validateSave } from '../src/sim/index.ts'
import { baseUrl, openTestBrowser } from './browser.mjs'

let career = newCareer({ seed: 42, studioName: 'Marquee Pictures', difficulty: 'Sandbox' })
function act(command) {
  const result = applyCommand(career, command)
  assert.ok(result.ok, result.message)
  career = result.state
}
const advance = () => act({ type: 'ADVANCE_WEEK' })
function prepareFilm(scriptId, budget) {
  act({ type: 'CREATE_PROJECT', scriptId, budget })
  const { id: projectId } = career.projects.at(-1)
  act({ type: 'DEVELOP', projectId })
  for (const role of ['Writer', 'Director', 'Actor']) {
    const talent = career.talent
      .filter((t) => t.role === role && talentAvailable(career, t))
      .sort((a, b) => a.fee - b.fee)[0]
    act({ type: 'CAST', projectId, talentId: talent.id })
  }
  act({ type: 'BOOK_STAGE', projectId })
  for (let i = 0; i < 4; i++) advance()
  act({ type: 'GREENLIGHT', projectId })
  act({ type: 'CAMPAIGN', projectId, campaign: 'Grassroots' })
  while (career.projects.at(-1).phase !== 'Ready') advance()
  return projectId
}

const first = prepareFilm('harbor-point', 500_000_000)
const second = prepareFilm('black-ridge', 6_000_000_000)
act({ type: 'SCHEDULE', projectId: first, week: career.weekIndex + 1 })
act({ type: 'SCHEDULE', projectId: second, week: career.weekIndex + 5 })
for (let i = 0; i < 5; i++) advance()
assert.ok(validateSave(career))

const { browser, page } = await openTestBrowser()
try {
  await page.goto(baseUrl)
  await page.getByRole('button', { name: 'Settings', exact: true }).click()
  await page.getByLabel('Import career file').setInputFiles({
    name: 'marquee.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(career)),
  })
  await page.getByRole('button', { name: 'Import career', exact: true }).click()
  const tracker = page.getByRole('region', { name: 'Box office tracker' })
  const picker = tracker.getByLabel('Film in theaters')
  async function checkFilm(id) {
    const film = career.projects.find((p) => p.id === id)
    const lastWeek = film.boxOffice.at(-1)
    const production = -career.journal
      .filter(
        (row) =>
          row.projectId === id &&
          ['Development', 'Talent', 'Stage', 'Production', 'Termination'].includes(row.category),
      )
      .reduce((sum, row) => sum + row.amount, 0)
    const net = film.receipts - film.spent
    const stats = await tracker
      .locator('dl > div')
      .evaluateAll((rows) =>
        Object.fromEntries(
          rows.map((row) => [row.querySelector('dt').textContent, Number(row.querySelector('data').value)]),
        ),
      )
    assert.deepEqual(stats, {
      'Production cost': production,
      'Worldwide gross': film.gross,
      'Studio receipts': film.receipts,
      [net < 0 ? 'Net loss' : net > 0 ? 'Net profit' : 'Break-even']: net,
    })
    assert.ok(lastWeek.domestic + lastWeek.international > 0)
    await tracker.getByText('Box office · Week ' + film.boxOffice.length, { exact: true }).waitFor()
  }
  await picker.waitFor()
  assert.equal(await picker.inputValue(), second)
  await checkFilm(second)
  await picker.selectOption(first)
  await checkFilm(first)
  await page.getByRole('link', { name: 'Market', exact: true }).click()
  await page.getByRole('heading', { name: 'Market intelligence', exact: true }).waitFor()
  assert.equal(await picker.inputValue(), first)
  await page.setViewportSize({ width: 390, height: 844 })
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight))
  await page.waitForFunction(
    () =>
      window.scrollY > 65 && Math.abs(document.querySelector('.box-watch').getBoundingClientRect().top) < 2,
  )
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false)
  await page.setViewportSize({ width: 1024, height: 768 })
  const turn = async () => {
    advance()
    await page.getByRole('button', { name: 'Advance week', exact: true }).click()
    await page.locator('footer').getByText('Saved locally').waitFor()
  }
  while (career.projects[0].phase === 'Released') await turn()
  assert.equal(career.projects[1].phase, 'Released')
  await tracker.getByRole('heading', { name: 'Black Ridge', exact: true }).waitFor()
  await checkFilm(second)
  while (career.projects[1].phase === 'Released') await turn()
  await tracker.waitFor({ state: 'detached' })
  console.log(
    'Passed simultaneous theatrical runs, weekly totals, exact film accounting, sticky phone layout and run closures.',
  )
} finally {
  await browser.close()
}
