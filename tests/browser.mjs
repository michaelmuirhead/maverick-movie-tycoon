import { existsSync } from 'node:fs'
import { chromium, devices, webkit } from 'playwright-core'

export const baseUrl = process.env.BASE_URL || 'http://127.0.0.1:5173/'
export async function openTestBrowser() {
  const isWebKit = process.env.BROWSER_ENGINE === 'webkit'
  const chromePath =
    process.env.CHROME_PATH ||
    [
      'C:/Program Files/Google/Chrome/Application/chrome.exe',
      'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    ].find(existsSync)
  const browser = isWebKit ? await webkit.launch() : await chromium.launch({ executablePath: chromePath })
  const context = await browser.newContext({
    ...devices['iPad (gen 7) landscape'],
    viewport: { width: 1024, height: 768 },
    deviceScaleFactor: 1,
  })
  const page = await context.newPage()
  page.setDefaultTimeout(12000)
  return { browser, context, page }
}

export async function exportedCareer(page) {
  const downloaded = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Export career', exact: true }).click()
  const stream = await (await downloaded).createReadStream()
  const chunks = []
  for await (const chunk of stream) chunks.push(chunk)
  return JSON.parse(Buffer.concat(chunks).toString())
}
