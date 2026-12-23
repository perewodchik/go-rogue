// Образцы логики из страницы прототипа: навыки, слияние прогресса, шаги уроков, SGF, адреса, языки.
import type { Page } from '@playwright/test'
import { NOW, openBrowser, prepare, servePrototype } from '../support/browser.ts'
import { saveGolden } from '../support/golden.ts'
import { nameOf, oldGo } from '../support/old-go.ts'
import { STATES } from '../support/states.ts'
import { SGF_SAMPLES } from '../support/sgf-samples.ts'

/* eslint-disable @typescript-eslint/no-explicit-any -- внутренности прототипа без типов */
declare const window: any

async function skills(page: Page) {
  const result = await page.evaluate((states) => {
    const T = window.Tropa
    const plain = (state: object) => JSON.parse(JSON.stringify(state))
    return states.map(({ name, state }: { name: string; state: object }) => {
      T.state = plain(state)
      window.seedRandom(7)
      const topics = T.topics.map((topic: any) => T.skills.of(topic.id))
      window.seedRandom(7)
      const mix = T.skills.mix(8)
      window.seedRandom(7)
      const next = T.skills.next()
      const tasks = T.topics.map((topic: any) => {
        window.seedRandom(7)
        return T.skills.tasks(topic.id)
      })
      window.seedRandom(7)
      T.go('drills')
      const main = document.querySelector('.nowbar') as HTMLElement
      const soon = document.querySelector('.dr-soon') as HTMLElement | null
      return {
        name,
        topics,
        mix,
        next: { topic: next.topic?.id ?? null, why: next.why, act: next.act.t },
        tasks,
        ready: T.state.skill,
        current: T.current()?.id ?? null,
        kyu: T.kyu(),
        districts: T.districts.map((district: any) => T.districtDone(district)),
        drills: { main: main.innerText, soon: soon?.innerText ?? null },
      }
    })
  }, STATES)
  saveGolden('skills', result)
}

/** Записи партий: движок прототипа играет сам с собой, цвет человека чередуется. */
async function selfPlay(seed: number, size: number) {
  const Go = oldGo(seed)
  const board = new Go.Board(size)
  const log: [string, string | null][] = []
  const style = { ...Go.STYLES['toma']!, n: 60 }
  for (let k = 0, color = 1; k < size * 6; k++, color = 3 - color) {
    const { m } = await Go.think(board, color, 6.5, style, 1e9)
    board.play(m, color)
    log.push(['.BW'[color]!, nameOf(board, m)])
  }
  log.push([log.at(-1)![0] === 'B' ? 'W' : 'B', null], [log.at(-1)![0], null])
  return log
}

async function cases(page: Page) {
  const games = await Promise.all(
    [1, 2, 3, 4, 5, 6, 7, 8].map(async (seed) => {
      const n = seed === 8 ? 13 : 9
      const me = seed % 2 ? 'B' : 'W'
      return {
        id: `g${seed}`,
        n,
        rec: { komi: 6.5, me, setup: { b: [], w: [] }, log: await selfPlay(seed, n) },
      }
    }),
  )
  const result = await page.evaluate(async (games) => {
    const out: object[] = []
    for (const game of games) {
      window.seedRandom(3)
      out.push({ game, cases: await window.Tropa.skills.read(game) })
    }
    return out
  }, games)
  saveGolden('skill-cases', result)
}

async function merges(page: Page) {
  const later = (state: any, by: number) => ({ ...state, since: NOW - by * 864e5 })
  const game = (id: string, at: number) => ({ id, kind: 'bot', foe: 'mika', won: true, sum: 'x', n: 9, at })
  const [a, b, c, d] = [3, 6, 13, 17].map((i) => STATES[i]!.state as any)
  const openOf = (moves: number) => ({
    mika: { D: { id: 'mika', foe: 'mika' }, ho: 0, log: Array(moves).fill({ c: 'B', p: 'aa' }) },
  })
  const pairs = [
    [a, b],
    [b, a],
    [c, d],
    [d, c],
    [later(a, 90), later(c, 10)],
    [{ ...c, zero: 5 }, d],
    [c, { ...d, zero: 9 }],
    [
      { ...c, zero: 9 },
      { ...d, zero: 9 },
    ],
    [
      { ...a, games: [game('x', 3), game('y', 2)], open: openOf(4) },
      { ...b, games: [game('z', 5), game('y', 9)], open: openOf(7), extra: { future: 1 } },
    ],
    [
      { ...a, open: openOf(9), extra: 1, book: { page: 'ko' } },
      { ...b, open: openOf(7), extra: 2, book: { page: 'net' }, hero: { name: 'Аня', face: 'hero-c' } },
    ],
    [a, null],
  ]
  const result = await page.evaluate(
    (pairs) =>
      pairs.flatMap(([a, b]: any) =>
        [false, true].map((fresher) => {
          const copy = JSON.parse(JSON.stringify([a, b]))
          return { a, b, fresher, merged: window.Tropa.__merge(copy[0], copy[1], fresher) }
        }),
      ),
    pairs,
  )
  saveGolden('merge', result)
}

