// Одни и те же команды старой и новой доске: холсты должны совпасть, в том числе посреди полёта камня.
// Торец, фаску и тень нарисовали заново по замечанию 3 от 23.12.2026: дерево и линии сверяем внутри верха.
import { expect, test, type Page } from '@playwright/test'
import { resolve } from 'node:path'
import { keepFonts, NOW, servePrototype } from '../support/browser.ts'
import { bundle } from '../support/bundle.ts'
import { difference } from '../support/pictures.ts'

// Запись хода проверки втрое замедляет съёмку, а картинки сохраняются и так.
test.use({ trace: 'off' })

/** Что сделать с доской и сколько миллисекунд подождать. */
type Act = [method: string, ...args: unknown[]]
interface Scenario {
  name: string
  width?: number
  height?: number
  look?: { board?: string; stones?: string; coords?: boolean; flat?: boolean }
  colors?: { accent: string; ink: string }
  acts: Act[]
  wait?: number
  /** Камень под указателем: теперь он ровно над пунктом, замечание 2. Сверяем всё, кроме его клетки. */
  ghost?: string
}
const whole = (size: number) => ({ size, x0: 0, y0: 0, x1: size - 1, y1: size - 1 })
const BLACK = ['cc', 'dc', 'ec', 'gg', 'ab']
const WHITE = ['cd', 'dd', 'fc', 'hh', 'ii']
const MARKS = [
  { point: 'cc', kind: 'text', text: '1' },
  { point: 'cd', kind: 'text', text: '12' },
  { point: 'aa', kind: 'text', text: 'A' },
  { point: 'dc', kind: 'dot' },
  { point: 'ba', kind: 'dot' },
  { point: 'dd', kind: 'last' },
  { point: 'ec', kind: 'ring' },
  { point: 'fc', kind: 'ring' },
  { point: 'eg', kind: 'ring' },
  { point: 'gg', kind: 'good' },
  { point: 'hh', kind: 'cross' },
  { point: 'he', kind: 'cross' },
]
const set: Act = ['setStones', BLACK, WHITE]
const boards = ['kaya', 'hinoki', 'katsura', 'walnut', 'mint', 'indigo', 'paper']
const stones = ['shell', 'yunzi', 'jade', 'candy', 'flat']
const PALE = { accent: '#f6b23c', ink: '#4a2400' }

const SCENARIOS: Scenario[] = [
  ...boards.map((board, i) => ({ name: board, look: { board, stones: stones[i % 5] }, acts: [set] })),
  ...stones.map((stone) => ({ name: stone, look: { stones: stone, coords: true }, acts: [set] })),
  { name: 'метки', acts: [set, ['marks', MARKS]] },
  { name: 'метки светлой темы', colors: PALE, acts: [set, ['marks', MARKS]] },
  { name: 'метки на тёмной доске', look: { board: 'indigo' }, colors: PALE, acts: [set, ['marks', MARKS]] },
  { name: '13 плоская', look: { flat: true }, acts: [['setView', whole(13)], set] },
  { name: '19 с координатами', look: { coords: true }, acts: [['setView', whole(19)], set] },
  {
    name: 'угол',
    acts: [
      ['setView', { size: 19, x0: 0, y0: 12, x1: 6, y1: 18 }],
      ['setStones', ['do'], ['qd']],
    ],
  },
  { name: 'середина', acts: [['setView', { size: 19, x0: 5, y0: 6, x1: 11, y1: 12 }], set] },
  { name: 'территория', acts: [set, ['territory', { B: ['aa', 'ba', 'cc'], W: ['ie', 'if'] }]] },
  { name: 'узкое место', width: 300, height: 640, acts: [set, ['ghost', 'ee', 'B']], ghost: 'ee' },
  { name: 'чужой призрак', acts: [set, ['ghost', 'ef', 'W']], ghost: 'ef' },
  { name: 'падает', acts: [set, ['place', 'ed', 'B', {}]], wait: 90 },
  { name: 'соседи дрожат', acts: [set, ['place', 'ed', 'B', {}]], wait: 230 },
  { name: 'лежит', acts: [set, ['place', 'ed', 'B', {}]], wait: 600 },
  { name: 'летит из чаши', acts: [set, ['place', 'ed', 'W', { from: { x: -40, y: 20 } }]], wait: 200 },
  { name: 'снимают', acts: [set, ['remove', ['cc', 'dc', 'ec']]], wait: 130 },
  { name: 'снимают в чашу', acts: [set, ['remove', ['cc', 'dc', 'ec'], { x: 560, y: 40 }]], wait: 250 },
  { name: 'сняты', acts: [set, ['remove', ['cc', 'dc', 'ec']]], wait: 700 },
]

