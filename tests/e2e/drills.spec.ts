// Вкладка «Практика»: тема, ошибки, смесь.
import type { Page } from '@playwright/test'
import { problemSteps } from '../../packages/content/src/index.ts'
import { mixState, passProblem, QUESTIONS, solveProblem } from '../support/drills.ts'
import { expect, test } from '../support/fixtures.ts'
import { savedIn } from '../support/start.ts'
import { progressAt, ROUTE } from '../support/states.ts'
import { Table } from '../support/table.ts'

const hurry = 8
/** Порядок задач в теме случайный, а сценарию нужен известный. */
const chance = 0.37
const afterLesson = (id: string, extra = {}) => ({ ...progressAt(ROUTE.indexOf(id) + 1, 1), ...extra })
const mixIn = async (page: Page) =>
  ((await savedIn(page)) as unknown as { skill: { $: { mix: { items: unknown[] } | null } } }).skill.$.mix

test('З-4 тема: задачи по порядку, итог, «Решено 2 из 2»', async ({ open }) => {
  const page = await open({
    hash: 'drills',
    state: afterLesson('0.02', { done: { 'st-arrive': 1, '0.01': 1, '0.02': 1 } }),
    chance,
    hurry,
  })
  await expect(page.getByRole('button', { name: /Атари.*Решено 0 из 2/ })).toBeVisible()
  await expect(page.getByText('Лестница')).toBeVisible()
  await page.getByRole('button', { name: 'Решать задачи' }).click()
  const table = new Table(page)
  await passProblem(table, '0.02', 0)
  await passProblem(table, '0.02', 1)
  await expect(table.sheet.getByRole('heading', { name: 'Всё с первого раза' })).toBeVisible()
  await table.button('Готово').click()
  await expect(page.getByRole('button', { name: /Атари.*Решено 2 из 2/ })).toBeVisible()
  expect((await savedIn(page))['done']).toHaveProperty(['drill-0.02'])
})

test('З-9 темы видны всегда, у группы сколько решено', async ({ open }) => {
  const page = await open({ hash: 'drills', state: progressAt(30, 1) })
  const group = page.locator('section', { has: page.getByRole('heading', { name: 'Захват', exact: true }) })
  await expect(group.locator('header')).toContainText(/Решено \d+ из \d+/)
  await expect(group.getByRole('button', { name: /^Атари/ })).toBeVisible()
  await expect(page.getByRole('button', { name: /^Соединить и разрезать/ })).toBeVisible()
})

test('З-9 группы без задач одной полкой', async ({ open }) => {
  const page = await open({ hash: 'drills', state: progressAt(2, 1) })
  await expect(page.getByRole('heading', { name: 'Откроются позже' })).toBeVisible()
})

test('У-6 З-1 ошибка уходит из повторения после верного ответа', async ({ open }) => {
  const state = afterLesson('0.02', { fix: [{ lesson: '0.02', i: 1 }] })
  const page = await open({ hash: 'drills', state, hurry })
  await expect(page.getByRole('heading', { name: '1 задача на повторение' })).toBeVisible()
  await page.getByRole('button', { name: 'Решать', exact: true }).click()
  const table = new Table(page)
  await passProblem(table, '0.02', 1)
  await table.button('Готово').click()
  await expect(page.getByRole('heading', { name: '1 задача на повторение' })).toBeHidden()
  expect((await savedIn(page))['fix']).toEqual([])
})