async function lessons(page: Page) {
  const result = await page.evaluate(() => {
    const T = window.Tropa
    const C = window.TropaContent
    return C.lessons.map((lesson: any) => ({
      id: lesson.id,
      kinds: T.lessonSteps(lesson).map((step: any) => step.kind),
      asked: T.lessonSteps(lesson).filter((step: any) => step.kind !== 'show'),
      crops: lesson.d.map((diagram: any) => T.crop(diagram)),
    }))
  })
  saveGolden('lesson-steps', result)
}

async function sgf(page: Page) {
  const result = await page.evaluate(
    (samples) =>
      samples.map((text) => {
        try {
          return { text, record: window.Tropa.sgf(text) }
        } catch (error) {
          return { text, error: (error as Error).message }
        }
      }),
    SGF_SAMPLES,
  )
  saveGolden('sgf', result)
}

const HASHES = [
  ...['', 'trail', 'trail/tea', 'trail/market', 'trail/salon', 'trail/nowhere', 'nothing/here'],
  ...['book', 'book/notes', 'book/notes/0', 'book/notes/40', 'book/notes/c1', 'book/manual'],
  ...['book/manual/ladder', 'book/manual/nosuch', 'drills', 'play', 'play/friend', 'play/live', 'studio'],
  ...['me', 'me/games', 'me/games/bot', 'me/skills', 'me/login', 'g/abcdefgh', 'book/', '%D1%84'],
]
async function routes(page: Page, url: string) {
  const result: object[] = []
  for (const hash of HASHES) {
    await page.goto('about:blank')
    await page.goto(`${url}#${hash}`)
    await page.waitForFunction(() => window.Tropa?.tab)
    await page.waitForTimeout(150)
    result.push({
      hash,
      ...(await page.evaluate(() => ({
        tab: window.Tropa.tab,
        args: window.Tropa.args,
        after: location.hash,
        table: document.body.classList.contains('at-table'),
        heading: document.querySelector('#page h1, #page h2')?.textContent ?? null,
      }))),
    })
  }
  saveGolden('routes', result)
}

async function languages(page: Page, url: string) {
  const result: object[] = []
  for (const lang of ['ru', 'en', 'zh']) {
    await page.goto(`${url}?lang=${lang}`)
    await page.waitForFunction(() => window.Tropa?.tab)
    result.push(
      await page.evaluate((lang) => {
        const { t, num, date } = window.Tropa
        return {
          lang,
          plural: [0, 1, 2, 4, 5, 11, 12, 14, 21, 22, 25, 101, 111, 112, 1.5, -3].map((n) => [
            n,
            t('{n} задача|{n} задачи|{n} задач', { n }),
          ]),
          values: t('Коми {k}', { k: num(6.5) }),
          missing: t('Такой строки в словаре нет {x}', { x: 1 }),
          numbers: [0, 6.5, 7, 12.34, -0.05, 100.96].map((x) => num(x)),
          date: date(Date.UTC(2026, 2, 5, 12)),
          title: document.title,
          html: document.documentElement.lang,
        }
      }, lang),
    )
  }
  saveGolden('languages', result)
}

const [browser, site] = await Promise.all([openBrowser(), servePrototype()])
async function run(part: (page: Page, url: string) => Promise<void>) {
  const page = await browser.newPage({ viewport: { width: 1366, height: 768 } })
  await page.route(/fonts\./, (route) => route.abort())
  await page.route(/core\/api\.js/, async (route) => {
    const answer = await route.fetch()
    const code = (await answer.text()).replace(
      'const A = T.api = {',
      'T.__merge = merge;\n  const A = T.api = {',
    )
    await route.fulfill({ response: answer, body: code })
  })
  await page.clock.setFixedTime(NOW)
  await prepare(page, { state: STATES[5]!.state })
  await page.goto(site.url)
  await page.waitForFunction(() => window.Tropa?.tab)
  await part(page, site.url)
  await page.context().close()
}
await Promise.all([skills, cases, merges, lessons, sgf, routes, languages].map(run))
await browser.close()
site.close()
