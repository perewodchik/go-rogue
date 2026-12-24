// Просмотр записей: node tests/capture/records.ts <old|new> [часть имени].
// Лежат в .work/shots/records-old и records-new, сравнивает их tests/tools/compare.ts.
import { mkdirSync } from 'node:fs'
import { serveApp, type Target } from '../support/app.ts'
import { closeOgs, keepFonts, NOW, openBrowser, prepare } from '../support/browser.ts'
import { PLAYED } from '../support/matches.ts'
import { SGF, upload } from '../support/records.ts'
import { SIZES } from '../support/sizes.ts'
import { progressAt } from '../support/states.ts'
import { Table } from '../support/table.ts'

const state = { ...progressAt(24, 7, { skill: true }), games: PLAYED }
const SHOTS: { name: string; hash: string; at?: number; file?: string; langs?: string[] }[] = [
  { name: 'bot', hash: 'g/played-0', at: 5, langs: ['ru', 'en', 'zh'] },
  { name: 'friend', hash: 'g/played-3', at: 5 },
  { name: 'ogs', hash: 'g/played-6', at: 2 },
  { name: 'sgf-old', hash: 'g/played-7', at: 4 },
  { name: 'sgf', hash: 'play/live', at: 5, file: SGF, langs: ['ru', 'en', 'zh'] },
  { name: 'no-server', hash: 'g/abcdefgh', langs: ['ru', 'en', 'zh'] },
]
/** Телефон лёжа и низкий телефон: у листа записи там свои правила. */
const ALL_SIZES = [...SIZES, [844, 390], [375, 667], [360, 640]] as const

async function main(which: Target, filter: string) {
  const folder = `.work/shots/records-${which}`
  mkdirSync(folder, { recursive: true })
  const [browser, site] = await Promise.all([openBrowser(), serveApp(which)])
  const queue = ALL_SIZES.flatMap(([width, height]) =>
    SHOTS.flatMap((shot) => (shot.langs ?? ['ru']).map((lang) => ({ ...shot, width, height, lang }))),
  ).filter(({ width, lang, name }) => `${lang}-${width}-${name}`.includes(filter))
  const total = queue.length
  const failed: string[] = []
  const worker = async () => {
    for (let job = queue.shift(); job; job = queue.shift()) {
      const { width, height, lang, name, hash, at = 0, file } = job
      const context = await browser.newContext({ viewport: { width, height }, reducedMotion: 'reduce' })
      try {
        await Promise.all([keepFonts(context), closeOgs(context)])
        const page = await context.newPage()
        page.setDefaultTimeout(8000)
        await page.clock.setFixedTime(NOW)
        await prepare(page, { state, lang })
        await page.goto(`${site.url}#${hash}`)
        if (file) await page.locator('input[type=file]').setInputFiles(upload(file))
        const table = new Table(page)
        await table.sheet.getByRole('button').first().waitFor()
        for (let i = 0; i < at; i++) {
          await page.getByRole('application').press('ArrowRight')
          await page.waitForTimeout(350)
        }
        await page.evaluate(() => document.fonts.ready)
        await page.waitForTimeout(500)
        await page.addStyleTag({ content: '#fb-open { display: none !important }' })
        const path = `${folder}/${lang}-${width}-${name}.png`
        await page.screenshot({ path, animations: 'disabled', caret: 'hide' })
      } catch (error) {
        failed.push(`${lang}-${width}-${name}: ${(error as Error).message.split('\n')[0]}`)
      } finally {
        await context.close()
      }
    }
  }
  await Promise.all(Array.from({ length: 4 }, worker))
  await browser.close()
  site.close()
  console.log(`${which}: снимков ${total}, не вышло ${failed.length}\n${failed.join('\n')}`)
  process.exitCode = failed.length ? 1 : 0
}
const [which, filter = ''] = process.argv.slice(2)
await main(which === 'new' ? 'new' : 'old', filter)
