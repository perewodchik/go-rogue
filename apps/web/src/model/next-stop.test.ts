import { route } from '@tropa/content'
import { expect, test } from 'vitest'
import { nextStop } from './next-stop.ts'
import { blank } from './saved/v1.ts'
import {
  branchStatus,
  canSkip,
  currentStep,
  findStep,
  hasTalkAhead,
  nextNote,
  notesAt,
  notesOn,
  skipMark,
  stepStatus,
  talkMark,
} from './trail.ts'

/** Дорога пройдена до шага id, сам он ещё впереди. */
const before = (id: string | null, done: string[] = [], read: string[] = []) => {
  const until = id ? route.findIndex((step) => step.id === id) : route.length
  const marks = (list: string[]) => Object.fromEntries(list.map((one) => [one, 1 as const]))
  return {
    ...blank(),
    done: marks([...route.slice(0, until).map((step) => step.id), ...done]),
    read: marks(read),
  }
}
/** Коротко: шаг дороги или остановка ветки. */
function offered(...args: Parameters<typeof before>) {
  const next = nextStop(before(...args))
  if (!next) return null
  return next.kind === 'step' ? next.step.id : next.stop
}

test('после урока без ветки предлагаем следующий шаг дороги', () => {
  expect(offered('0.02')).toBe('0.02')
  expect(nextStop(before('0.02'))).toMatchObject({ kind: 'step', district: { id: 'tea' } })
})

test('после урока с веткой идут её остановки по порядку, потом дорога', () => {
  expect(offered('0.03')).toEqual({ problems: '0.02' })
  expect(offered('0.03', ['drill-0.02'])).toBe('0.03')
  const [first, second] = [{ problems: '0.12' }, { problems: '0.13' }]
  expect(offered('st-nao')).toEqual(first)
  expect(offered('st-nao', ['drill-0.12'])).toEqual(second)
  expect(offered('st-nao', ['drill-0.12', 'drill-0.13'])).toBe('st-nao')
})

test('пройденную раньше остановку пропускаем, а не ждём', () => {
  expect(offered('st-nao', ['drill-0.13'])).toEqual({ problems: '0.12' })
  expect(offered('mika', ['drill-0.09', 'drill-0.10'])).toEqual({ problems: '0.11' })
})

test('партия после урока ветку не отменяет, следующий урок отменяет', () => {
  expect(offered('0.12', ['drill-0.09'])).toEqual({ problems: '0.10' })
  expect(offered('st-nao', ['drill-0.12', 'drill-0.13'])).toBe('st-nao')
})

test('начатую партию продолжаем, назад за веткой не зовём', () => {
  const state = { ...before('mika'), beat: { mika: { w: 0, l: 1 } } }
  expect(nextStop(state)).toMatchObject({ kind: 'step', step: { id: 'mika' } })
})

test('пропущенную ветку больше не предлагаем', () => {
  expect(offered('0.03', [skipMark('0.02')])).toBe('0.03')
})

test('закрытое не предлагаем никогда', () => {
  for (const { id } of route) {
    const next = nextStop(before(id))!
    if (next.kind === 'branch') expect(next.onward?.id, next.branch.at).toBe(id)
    else expect(next.step.id).toBe(id)
  }
})

test('в новом районе не зовём назад, в конце дороги звать некуда', () => {
  expect(offered('st-market')).toBe('st-market')
  expect(nextStop(before(null))).toEqual(expect.not.objectContaining({ onward: expect.anything() }))
  expect(offered(null, [], ['manual/sente', 'manual/border'])).toBeNull()
})

test('камень с задачами зовёт того, кто до него дошёл, и не зовёт назад того, кто ушёл дальше', () => {
  expect(currentStep(before('set-tea-1'))?.id).toBe('set-tea-1')
  const { 'set-tea-1': _, ...done } = before('0.06').done
  const ahead = { ...blank(), done }
  expect(currentStep(ahead)?.id).toBe('0.06')
  expect(stepStatus(ahead, 'set-tea-1')).toBe('skip')
  expect(stepStatus(ahead, '0.13')).toBe('lock')
})

