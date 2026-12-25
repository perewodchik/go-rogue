import { loadManual } from '@tropa/content'
import { expect, it } from 'vitest'
import { blocksOf } from './reading.ts'

const { pages } = await loadManual()

it.each(pages.map((page) => [page.id, page] as const))('%s: все рисунки и слова на месте', (_, page) => {
  const blocks = blocksOf(page)
  const steps = [...page.steps, ...(page.mistake ? [page.mistake] : [])]
  const parts = steps.flatMap(({ text, diagram, more = [] }) => [
    text,
    ...(diagram ? [diagram] : []),
    ...more,
  ])
  const words = parts.filter((part) => typeof part === 'string' && part)
  const diagrams = parts.filter((part) => typeof part !== 'string')
  expect(new Set(blocks.flatMap((block) => block.diagram ?? []))).toEqual(new Set(diagrams))
  expect(blocks.flatMap((block) => block.text ?? []).sort()).toEqual(words.sort())
  if (page.part !== 'glance') expect(blocks[0]!.title).toBeTruthy()
})
