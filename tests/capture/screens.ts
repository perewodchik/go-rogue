// Снимки всех экранов: node tests/capture/screens.ts <old|new> [часть имени] [папка].
// Лежат в .work/shots: вид текста зависит от машины, поэтому образец и новое снимаются рядом одним браузером.
import { mkdirSync } from 'node:fs'
import type { Page } from '@playwright/test'
import { serveApp, type Target } from '../support/app.ts'
import { closeOgs, keepFonts, NOW, openBrowser, prepare } from '../support/browser.ts'
import { STATES } from '../support/states.ts'

export const SIZES = [
  [1920, 1080],
  [1366, 768],
  [1071, 800],
  [820, 1180],
  [390, 844],
] as const
const NEXT_STEP = /Следующий шаг|Next step|下一步/

interface Shot {
  name: string
  hash: string
  state?: number
  /** Нажать шаг «Следующий» и главную кнопку его карточки. */
  start?: boolean
}
const SCREENS: Shot[] = [
  { name: 'trail', hash: 'trail' },
  { name: 'trail-market', hash: 'trail/market', state: 14 },
  { name: 'trail-salon', hash: 'trail/salon' },
  { name: 'book', hash: 'book' },
  { name: 'notes', hash: 'book/notes', state: 14 },
  { name: 'manual', hash: 'book/manual' },
  { name: 'manual-page', hash: 'book/manual/ladder' },
  { name: 'drills', hash: 'drills', state: 14 },
  { name: 'drills-empty', hash: 'drills', state: 0 },
  { name: 'play', hash: 'play' },
  { name: 'play-friend', hash: 'play/friend' },
  { name: 'play-live', hash: 'play/live' },
  { name: 'studio', hash: 'studio' },
  { name: 'me', hash: 'me', state: 14 },
  { name: 'me-games', hash: 'me/games', state: 14 },
  { name: 'me-skills', hash: 'me/skills', state: 14 },
  { name: 'step-story', hash: 'trail', state: 0, start: true },
  { name: 'step-lesson', hash: 'trail', state: 5, start: true },
  { name: 'step-duel', hash: 'trail', state: 13, start: true },
]

async function settle(page: Page) {
  await page.evaluate(() => document.fonts.ready)
  await page.waitForLoadState('networkidle')
  await page.waitForTimeout(250)
}

async function openStep(page: Page) {
  await page.getByRole('button', { name: NEXT_STEP }).first().click()
  await page.getByRole('dialog').first().getByRole('button').first().click()
  await page.waitForTimeout(700)
}

async function main(which: Target, filter: string, name: string) {
  const folder = `.work/shots/${name}`
  mkdirSync(folder, { recursive: true })
  const [browser, site] = await Promise.all([openBrowser(), serveApp(which)])
  const jobs = ['ru', 'en', 'zh'].flatMap((lang) =>
    SIZES.flatMap(([width, height]) => SCREENS.map((shot) => ({ lang, width, height, shot }))),
  )
  const queue = jobs.filter(({ lang, width, shot }) => `${lang}-${width}-${shot.name}`.includes(filter))
  const total = queue.length
  const failed: string[] = []
  const worker = async () => {
    for (let job = queue.shift(); job; job = queue.shift()) {
      const { lang, width, height, shot } = job
      const file = `${lang}-${width}-${shot.name}`
      const context = await browser.newContext({ viewport: { width, height }, reducedMotion: 'reduce' })
      try {
        await keepFonts(context)
        await closeOgs(context)
        const page = await context.newPage()
        page.setDefaultTimeout(8000)
        await page.clock.setFixedTime(NOW)
        await prepare(page, { state: STATES[shot.state ?? 5]!.state, lang })
        await page.goto(`${site.url}#${shot.hash}`)
        await settle(page)
        if (shot.start) {
          await openStep(page)
          await settle(page)
        }
        await page.screenshot({ path: `${folder}/${file}.png`, animations: 'disabled', caret: 'hide' })
      } catch (error) {
        failed.push(`${file}: ${(error as Error).message.split('\n')[0]}`)
      } finally {
        await context.close()
      }
    }
  }
  await Promise.all(Array.from({ length: 6 }, worker))
  await browser.close()
  site.close()
  console.log(`${which}: снимков ${total}, не вышло ${failed.length}`)
  if (failed.length) console.log(failed.join('\n'))
  process.exitCode = failed.length ? 1 : 0
}
const [which, filter = '', name = which ?? 'old'] = process.argv.slice(2)
await main(which === 'new' ? 'new' : 'old', filter, name)