/** Рисует сценарий и возвращает оба холста. */
async function run(page: Page, scenario: Scenario, old: boolean): Promise<string[]> {
  // Кадры идут раз в 16 мс. Обе страницы начинают с начала кадра.
  await page.clock.runFor(16 - (await page.evaluate(() => performance.now() % 16)))
  await page.evaluate(
    ({ scenario, old }) => {
      // Старый код без типов.
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      type Loose = any
      const world = window as Loose
      world.view?.destroy()
      document.querySelector('#case')?.remove()
      const host = document.createElement('div')
      host.id = 'case'
      const { width = 520, height = 540, look = {}, colors, acts } = scenario
      host.style.cssText = `position:fixed;left:60px;top:60px;width:${width}px;height:${height}px`
      host.style.setProperty('--accent', colors?.accent ?? '#c9441b')
      host.style.setProperty('--accent-ink', colors?.ink ?? '#ffffff')
      document.body.append(host)
      const options = { board: 'kaya', stones: 'shell', coords: false, ...look }
      const { BoardView } = old ? world.Tropa : world.board
      const view = (world.view = new BoardView(host, options))
      const oldMark = ({ point, kind, text }: Loose) => ({
        p: point,
        kind: kind === 'cross' ? 'x' : kind,
        text,
      })
      const translate: Record<string, (args: Loose[]) => Loose[]> = {
        setView: ([{ size, ...rest }]) => [{ n: size, ...rest }],
        marks: ([list]) => [list.map(oldMark)],
        remove: ([points, to]) => [points, to && { to }],
      }
      for (const [method, ...args] of acts)
        view[method](...(old && translate[method] ? translate[method](args) : args))
    },
    { scenario, old },
  )
  if (scenario.wait) await page.clock.runFor(scenario.wait)
  return page.evaluate(() =>
    [...document.querySelectorAll<HTMLCanvasElement>('#case canvas')].map((canvas) => canvas.toDataURL()),
  )
}

/** Стирает клетку на обоих холстах камней и возвращает, что осталось вокруг. */
async function around(pages: Page[], point: string): Promise<string[]> {
  const spot = await pages[1]!.evaluate((point) => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return (window as any).view.spotOf(point) as { x: number; y: number; r: number }
  }, point)
  const wipe = ({ x, y, r }: typeof spot) => {
    const canvas = document.querySelectorAll<HTMLCanvasElement>('#case canvas')[1]!
    canvas.getContext('2d')!.clearRect(x - r * 1.9, y - r * 1.9, r * 3.8, r * 3.8)
    return canvas.toDataURL()
  }
  return Promise.all(pages.map((page) => page.evaluate(wipe, spot)))
}

/** Оставляет на холсте доски только верхнюю плоскость без фаски. */
async function facesOf(pages: Page[]): Promise<string[]> {
  const box = await pages[1]!.evaluate(() => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { x, y, width, height } = (window as any).view.frame as Record<string, number>
    const gap = width! * 0.02
    return [x! + gap, y! + gap, width! - gap * 2, height! - gap * 2] as const
  })
  const cut = (box: readonly [number, number, number, number]) => {
    const canvas = document.querySelector<HTMLCanvasElement>('#case canvas')!
    const pen = canvas.getContext('2d')!
    pen.globalCompositeOperation = 'destination-in'
    pen.fillRect(...box)
    pen.globalCompositeOperation = 'source-over'
    return canvas.toDataURL()
  }
  return Promise.all(pages.map((page) => page.evaluate(cut, box)))
}

