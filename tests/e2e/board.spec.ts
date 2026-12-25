// Доска рисует камни и метки там, где стоят пункты.
import { expect, test } from '@playwright/test'
import { resolve } from 'node:path'
import { bundle } from '../support/bundle.ts'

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
