// Партия с персонажем во всех видах: node tests/capture/match.ts <old|new> [часть имени].
// Лежат в .work/shots/match-old и match-new, сравнивает их tests/tools/compare.ts.
import { mkdirSync } from 'node:fs'
import { serveApp, type Target } from '../support/app.ts'
import { closeOgs, keepFonts, NOW, openBrowser, prepare } from '../support/browser.ts'
import { BLUNDER, finished, KO, OPEN, RESUME, stateWith, type UnfinishedGame } from '../support/matches.ts'
import { SIZES } from '../support/sizes.ts'
import { Table } from '../support/table.ts'

interface Shot {
  name: string
  /** Незаконченная партия, с которой начинается снимок. */
  game: UnfinishedGame
  /** Что сделать за столом. */
  steps?: (table: Table) => Promise<void>
  langs?: string[]
  beat?: object
  /** Подсчёту нужны настоящие случайные числа. */
  counts?: true
}
/** Одно число вместо случая: реплики совпадают. */
const CHANCE = 0.37

/** Колонка с незаконченной партией видна только на широком окне: садимся на нём, играем на нужном. */
const DOOR = { width: 1366, height: 768 }

const press = (name: RegExp) => async (table: Table) => {
  await table.button(name).click()
}
const resign = async (table: Table) => {
  await table.button(/^(Сдаться|Resign|认输)$/).click()
  await table.button(/^(Сдаться|Resign|认输)$/).click()
  await table.page.waitForTimeout(600)
}
const count = async (table: Table) => {
  await press(/^(Пас|Pass|虚手)$/)(table)
  await table.sheet.getByRole('table').waitFor()
  await table.page.evaluate((chance) => void (Math.random = () => chance), CHANCE)
}
const finish = async (table: Table) => {
  await count(table)
  await table.sheet.locator('button').last().click()
  await table.page.waitForTimeout(700)
}
/** Первое важное место: крестик на неудачном ходе и просьба найти лучше. */
const review = async (table: Table) => {
  await resign(table)
  await table.button(/^(Разобрать|Review|复盘)/).click()
  await table.page.waitForTimeout(400)
}
const ALL = ['ru', 'en', 'zh']
const SHOTS: Shot[] = [
  { name: 'play', game: OPEN.nao1, langs: ALL },
  { name: 'play-first', game: OPEN['mika-first'] },
  { name: 'play-boss', game: OPEN.goro, beat: { goro: { w: 1, l: 2 } }, langs: ALL },
  { name: 'play-position', game: OPEN['pos-0'] },
  { name: 'play-13', game: OPEN.free },
  { name: 'sure', game: OPEN.nao1, steps: press(/^Сдаться$/) },
  { name: 'refused', game: KO, steps: (table) => table.tap('ed') },
  { name: 'early', game: OPEN.nao1, steps: press(/Веер/) },
  { name: 'resigned', game: OPEN.nao1, steps: resign, langs: ALL },
  { name: 'resigned-boss', game: OPEN.goro, steps: resign },
  { name: 'count', game: finished(true), steps: count, counts: true, langs: ALL },
  { name: 'won', game: finished(true), steps: finish, counts: true, langs: ALL },
  { name: 'lost', game: finished(false), steps: finish, counts: true },
  { name: 'review', game: BLUNDER, steps: review, counts: true },
]

async function main(which: Target, filter: string) {
  const folder = `.work/shots/match-${which}`
  mkdirSync(folder, { recursive: true })
  const [browser, site] = await Promise.all([openBrowser(), serveApp(which)])
  const queue = SIZES.flatMap(([width, height]) =>
    SHOTS.flatMap((shot) => (shot.langs ?? ['ru']).map((lang) => ({ ...shot, width, height, lang }))),
  ).filter(({ width, lang, name }) => `${lang}-${width}-${name}`.includes(filter))
  const total = queue.length
  const failed: string[] = []
  const worker = async () => {
    for (let job = queue.shift(); job; job = queue.shift()) {
      const { width, height, lang, name, game, steps, beat, counts } = job
      const context = await browser.newContext({ viewport: DOOR, reducedMotion: 'reduce' })
      try {
        await keepFonts(context)
        await closeOgs(context)
        const page = await context.newPage()
        page.setDefaultTimeout(8000)
        await page.clock.setFixedTime(NOW)
        await prepare(page, { state: stateWith(game, beat), lang, ...(!counts && { chance: CHANCE }) })
        await page.goto(`${site.url}#trail`)
        const table = new Table(page)
        await page.getByRole('button', { name: RESUME }).first().dispatchEvent('click')
        await table.sheet.locator('figure').waitFor()
        await page.setViewportSize({ width, height })
        await steps?.(table)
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
  console.log(`${which}: снимков ${total}, не вышло ${failed.length}`)
  if (failed.length) console.log(failed.join('\n'))
  process.exitCode = failed.length ? 1 : 0
}
const [which, filter = ''] = process.argv.slice(2)
await main(which === 'new' ? 'new' : 'old', filter)
