// Храм, порт, школа, салон и верхний зал: уроки проходятся до конца без ошибок, соперники садятся за доску.
import { districts, people } from '../../packages/content/src/index.ts'
import { expect, test } from '../support/fixtures.ts'
import { lessonOf } from '../support/lessons.ts'
import { RESUME } from '../support/matches.ts'
import { savedIn, stepStone } from '../support/start.ts'
import { STATES } from '../support/states.ts'
import { passStep, Table } from '../support/table.ts'

const chapters = districts.filter(({ id }) => ['temple', 'port', 'school', 'salon', 'hall'].includes(id))
const road = districts.flatMap(({ steps }) => steps.map(({ id }) => id))
const added = chapters.flatMap(({ steps }) => steps)

/** Пройдено всё до этого шага, разговоры перед партиями уже были. */
const stateBefore = (id: string, before = road.slice(0, road.indexOf(id))) => ({
  ...STATES[0]!.state,
  done: Object.fromEntries([...before, ...road.map((step) => `talk-${step}`)].map((step) => [step, 1])),
})

for (const { id } of added.filter(({ kind }) => kind === 'lesson'))
  test(`Х-1 урок ${id} от начала до конца`, async ({ open }) => {
    const page = await open({ state: stateBefore(id), hurry: 8 })
    await stepStone(page, id).click()
    await page.getByRole('dialog').getByRole('button', { name: 'Начать урок' }).click()
    const table = new Table(page)
    const { steps, views } = lessonOf(id)
    for (const [i, step] of steps.entries()) {
      await expect(table.sheet.getByRole('group', { name: `Шаг ${i + 1} из ${steps.length}` })).toBeVisible()
      await passStep(table, step, views[i]!)
    }
    await expect(table.sheet.getByRole('heading', { name: 'Урок пройден' })).toBeVisible()
  })

for (const step of added)
  if (step.kind === 'duel')
    test(`Х-2 партия ${step.id} начинается`, async ({ open }) => {
      const page = await open({ state: stateBefore(step.id), hurry: 8 })
      await stepStone(page, step.id).click()
      await page.getByRole('dialog').getByRole('button', { name: 'Сесть за доску' }).click()
      await expect(new Table(page).sheet).toContainText(people[step.rival].name)
    })

test('перед партией соперник говорит, а потом сразу садится за доску', async ({ open }) => {
  const { done, ...state } = stateBefore('goro2')
  const { 'talk-goro2': _, ...rest } = done
  const page = await open({ state: { ...state, done: rest }, hurry: 8 })
  await stepStone(page, 'goro2').click()
  await page.getByRole('dialog').getByRole('button', { name: 'Сесть за доску' }).click()
  await expect(page.getByText('Не узнаёшь меня без чайника?')).toBeVisible()
  const onward = page.getByRole('button', { name: /^(Дальше|За доску|Почему уехали\?)$/ })
  for (let i = 0; i < 9 && (await onward.count()); i++) await onward.first().click()
  await expect(new Table(page).sheet).toContainText('Горо')
  expect((await savedIn(page))['done']).toHaveProperty(['talk-goro2'], 1)
})

test('Х-3 партия на полной доске доходит до подсчёта, Кэй ставит подпись', async ({ open }) => {
  const step = added.find(({ id }) => id === 'kei4')!
  // Доска поделена стенами, белые только что спасовали, в белой территории мёртвый чёрный камень.
  const walls = [...'abcdefghijklmnopqrs'].flatMap((row) =>
    [...'behklor'].map((column) => ({ c: column < 'l' ? 'B' : 'W', p: `${column}${row}` })),
  )
  const D = { ...step, scene: 'school', theme: 'school' }
  const game = { D, ho: 0, help: null, log: [...walls, { c: 'B', p: 'pd' }, { c: 'W', p: null }] }
  const page = await open({
    state: { ...stateBefore('kei4'), beat: { kei4: { w: 1, l: 0 } }, open: { kei4: game } },
    hurry: 8,
  })
  await page.getByRole('button', { name: RESUME }).first().click()
  const table = new Table(page)
  await expect(table.sheet.getByText('Побед 1 из 2')).toBeVisible()
  await table.pass()
  // Чёрным 11 линий по 19, белым 8 линий и коми.
  await expect(table.sheet.getByRole('row').nth(1)).toHaveText(/Вы.*209$/)
  await expect(table.sheet.getByRole('row').nth(2)).toHaveText(/Кэй.*158,5$/)
  await table.button('Всё верно').click()
  await expect(table.sheet.getByRole('heading', { name: 'Кэй ставит подпись' })).toBeVisible()
  await table.button('Дальше').click()
  await expect(page.getByText('Подпись получена, ворота открыты.')).toBeVisible()
})
