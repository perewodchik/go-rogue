// Храм и порт: каждый урок проходится от начала до конца без ошибок, соперники садятся за доску.
import { crop } from '../../packages/board/src/view/crop.ts'
import { districts, lessons, type LessonStep, lessonSteps } from '../../packages/content/src/index.ts'
import { ADDED_DISTRICTS } from '../support/added.ts'
import { expect, test } from '../support/fixtures.ts'
import type { LessonStep as OldStep } from '../support/lessons.ts'
import { STATES } from '../support/states.ts'
import { passStep, Table } from '../support/table.ts'

const chapters = districts.filter(({ id }) => ADDED_DISTRICTS.includes(id))
const road = districts.flatMap(({ steps }) => steps.map(({ id }) => id))
const added = chapters.flatMap(({ steps }) => steps)

/** Шаг в том виде, в каком его понимает помощник сценариев. */
function asOld(step: LessonStep): OldStep {
  const { size, black, white, moves } = step.position
  const d = { n: size, b: black, w: white, v: step.kind === 'solve' ? step.line : moves }
  if (step.kind === 'solve') return { kind: 'solve', d: { ...d, who: step.answers } }
  if (step.kind === 'choice') return { kind: 'choice', d, opts: step.options, right: step.right }
  if (step.kind === 'dead') return { kind: 'dead', d, dead: step.dead }
  return { kind: 'show', d }
}

/** Пройдено всё до этого шага. */
const stateBefore = (id: string) => ({
  ...STATES[0]!.state,
  done: Object.fromEntries(road.slice(0, road.indexOf(id)).map((step) => [step, 1])),
})

for (const { id } of added.filter(({ kind }) => kind === 'lesson'))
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

for (const step of added)
  if (step.kind === 'duel')
    test(`Х-2 партия ${step.id} начинается`, async ({ open }) => {
      const page = await open({ state: stateBefore(step.id), hurry: 8 })
      await page
        .getByRole('button', { name: /Следующий шаг/ })
        .first()
        .click()
      await page.getByRole('dialog').getByRole('button', { name: 'Сесть за доску' }).click()
      await expect(new Table(page).sheet).toContainText(/Рёко|Нао|Энсё|Чжэн|Со Юн/)
    })
