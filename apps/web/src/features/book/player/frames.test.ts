import type { Mark } from '@tropa/board'
import { type Diagram, loadManual, notes } from '@tropa/content'
import { expect, test } from 'vitest'
import { readGolden } from '../../../../../../tests/support/golden.ts'
import { framesOf, marksAt } from './frames.ts'

const golden = readGolden<{ name: string; frames: string[][] }[]>('book-moves')
const sorted = (items: Iterable<string>) => [...items].sort().join(' ')
const written = (marks: Mark[]) =>
  sorted(marks.map((mark) => [mark.point, mark.kind, 'text' in mark ? mark.text : ''].join(':')))

async function figures(): Promise<Map<string, Diagram>> {
  const { pages } = await loadManual()
  const inNotes = notes.flatMap(({ title, parts = [] }) =>
    parts.filter((part) => typeof part !== 'string').map((d, i) => [`${title}/${i}`, d] as const),
  )
  const inManual = pages.flatMap(({ id, steps, mistake }) =>
    [...steps, ...(mistake ? [mistake] : [])].flatMap(({ diagram }, i) =>
      diagram ? [[`${id}/${i}`, diagram] as const] : [],
    ),
  )
  return new Map([...inNotes, ...inManual])
}

test('камни и метки после каждого хода те же, что в прототипе', async () => {
  const all = await figures()
  expect(golden.length).toBeGreaterThan(50)
  for (const { name, frames } of golden) {
    const diagram = all.get(name)!
    const own = framesOf(diagram)
    const now = own.map(({ stones, gone }, at) => {
      const of = (color: string) => sorted([...stones].filter(([, c]) => c === color).map(([p]) => p))
      const looks = [false, true].map((numbers) => written(marksAt(diagram, own, at, numbers)))
      return [`${of('B')}|${of('W')}`, sorted(gone), ...looks]
    })
    expect(now, name).toEqual(frames)
  }
})