test('мимо задач после трёх ошибок, мимо босса после трёх поражений, мимо урока никогда', () => {
  const skip = (id: string, l = 0) =>
    canSkip({ ...before(id), beat: { [id]: { w: 0, l } }, miss: { [id]: l } }, findStep(id)!)
  expect([0, 2, 3].map((l) => skip('set-tea-1', l))).toEqual([false, false, true])
  expect([0, 2, 3].map((l) => skip('goro', l))).toEqual([false, false, true])
  expect(skip('0.09', 5)).toBe(false)
  const past = before('goro', [skipMark('goro')])
  expect(currentStep(past)?.district.id).toBe('market')
  expect(stepStatus(past, 'goro')).toBe('skip')
})

test('ветка закрыта, пока не пройден её шаг, даже если задачи на ней из давнего урока', () => {
  const stop = { problems: '0.13' }
  const early = { ...blank(), done: { '0.13': 1 as const } }
  expect(branchStatus(early, stop, '0.12')).toBe('lock')
  expect(branchStatus(early, { page: 'words' }, '0.12')).toBe('lock')
  expect(branchStatus({ ...blank(), done: { '0.12': 1 } }, stop, '0.12')).toBe('open')
  expect(branchStatus({ ...blank(), done: { 'drill-0.13': 1 } }, stop, '0.12')).toBe('done')
})

test('мимо практики на дороге не пройти, но того, кто ушёл дальше, она назад не зовёт', () => {
  const at = route.findIndex((step) => step.kind === 'tasks' && step.practice)
  const { id } = route[at]!
  expect(currentStep(before(id))?.id).toBe(id)
  expect(canSkip({ ...before(id), miss: { [id]: 9 } }, findStep(id)!)).toBe(false)
  const next = route.slice(at + 1).find(({ kind }) => kind === 'lesson')!
  const after = route.slice(route.indexOf(next) + 1).find(({ kind }) => kind === 'lesson')!
  const { [id]: _, ...done } = before(after.id).done
  expect(stepStatus({ ...blank(), done }, id)).toBe('skip')
})

test('урок, который переставили в пройденный район, назад не зовёт, но открыт', () => {
  const { '5.08': _, 'st-enso': __, ...done } = before('3.05').done
  const moved = { ...blank(), done }
  expect(currentStep(moved)?.id).toBe('3.05')
  expect(stepStatus(moved, '5.08')).toBe('skip')
})

test('перед первой партией соперник говорит, за начатой и сыгранной доской уже нет', () => {
  const [state, duel] = [before('mika2'), findStep('mika2')!]
  expect(hasTalkAhead(state, duel)).toBe(true)
  expect(hasTalkAhead({ ...state, done: { ...state.done, [talkMark('mika2')]: 1 } }, duel)).toBe(false)
  expect(hasTalkAhead({ ...state, beat: { mika2: { w: 0, l: 1 } } }, duel)).toBe(false)
  expect(hasTalkAhead(state, findStep('st-fumi')!)).toBe(false)
})

test('записки у соперника свои на каждой доске и открываются вместе со встречей', () => {
  const ids = (state: ReturnType<typeof before>, size: number) =>
    notesOn(state, 'fumi', size).all.map(({ step }) => step)
  expect(ids(before('1.05'), 9)).toEqual([])
  expect(new Set(ids(before('st-port'), 9))).toEqual(new Set(['fumi', 'fumi2']))
  expect(ids(before('st-port'), 13)).toEqual([])
  expect(new Set(ids(before('st-school'), 13))).toEqual(new Set(['fumi3']))
})

test('за победу дают записку этой встречи, а когда они кончились, остальные с той же доски', () => {
  const state = before('st-port')
  const own = notesAt(state, 'fumi2').all.map(({ id }) => id)
  expect(nextNote(state, 'fumi', 9, 'fumi2')?.id).toBe(own[0])
  expect(nextNote({ ...state, notes: own }, 'fumi', 9, 'fumi2')?.step).toBe('fumi')
  expect(nextNote(state, 'fumi', 13)).toBeUndefined()
})

test('новый урок внутри района зовёт только тех, кто до него не дошёл', () => {
  expect(currentStep(before('0.21'))?.id).toBe('0.21')
  const { '0.21': _, ...done } = before('0.08').done
  const ahead = { ...blank(), done }
  expect(currentStep(ahead)?.id).toBe('0.08')
  expect(stepStatus(ahead, '0.21')).toBe('skip')
})
