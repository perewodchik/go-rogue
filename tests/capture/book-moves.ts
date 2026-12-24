// Образец проигрывателя книги: камни и метки после каждого хода, с номерами и без них.
import { keepFonts, openBrowser, prepare, servePrototype } from '../support/browser.ts'
import { saveGolden } from '../support/golden.ts'
import { progressAt } from '../support/states.ts'

/* eslint-disable @typescript-eslint/no-explicit-any -- внутренности прототипа без типов */
declare const window: any

/** Каждая третья диаграмма записок и учебника. */
function play() {
  const { Tropa: T, TropaContent: C, TropaManual } = window
  let stones = ''
  let marks: string[] = []
  T.BoardView = class {
    setView() {}
    setStones(black: string[], white: string[]) {
      stones = `${[...black].sort().join(' ')}|${[...white].sort().join(' ')}`
    }
    marks(all: any[]) {
      marks = all.map((m) => [m.p, m.kind, m.text ?? ''].join(':')).sort()
    }
  }
  const figures: [string, any][] = [
    ...C.book.flatMap((note: any) => {
      const pictures = (note.parts ?? []).filter((part: any) => typeof part !== 'string')
      return pictures.map((d: any, i: number) => [`${note.t}/${i}`, d])
    }),
    ...Object.values<any>(TropaManual.pages).flatMap((page) =>
      [...page.steps, page.miss ?? {}].map((step: any, i) => [`${page.id}/${i}`, step.d]),
    ),
  ].filter(([, d]) => d) as [string, any][]
  return figures
    .filter((_, i) => i % 3 === 0)
    .map(([name, d]) => {
      const player = new T.Player(document.createElement('div'), document.createElement('div'))
      player.show(d)
      const frames = player.f.map((frame: any, at: number) => {
        const look = [false, true].map((numbers) => {
          player.num = numbers
          player.jump(at)
          return marks.join(' ')
        })
        return [stones, [...frame.gone].sort().join(' '), ...look]
      })
      return { name, frames }
    })
}

const site = await servePrototype()
const browser = await openBrowser()
const context = await browser.newContext()
await keepFonts(context)
const page = await context.newPage()
await prepare(page, { state: progressAt(24, 7) })
await page.goto(`${site.url}#book/manual`)
await page.waitForFunction('!!window.TropaManual && !!window.Tropa.Player')
saveGolden('book-moves', await page.evaluate(play))
await browser.close()
await site.close()
