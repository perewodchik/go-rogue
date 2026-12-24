// Храм: каждый урок проходится от начала до конца без ошибок, соперники садятся за доску.
import { crop } from '../../packages/board/src/view/crop.ts'
import { districts, lessons, type LessonStep, lessonSteps } from '../../packages/content/src/index.ts'
import { expect, test } from '../support/fixtures.ts'
import type { LessonStep as OldStep } from '../support/lessons.ts'
import { STATES } from '../support/states.ts'
import { passStep, Table } from '../support/table.ts'

const before = districts.slice(0, 2).flatMap(({ steps }) => steps.map(({ id }) => id))
const temple = districts[2]!.steps

/** Шаг в том виде, в каком его понимает помощник сценариев. */
function asOld(step: LessonStep): OldStep {
  const { size, black, white, moves } = step.position
  const d = { n: size, b: black, w: white, v: step.kind === 'solve' ? step.line : moves }
  if (step.kind === 'solve') return { kind: 'solve', d: { ...d, who: step.answers } }
  if (step.kind === 'choice') return { kind: 'choice', d, opts: step.options, right: step.right }
  if (step.kind === 'dead') return { kind: 'dead', d, dead: step.dead }
  return { kind: 'show', d }
}

/** Пройдено всё до шага храма. */
function stateBefore(id: string) {
  const own = temple.slice(
    0,
    temple.findIndex((step) => step.id === id),
  )
  const done = Object.fromEntries([...before, ...own.map((step) => step.id)].map((step) => [step, 1]))
  return { ...STATES[0]!.state, done }
}

for (const { id } of temple.filter(({ kind }) => kind === 'lesson'))
  test(`Х-1 урок ${id} от начала до конца`, async ({ open }) => {
    const page = await open({ state: stateBefore(id), hurry: 8 })
    await page
      .getByRole('button', { name: /Следующий шаг/ })
      .first()
      .click()
    await page.getByRole('dialog').getByRole('button', { name: 'Начать урок' }).click()
    const table = new Table(page)
    const steps = lessonSteps(lessons.find((lesson) => lesson.id === id)!)
    for (const [i, step] of steps.entries()) {
      await expect(table.sheet.getByRole('img', { name: `Шаг ${i + 1} из ${steps.length}` })).toBeVisible()
      const { position } = step
      await passStep(
        table,
        asOld(step),
        crop(step.kind === 'solve' ? { ...position, moves: step.line } : position),
      )
    }
    await expect(table.sheet.getByRole('heading', { name: 'Урок пройден' })).toBeVisible()
    await expect(table.sheet.getByText('Всё с первого раза.')).toBeVisible()
  })

for (const step of temple)
  if (step.kind === 'duel')
    test(`Х-2 партия ${step.id} начинается`, async ({ open }) => {
      const page = await open({ state: stateBefore(step.id), hurry: 8 })
      await page
        .getByRole('button', { name: /Следующий шаг/ })
        .first()
        .click()
      await page.getByRole('dialog').getByRole('button', { name: 'Сесть за доску' }).click()
      await expect(new Table(page).sheet).toContainText(/Рёко|Нао|Энсё/)
    })
