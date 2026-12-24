// Страницы вкладок целиком, без меню и замечания: node tests/capture/pages.ts <old|new> [часть имени].
// Лежат в .work/shots/pages-old и pages-new, сравнивает их tests/tools/compare.ts.
import { mkdirSync } from 'node:fs'
import { serveApp, type Target } from '../support/app.ts'
import { closeOgs, keepFonts, NOW, openBrowser, prepare } from '../support/browser.ts'
import { BOOK_PAGES } from '../support/book.ts'
import { OPEN, PLAYED, savedGame } from '../support/matches.ts'
import { SIZES } from '../support/sizes.ts'
import { progressAt, STATES } from '../support/states.ts'

/** Какие задачи выпадут, зависит от случая. Одно число уравнивает обе стороны. */
const CHANCE = 0.37
const TALL = 2900
/** Меню и замечание снимает screens.ts, здесь важна только страница. */
const HIDE = `header:has(nav), div:has(+ header nav), #nav, .brand, .plate { display: none !important }
body::before { display: none !important }`

const mixed = progressAt(24, 7, { skill: true, fix: 2 })
const waiting = { ...mixed, open: { goro: savedGame(OPEN.goro), free: savedGame(OPEN.free) } }
/** real: окно настоящей высоты, начало и конец страницы. Книге важна высота окна. */
const PAGES: {
  name: string
  hash: string
  state: object
  langs?: string[]
  real?: true
  press?: RegExp[]
}[] = [
  { name: 'drills', hash: 'drills', state: mixed, langs: ['ru', 'en', 'zh'] },
  { name: 'drills-first', hash: 'drills', state: STATES[0]!.state },
  { name: 'drills-one-topic', hash: 'drills', state: progressAt(3, 3) },
  { name: 'drills-all', hash: 'drills', state: STATES[19]!.state },
  {
    name: 'drills-left',
    hash: 'drills',
    state: {
      ...mixed,
      skill: {
        ...mixed.skill,
        $: {
          v: 1,
          read: [],
          mix: {
            items: [
              { lesson: '0.02', i: 0 },
              { lesson: '0.09', i: 1 },
            ],
            res: [['atari', 1]],
            was: {},
          },
        },
      },
    },
  },
  { name: 'trail-tea', hash: 'trail/tea', state: STATES[5]!.state, langs: ['ru', 'en', 'zh'] },
  { name: 'trail-tea-done', hash: 'trail/tea', state: STATES[19]!.state },
  { name: 'trail-market', hash: 'trail/market', state: mixed, langs: ['ru', 'en', 'zh'] },
  { name: 'trail-temple', hash: 'trail/temple', state: STATES[5]!.state, langs: ['ru', 'zh'] },
  { name: 'trail-port', hash: 'trail/port', state: STATES[5]!.state },
  { name: 'trail-school', hash: 'trail/school', state: STATES[5]!.state },
  { name: 'trail-salon', hash: 'trail/salon', state: STATES[5]!.state, langs: ['ru', 'en'] },
  ...BOOK_PAGES,
  { name: 'skills', hash: 'me/skills', state: mixed, langs: ['ru', 'en', 'zh'] },
  { name: 'skills-new', hash: 'me/skills', state: STATES[0]!.state },
  { name: 'skills-far', hash: 'me/skills', state: STATES[19]!.state },
  { name: 'skills-picked', hash: 'me/skills', state: mixed, press: [/^Лестница/] },
  { name: 'friend-off', hash: 'play/friend', state: mixed, langs: ['ru', 'en', 'zh'] },
  { name: 'me', hash: 'me', state: mixed, langs: ['ru', 'en', 'zh'] },
  { name: 'me-new', hash: 'me', state: STATES[0]!.state },
  { name: 'me-far', hash: 'me', state: { ...STATES[19]!.state, games: PLAYED } },
  { name: 'me-settings', hash: 'me/settings', state: mixed, langs: ['ru', 'en', 'zh'] },
  { name: 'me-wipe', hash: 'me/settings', state: mixed, press: [/^Начать с нуля/] },
  { name: 'me-games', hash: 'me/games', state: { ...mixed, games: PLAYED }, langs: ['ru', 'en', 'zh'] },
  { name: 'me-games-none', hash: 'me/games', state: STATES[0]!.state },
  { name: 'me-games-kind', hash: 'me/games/ogs', state: mixed },
  { name: 'studio', hash: 'studio', state: mixed, langs: ['ru', 'en', 'zh'] },
  { name: 'studio-real', hash: 'studio', state: mixed, real: true },
  { name: 'play', hash: 'play', state: waiting, langs: ['ru', 'en', 'zh'] },
  { name: 'play-start', hash: 'play', state: STATES[0]!.state },
  { name: 'play-late', hash: 'play', state: STATES[19]!.state },
]

async function main(which: Target, filter: string) {
  const folder = `.work/shots/pages-${which}`
  mkdirSync(folder, { recursive: true })
  const [browser, site] = await Promise.all([openBrowser(), serveApp(which)])
  const queue = SIZES.flatMap(([width, height]) =>
    PAGES.flatMap((page) =>
      (page.langs ?? ['ru']).map((lang) => ({ ...page, width, height: page.real ? height : TALL, lang })),
    ),
  ).filter(({ width, lang, name }) => `${lang}-${width}-${name}`.includes(filter))
  const total = queue.length
  const failed: string[] = []
  const worker = async () => {
    for (let job = queue.shift(); job; job = queue.shift()) {
      const { width, height, lang, name, hash, state, real, press = [] } = job
      const file = `${lang}-${width}-${name}`
      const viewport = { width, height }
      const context = await browser.newContext({ viewport, reducedMotion: 'reduce' })
      try {
        await Promise.all([keepFonts(context), closeOgs(context)])
        const page = await context.newPage()
        page.on('pageerror', (error) => failed.push(`${file}: ${error.message}`))
        await page.clock.setFixedTime(NOW)
        await prepare(page, { state, lang, chance: CHANCE })
        await page.goto(`${site.url}#${hash}`)
        await page.addStyleTag({ content: HIDE })
        await page.evaluate(() => document.fonts.ready)
        await page.waitForLoadState('networkidle')
        await page.waitForTimeout(300)
        for (const name of press) await page.getByRole('main').getByRole('button', { name }).first().click()
        if (press.length) await page.waitForTimeout(900)
        const shoot = (end: string) =>
          page.screenshot({ path: `${folder}/${file}${end}.png`, animations: 'disabled', caret: 'hide' })
        await shoot('')
        if (!real) continue
        await page.locator('main').evaluate((main) => main.scrollTo(0, main.scrollHeight))
        await page.waitForTimeout(200)
        await shoot('-end')
      } catch (error) {
        failed.push(`${file}: ${(error as Error).message.split('\n')[0]}`)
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