test('Замечание 49: после решения играют дальше за обе стороны и отматывают', async ({ open }) => {
  const state = afterLesson('0.02', { fix: [{ lesson: '0.02', i: 1 }] })
  const page = await open({ hash: 'drills', state, hurry })
  await page.getByRole('button', { name: 'Решать', exact: true }).click()
  const table = new Table(page)
  await solveProblem(table, '0.02', 1)
  const where = (text: string) => table.sheet.getByText(text, { exact: true })
  const last = problemSteps('0.02')[1]!
  const n = last.kind === 'solve' ? last.line.length : 0
  await expect(where(`Ход ${n} из ${n}`)).toBeVisible()
  await expect(table.button('Ход вперёд')).toBeDisabled()
  await table.tap('aa')
  await expect(where(`Ход ${n + 1} из ${n + 1}`)).toBeVisible()
  await table.tap('ca')
  await expect(where(`Ход ${n + 2} из ${n + 2}`)).toBeVisible()
  // На занятый пункт нельзя.
  await table.tap('ca')
  await expect(where(`Ход ${n + 2} из ${n + 2}`)).toBeVisible()
  await table.button('В начало').click()
  await expect(where(`Ход 0 из ${n + 2}`)).toBeVisible()
  await expect(table.button('Ход назад')).toBeDisabled()
  await table.button('Ход вперёд').click()
  await expect(where(`Ход 1 из ${n + 2}`)).toBeVisible()
  // После щелчка ходы листают и стрелки клавиатуры.
  await page.keyboard.press('ArrowRight')
  await expect(where(`Ход 2 из ${n + 2}`)).toBeVisible()
  await page.keyboard.press('ArrowLeft')
  await expect(where(`Ход 1 из ${n + 2}`)).toBeVisible()
  // Другой ход отсюда заменяет прежнее продолжение.
  await table.tap('am')
  await expect(where('Ход 2 из 2')).toBeVisible()
  await table.button('Готово').click()
  await expect(table.sheet.getByRole('heading', { name: 'Всё с первого раза' })).toBeVisible()
  expect((await savedIn(page))['fix']).toEqual([])
})

test('З-2 З-3 смесь: название после ответа, остаток ждёт, в итоге худшие темы первыми', async ({ open }) => {
  const page = await open({ hash: 'drills', state: mixState(), hurry })
  const table = new Table(page)
  const answer = (name: string) => table.sheet.getByRole('button', { name, exact: true }).click()
  const [first, second, third] = QUESTIONS
  await expect(page.getByText(/^Осталось 3 задачи/)).toBeVisible()
  await page.getByRole('button', { name: 'Продолжить', exact: true }).click()
  await expect(table.sheet.getByText('Вовремя закончить')).toBeHidden()
  await answer(first!.right)
  await expect(table.sheet.getByText('Вовремя закончить')).toBeVisible()
  await page.getByRole('button', { name: 'Закончить', exact: true }).click()
  await expect(page.getByText(/^Осталось 2 задачи/)).toBeVisible()
  expect((await mixIn(page))?.items).toHaveLength(2)

  await page.getByRole('button', { name: 'Продолжить', exact: true }).click()
  await answer('Да, это обычный захват')
  await answer(second!.right)
  await table.button('Дальше').click()
  await answer(third!.right)
  await table.button('Готово').click()
  await expect(table.sheet.getByRole('heading', { name: 'Все задачи решены' })).toBeVisible()
  await expect(table.sheet.getByText(/^Темы, где вышло хуже/)).toBeVisible()
  await expect(table.sheet.getByRole('listitem').first()).toContainText('Ко')
  expect(await mixIn(page)).toBeNull()
  await table.button('Ещё одна разминка').click()
  await expect(table.sheet.getByRole('heading', { name: 'Все задачи решены' })).toBeHidden()
  expect((await mixIn(page))?.items.length).toBeGreaterThan(0)
})

test('З-1 З-5 З-6 «На тропу» и закрытые позиции', async ({ open }) => {
  const page = await open({ hash: 'drills', state: progressAt(0, 1) })
  await expect(page.getByRole('button', { name: /Белый камень сбоку/ })).toBeDisabled()
  await expect(page.getByText(/Откроются в районе «Столичный салон»/)).toBeVisible()
  await page.getByRole('button', { name: 'На тропу' }).first().click()
  await expect(page).toHaveURL(/#trail/)
})

test('З-5 позицию садятся доигрывать, соперник отвечает', async ({ open }) => {
  const page = await open({ hash: 'drills', state: progressAt(30, 1), hurry })
  await page.getByRole('button', { name: /Белый камень сбоку/ }).click()
  const table = new Table(page)
  await expect(table.button('Пас')).toBeEnabled({ timeout: 15_000 })
  const log = async () =>
    ((await savedIn(page)) as unknown as { open: Record<string, { log: { p: string }[] }> }).open['pos-0']!
      .log
  // Первым ходит соперник, и иногда как раз сюда.
  const [first] = await log()
  await table.tap(first!.p === 'gg' ? 'cg' : 'gg')
  await expect.poll(async () => (await log()).length, { timeout: 15_000 }).toBeGreaterThanOrEqual(3)
})
