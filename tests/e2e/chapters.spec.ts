// Храм, порт и школа: каждый урок проходится от начала до конца без ошибок, соперники садятся за доску.
import { crop } from '../../packages/board/src/view/crop.ts'
import { districts, lessons, type LessonStep, lessonSteps } from '../../packages/content/src/index.ts'
import { ADDED_DISTRICTS } from '../support/added.ts'
import { expect, test } from '../support/fixtures.ts'
import type { LessonStep as OldStep } from '../support/lessons.ts'
import { RESUME } from '../support/matches.ts'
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
      await expect(new Table(page).sheet).toContainText(/Рёко|Нао|Энсё|Чжэн|Со Юн|Кэй|Аои/)
    })

test('Х-3 партия на полной доске доходит до подсчёта, Аои ставит подпись', async ({ open }) => {
  const step = added.find(({ id }) => id === 'aoi')!
  // Доска поделена стенами, белые только что спасовали, в белой территории мёртвый чёрный камень.
  const walls = [...'abcdefghijklmnopqrs'].flatMap((row) =>
    [...'behklor'].map((column) => ({ c: column < 'l' ? 'B' : 'W', p: `${column}${row}` })),
  )
  const D = { ...step, scene: 'school', theme: 'school' }
  const game = { D, ho: 0, help: null, log: [...walls, { c: 'B', p: 'pd' }, { c: 'W', p: null }] }
  const page = await open({
    state: { ...stateBefore('aoi'), beat: { aoi: { w: 1, l: 0 } }, open: { aoi: game } },
    hurry: 8,
  })
  await page.getByRole('button', { name: RESUME }).first().click()
  const table = new Table(page)
  await expect(table.sheet.getByText('Побед 1 из 2')).toBeVisible()
  await table.button('Пас').click()
  // Чёрным 11 линий по 19, белым 8 линий и коми.
  await expect(table.sheet.getByRole('row').nth(1)).toHaveText(/Вы.*209$/)
  await expect(table.sheet.getByRole('row').nth(2)).toHaveText(/Аои.*158,5$/)
  await table.button('Всё верно').click()
  await expect(table.sheet.getByRole('heading', { name: 'Аои ставит подпись' })).toBeVisible()
  await table.button('Дальше').click()
  await expect(page.getByText('Подпись получена, ворота открыты.')).toBeVisible()
})
