import assert from 'node:assert/strict'
import { baseUrl, exportedCareer, openTestBrowser } from './browser.mjs'

const { browser, context, page } = await openTestBrowser()
const settings = async (tab) => {
  await tab.getByRole('button', { name: 'Settings', exact: true }).click()
  return tab.getByRole('dialog', { name: 'Career settings' })
}
const saved = (tab) => tab.locator('footer').getByText('Saved locally').waitFor()
try {
  await page.goto(baseUrl)
  await saved(page)
  const original = await settings(page)
  const backup = await exportedCareer(page)
  const file = (contents) => ({
    name: 'career.json',
    mimeType: 'application/json',
    buffer: Buffer.from(contents),
  })
  await page.getByLabel('Import career file').setInputFiles(file('invalid json'))
  await original.getByRole('alert').getByText('This file contains invalid JSON.').waitFor()
  await page
    .getByLabel('Import career file')
    .setInputFiles(file(JSON.stringify({ ...backup, schemaVersion: 99 })))
  await original
    .getByRole('alert')
    .getByText(/unsupported/)
    .waitFor()
  const restored = { ...backup, studioName: 'Archive Pictures' }
  await page.getByLabel('Import career file').setInputFiles(file(JSON.stringify(restored)))
  await page.getByLabel('Save slot').selectOption('1')
  await original.getByText(/This will replace Maverick Pictures/).waitFor()
  await original.getByRole('button', { name: 'Back', exact: true }).click()
  assert.deepEqual(await exportedCareer(page), backup)
  await page.getByLabel('Import career file').setInputFiles(file(JSON.stringify(restored)))
  await original.getByRole('button', { name: 'Import career', exact: true }).click()
  await page.getByRole('heading', { name: 'Archive Pictures' }).waitFor()
  await page.reload()
  await page.getByRole('heading', { name: 'Archive Pictures' }).waitFor()
  await settings(page)
  assert.deepEqual(await exportedCareer(page), restored)
  await page.getByRole('button', { name: 'Load career in slot 1' }).click()
  await page.getByRole('heading', { name: 'Maverick Pictures' }).waitFor()
  const stale = await context.newPage()
  await stale.goto(baseUrl)
  await saved(stale)
  await page.getByRole('button', { name: 'Advance week', exact: true }).click()
  await saved(page)
  await page.getByRole('button', { name: 'Advance week', exact: true }).click()
  await saved(page)
  await stale.getByRole('button', { name: 'Advance week', exact: true }).click()
  await stale.getByRole('button', { name: /Save needs attention.*Another tab/ }).waitFor()
  await stale.reload()
  await saved(stale)
  await settings(stale)
  const latest = await exportedCareer(stale)
  assert.equal(latest.weekIndex, 2)
  assert.equal(latest.seed, backup.seed)
  // Simulate corruption of only the latest stored snapshot. The older snapshot stays intact.
  await page.evaluate(
    () =>
      new Promise((resolve, reject) => {
        const request = indexedDB.open('maverick-studios', 1)
        request.onerror = () => reject(request.error)
        request.onsuccess = () => {
          const db = request.result
          const transaction = db.transaction('careers', 'readwrite')
          const store = transaction.objectStore('careers')
          const load = store.get(1)
          load.onsuccess = () => {
            const record = load.result
            record.state.cash += 1
            store.put(record)
          }
          transaction.oncomplete = () => {
            db.close()
            resolve()
          }
          transaction.onabort = () => {
            db.close()
            reject(transaction.error)
          }
        }
      }),
  )
  await page.reload()
  await page.getByRole('status').getByText('Recovered the previous saved week.').waitFor()
  await settings(page)
  const recovered = await exportedCareer(page)
  assert.equal(recovered.weekIndex, 1)
  assert.equal(recovered.seed, backup.seed)
  console.log(
    'Passed invalid import, replacement cancellation, slot import/switch, reload, stale-tab protection and recovery of the previous snapshot.',
  )
} finally {
  await browser.close()
}
