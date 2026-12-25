// Каждая сцена рядом со своей копией из прототипа: свет, полёт камней, листья и круги на воде.
// Край доски с торцом и тенью нарисован заново по замечанию 3 от 23.12.2026: он закрыт рамкой с обеих сторон.
import { expect, test, type Page } from '@playwright/test'
import { mkdirSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { wholeBoard } from '../../packages/board/src/view/crop.ts'
import { frameFor } from '../../packages/board/src/view/frame.ts'
import { keepFonts, NOW, prepare, servePrototype } from '../support/browser.ts'
import { bundle } from '../support/bundle.ts'
import { asSource, difference } from '../support/pictures.ts'

// Запись хода проверки втрое замедляет съёмку, а картинки сохраняются и так.
test.use({ trace: 'off' })

const SCENES = ['tea', 'market', 'temple', 'port', 'school', 'salon', 'pond', 'plain']
const FOLDER = resolve('.work/shots/scenes')
const SIZE = { width: 1200, height: 700 }
const INSET = { top: 34, right: 480, bottom: 30, left: 260 }

/** Рамка поверх края доски: внутри верх без фаски, снаружи стол, куда тень уже не достаёт. */
function edgeStyle(): string {
  const [width, height] = [SIZE.width - INSET.left - INSET.right, SIZE.height - INSET.top - INSET.bottom]
  const board = frameFor(width, height, wholeBoard(9), { coords: false, flat: false })
  const [inside, outside] = [board.width * 0.012, board.width * 0.14]
  const place = { left: INSET.left + board.x - outside, top: INSET.top + board.y - outside }
  const size = [board.width, board.height].map((side) => side + outside * 2)
  return (
    `position:absolute;box-sizing:border-box;left:${place.left}px;top:${place.top}px;` +
    `width:${size[0]}px;height:${size[1]}px;border:${inside + outside}px solid #888`
  )
}

/** Ставит сцену, делает ход соперника и снимает камень. */
async function play(page: Page, id: string, old: boolean, light: boolean): Promise<Buffer[]> {
  await page.clock.runFor(16 - (await page.evaluate(() => performance.now() % 16)))
  await page.evaluate(
    ({ id, old, light, inset, edge }) => {
      // Старый код без типов.
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const world = window as any
      world.scene?.destroy()
      document.querySelector('#case')?.remove()
      const stage = document.createElement('div')
      stage.id = 'case'
      stage.style.cssText = `position:fixed;z-index:999;inset:0;--board-inset:${inset}`
      const host = document.createElement('div')
      host.style.cssText = 'position:absolute;inset:0'
      const frame = document.createElement('div')
      frame.style.cssText = edge
      stage.append(host, frame)
      document.body.append(stage)
      world.seedRandom(7)
      if (old) {
        world.Tropa.state.set.light = light
        world.scene = world.Tropa.scenes.get(id).mount(host, {})
        host.querySelector<HTMLElement>('.scene-board')!.style.inset = inset
        world.scene.resize()
      } else {
        const image = (name: string) => `${location.origin}/art/draw/${name}.svg`
        const settings = { board: 'kaya', stones: 'shell', coords: false, light }
        world.scene = world.board.findScene(id).mount(host, { ...settings, image })
      }
      world.scene.setStones(['cc', 'dc', 'gg'], ['cd', 'hh'])
      const captured = { B: 2, W: 7 }
      world.scene.bowls(old ? { me: 'B', foe: 'W', cap: captured } : { me: 'B', foe: 'W', captured })
    },
    {
      id,
      old,
      light,
      inset: Object.values(INSET)
        .map((side) => `${side}px`)
        .join(' '),
      edge: edgeStyle(),
    },
  )
  // Рисунок стола приходит с сервера, это не зависит от остановленных часов.
  await quiet(page)
  const pictures: Buffer[] = []
  const shoot = async () => pictures.push(await page.locator('#case').screenshot({ animations: 'disabled' }))
  const command = (name: 'place' | 'remove', ...args: unknown[]) =>
    page.evaluate(
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      ({ name, args }) => void (window as any).scene[name](...args),
      { name, args },
    )
  await page.clock.runFor(480)
  await shoot()
  await command('place', 'ec', 'W', {})
  await page.clock.runFor(208)
  await shoot()
  await page.clock.runFor(800)
  await command('remove', ['cc'])
  await page.clock.runFor(208)
  await shoot()
  return pictures
}

/**
 * Полсекунды без новых файлов, и все картинки на месте. networkidle не годится:
 * Edge 159 не сообщает о нём, хотя все запросы закончены.
 */
async function quiet(page: Page): Promise<void> {
  let last = -1
  await expect
    .poll(
      async () => {
        const before = last
        last = await page.evaluate(async () => {
          const files = performance.getEntriesByType('resource')
          const pictures = files.filter(({ name }) => name.endsWith('.svg'))
          await Promise.all(
            pictures.map(({ name }) =>
              Object.assign(new Image(), { src: name })
                .decode()
                .catch(() => {}),
            ),
          )
          return performance.getEntriesByType('resource').length
        })
        return last === before
      },
      { intervals: [500], timeout: 20_000 },
    )
    .toBe(true)
}

for (const id of SCENES)
  test(`сцена ${id} как в прототипе`, async ({ browser }) => {
    // Пока рядом идут другие сценарии, двадцать четыре снимка снимаются дольше.
    test.setTimeout(90_000)
    mkdirSync(FOLDER, { recursive: true })
    const [server, code] = [
      await servePrototype(),
      await bundle(resolve('packages/board/src/index.ts'), 'board'),
    ]
    const context = await browser.newContext({ viewport: SIZE })
    await keepFonts(context)
    const pages = [await context.newPage(), await context.newPage()]
    for (const page of pages) {
      await prepare(page, {})
      await page.clock.install({ time: NOW })
      await page.goto(`${server.url}#studio`)
      await page.evaluate(() => document.fonts.ready)
      await page.clock.pauseAt(NOW + 10_000)
    }
    // Лампу салона в прототипе перебивал чужой стиль, находка 32. Сравниваем с такой, какой её рисовали.
    await pages[0]!.addStyleTag({
      content: '.scene-light.lamp { width: auto; height: auto; border-radius: 0; }',
    })
    await pages[1]!.addScriptTag({ content: code.script })
    await pages[1]!.addStyleTag({ content: code.styles })
    // Камни в чашах нарисованы заново, замечание 11: их проверяет pile.test.ts. Здесь чаши прозрачны с обеих
    // сторон, а место под них и полёт камня из чаши и в крышку сверяются по-прежнему.
    for (const page of pages)
      await page.addStyleTag({ content: 'canvas[class*="bowls"] { visibility: hidden; }' })
    const judge = await context.newPage()
    for (const light of [true, false]) {
      const [before, after] = [
        await play(pages[0]!, id, true, light),
        await play(pages[1]!, id, false, light),
      ]
      for (const [i, moment] of ['начало', 'ход', 'снятие'].entries()) {
        const pair = [before[i]!, after[i]!]
        const name = `${id} ${light ? 'свет' : 'без света'} ${moment}`
        const { share } = await judge.evaluate(difference, { pair: pair.map(asSource), gapOver: 12 })
        pair.forEach((picture, side) =>
          writeFileSync(`${FOLDER}/${name} ${side ? 'новое' : 'старое'}.png`, picture),
        )
        // Пара точек на миллион это сглаживание.
        expect.soft(share, name).toBeLessThan(5e-6)
      }
    }
    server.close()
  })
