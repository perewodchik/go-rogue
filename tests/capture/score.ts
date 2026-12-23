// Образцы подсчёта: сервер прототипа считает площадь, стол прототипа отмечает территорию диаграмм.
import { NOW, openBrowser, prepare, servePrototype } from '../support/browser.ts'
import { readGolden, saveGolden } from '../support/golden.ts'
import { seededRandom } from '../support/random.ts'

interface State {
  n: number
  setup: { b: string[]; w: string[] }
  moves: [string, string | null][]
  dead: string[]
  komi: number
}
const rules = (await import('../../design/concepts/tropa/server/lib/rules.mjs' as string)) as {
  count(state: State): object
}
const games = readGolden<{ size: number; log: string }[]>('rules')
const samples = games.flatMap(({ size, log }, i) => {
  const random = seededRandom(i + 1)
  const all = log
    .split(' ')
    .filter((entry) => !entry.endsWith('-1'))
    .map((entry) => /^([BW])([a-s]{2})?/.exec(entry)!)
    .map(([, color, point]): [string, string | null] => [color!, point ?? null])
  return [0.3, 0.6, 1].map((share) => {
    const moves = all.slice(0, Math.floor(all.length * share))
    const dead = [...new Set(moves.flatMap(([, point]) => (point && random() < 0.06 ? [point] : [])))]
    const state = { n: size, setup: { b: [], w: [] }, moves, dead, komi: 6.5 }
    return { size, moves: moves.length, game: i, dead, count: rules.count(state) }
  })
})
saveGolden('score', samples)

/* eslint-disable @typescript-eslint/no-explicit-any -- внутренности прототипа без типов */
declare const window: any
const [browser, site] = await Promise.all([openBrowser(), servePrototype()])
const page = await browser.newPage()
await page.route(/fonts\./, (route) => route.abort())
await page.clock.setFixedTime(NOW)
await prepare(page, {})
await page.goto(site.url)
await page.waitForFunction(() => window.Tropa?.tab)
const lands = await page.evaluate(() => {
  const T = window.Tropa
  const { table } = T.openTable({})
  return window.TropaContent.lessons.flatMap((lesson: any) =>
    lesson.d.map((d: any, i: number) => {
      table.lay({ ...d, land: true })
      return { lesson: lesson.id, i, n: d.n || 19, b: d.b, w: d.w, land: table.terr }
    }),
  )
})
saveGolden('lands', lands)
await browser.close()
site.close()