test('доска рисует то же, что прототип', async ({ browser }) => {
  test.setTimeout(60_000)
  const [server, code] = [
    await servePrototype(),
    await bundle(resolve('packages/board/src/index.ts'), 'board'),
  ]
  const context = await browser.newContext({ viewport: { width: 900, height: 760 }, deviceScaleFactor: 2 })
  await keepFonts(context)
  const pages = [await context.newPage(), await context.newPage()]
  for (const page of pages) {
    await page.clock.install({ time: NOW })
    await page.goto(`${server.url}#studio`)
    await page.evaluate(() => document.fonts.ready)
    await page.clock.pauseAt(NOW + 10_000)
  }
  await pages[1]!.addScriptTag({ content: code.script })
  const judge = await context.newPage()
  for (const scenario of SCENARIOS) {
    const [before, after] = [await run(pages[0]!, scenario, true), await run(pages[1]!, scenario, false)]
    expect.soft(before.length).toBe(2)
    const pair = await facesOf(pages)
    const { share } = await judge.evaluate(difference, { pair, gapOver: 8 })
    expect.soft(share, `${scenario.name}: дерево и линии`).toBeLessThan(0.001)
    const [was, now] = scenario.ghost ? await around(pages, scenario.ghost) : [before[1], after[1]]
    expect.soft(now === was, `${scenario.name}: камни и метки`).toBe(true)
  }
  const samples = (page: Page, code: string) => page.evaluate((code) => window.eval(code) as string[], code)
  const looks = `{ boards: Tropa.boards.all(), stones: Tropa.stones.all() }`
  expect(
    await samples(
      pages[1]!,
      'board.boardLooks.map(board.boardSample).concat(board.stoneLooks.map(board.stonesSample))',
    ),
    'образцы',
  ).toEqual(
    await samples(
      pages[0]!,
      `(({ boards, stones }) => boards.map(Tropa.matter.boardThumb).concat(stones.map(Tropa.matter.stonesThumb)))(${looks})`,
    ),
  )
  server.close()
})

test('Замечание 2: метка и камень под ней стоят на одной оси', async ({ browser }) => {
  const code = await bundle(resolve('packages/board/src/index.ts'), 'board')
  const page = await browser.newPage({ deviceScaleFactor: 2.2 })
  await page.setContent('<div id="case" style="position:fixed;inset:60px;width:520px;height:540px"></div>')
  await page.addScriptTag({ content: code.script })
  const gaps = await page.evaluate(() => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const view = new (window as any).board.BoardView(document.querySelector('#case'), { calm: () => true })
    type Center = [x: number, y: number]
    let stones: Center[] = []
    let rings: Center[] = []
    let circle: Center = [0, 0]
    const pen = CanvasRenderingContext2D.prototype
    const { drawImage, arc, stroke } = pen
    pen.drawImage = function (...args: unknown[]) {
      const [, x, y, w, h] = args as number[]
      stones.push([x! + w! / 2, y! + h! / 2])
      return Reflect.apply(drawImage, this, args)
    }
    pen.arc = function (...args) {
      circle = [args[0], args[1]]
      return Reflect.apply(arc, this, args)
    }
    pen.stroke = function (...args: unknown[]) {
      rings.push(circle)
      return Reflect.apply(stroke, this, args)
    }
    /** Насколько круг метки ушёл от середины единственного камня. */
    const gap = (draw: () => void) => {
      stones = []
      rings = []
      draw()
      const [stone, ring] = [stones.at(-1)!, rings.at(-1)!]
      return Math.hypot(stone[0] - ring[0], stone[1] - ring[1])
    }
    const points = [...'abcdefghi'].flatMap((x) => [...'abcdefghi'].map((y) => x + y))
    return points.flatMap((point) => {
      view.setStones([], [])
      view.marks([{ point, kind: 'ring' }])
      const ghost = gap(() => view.ghost(point, 'B'))
      view.ghost(null)
      const marked = ['ring', 'last'].map((kind) => {
        view.setStones([point], [])
        return gap(() => view.marks([{ point, kind }]))
      })
      view.marks([])
      view.setStones([], [])
      const last = gap(() => void view.place(point, 'W'))
      return [ghost, ...marked, last]
    })
  })
  expect(gaps).toHaveLength(81 * 4)
  expect(Math.max(...gaps)).toBeLessThan(0.01)
  await page.close()
})
