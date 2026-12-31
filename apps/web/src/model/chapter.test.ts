// Сводка главы: 100 % достижимы в каждой, а кнопка ведёт к первому несделанному.
import { districts, newArticleOf, notes, route } from '@tropa/content'
import { describe, expect, it, test } from 'vitest'
import { chapterFix, chapterPercent, chapterRows } from './chapter.ts'
import { examMark } from './exam.ts'
import { blank } from './saved/v1.ts'
import type { Saved } from './saved/types.ts'

const with1 = (ids: string[]) => Object.fromEntries(ids.map((id) => [id, 1 as const]))
/** Пройдено всё, что можно пройти: шаги, ветки, записки, страницы. */
function everything(): Saved {
  const stops = districts.flatMap(({ branches }) => branches.flatMap(({ stops }) => stops))
  const done = [
    ...route.map(({ id }) => id),
    ...districts.map(examMark),
    ...stops.flatMap((stop) => {
      if ('problems' in stop) return [`drill-${stop.problems}`]
      if ('set' in stop) return [stop.set]
      if ('lesson' in stop) return [stop.lesson]
      return 'position' in stop ? [`pos-${stop.position}`] : []
    }),
  ]
  const pages = [
    ...stops.flatMap((stop) => ('page' in stop ? [stop.page] : [])),
    ...route.flatMap(({ id }) => newArticleOf(id) ?? []),
  ]
  return {
    ...blank(),
    done: with1(done),
    read: with1(pages.map((page) => `manual/${page}`)),
    notes: notes.filter(({ parts }) => parts).map(({ id }) => id),
  }
}

describe.each(districts.map((district) => [district.id, district] as const))('%s', (_, district) => {
  it('с нуля 0 %, а пройденная целиком глава даёт 100 %', () => {
    expect(chapterPercent(chapterRows(blank(), district))).toBe(0)
    const rows = chapterRows(everything(), district)
    expect(rows.filter(({ done, all }) => done !== all)).toEqual([])
    expect(chapterPercent(rows)).toBe(100)
  })
  it('без одной записки ещё не 100 %', () => {
    const own = new Set(district.steps.map(({ id }) => id))
    const last = notes.findLast(({ parts, step }) => parts && own.has(step))!
    const all = everything()
    const rows = chapterRows({ ...all, notes: all.notes.filter((id) => id !== last.id) }, district)
    expect(chapterPercent(rows)).toBeLessThan(100)
    expect(rows.find(({ kind }) => kind === 'notes')!.next).toHaveProperty('step', last.step)
  })
})

test('решённая раньше подборка не заменяет экзамен: строка зовёт его сдать', () => {
  const [tea] = districts
  const all = everything()
  const { [examMark(tea!)]: _, ...done } = all.done
  const row = chapterRows({ ...all, done }, tea!).find(({ kind }) => kind === 'exam')
  expect(row).toMatchObject({ done: 0, all: 1, next: { step: 'set-tea-4' } })
})
test('новичку открыт только первый урок, остальное ещё впереди', () => {
  const [tea] = districts
  const rows = chapterRows({ ...blank(), done: with1([tea!.steps[0]!.id]) }, tea!)
  const open = rows.filter(({ next }) => next).map(({ kind }) => kind)
  expect(open).toEqual(['road'])
})
test('ошибки показывает своя глава, и в проценты они не входят', () => {
  const [tea, market] = districts
  const lesson = tea!.steps.find(({ kind }) => kind === 'lesson')!.id
  const state: Saved = { ...blank(), fix: [{ lesson, step: 0 } as never] }
  expect(chapterFix(state, tea!)).toMatchObject({ kind: 'fix', all: 1 })
  expect(chapterFix(state, market!)).toBeNull()
})
