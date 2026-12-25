// Конец партии с персонажем: подсчёт, спор, подпись, фора, разбор.
import type { Page } from '@playwright/test'
import { target } from '../support/app.ts'
import { expect, test } from '../support/fixtures.ts'
import {
  BLUNDER,
  finished,
  KO,
  NO_BREATH,
  OPEN,
  RESUME,
  stateWith,
  type UnfinishedGame,
} from '../support/matches.ts'
import { ROUTE } from '../support/states.ts'
import { Table } from '../support/table.ts'

const savedOf = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem('tropa.v1')!))
async function resume(page: Page): Promise<Table> {
  await page.getByRole('button', { name: RESUME }).first().dispatchEvent('click')
  const table = new Table(page)
  await expect(table.button('Пас')).toBeEnabled()
  return table
}
async function resign(table: Table): Promise<void> {
  await table.button('Сдаться').click()
  await table.button('Сдаться').click()
}
const heading = (table: Table, name: string) => table.sheet.getByRole('heading', { name })

for (const { game, point, words } of [
  { game: KO, point: 'ed', words: 'Это ко: сразу брать обратно нельзя. Сходите в другое место.' },
  { game: NO_BREATH, point: 'aa', words: 'Сюда нельзя: у камня не будет дыханий.' },
])
  test(`П-5 ${words}`, async ({ open }) => {
    const page = await open({ state: stateWith(game), hurry: 8 })
    const table = await resume(page)
    await table.tap(point)
    await expect(table.sheet.getByText(words)).toBeVisible()
    await expect(table.sheet.getByText('ваш ход')).toBeVisible()
    expect((await savedOf(page)).open.nao1.log).toHaveLength(game.log.length)
  })

async function startCount(page: Page): Promise<Table> {
  const table = await resume(page)
  await table.button('Пас').click()
  await expect(table.sheet.getByText(/^Крестиком отмечены/)).toBeVisible()
  return table
}

test('П-6 П-8 отметки меняются и возвращаются, счёт записан', async ({ open }) => {
  const page = await open({ state: stateWith(finished(true)), hurry: 8 })
  const table = await startCount(page)
  await expect(table.sheet.getByRole('row').nth(1)).toHaveText(/Вы\s*36\s*9\s*0\s*45/)
  await table.tap('hc')
  await expect(heading(table, 'Доиграем и проверим?')).toBeVisible()
  await expect(table.sheet.getByRole('row').nth(1)).toHaveText(/Вы\s*36\s*10\s*0\s*46/)
  await table.button('Вернуть отметки').click()
  await expect(heading(table, 'Считаем вместе')).toBeVisible()
  await table.button('Всё верно').click()
  await expect(heading(table, 'Победа')).toBeVisible()
  await expect(table.sheet.getByText('Больше на 8,5 очка')).toBeVisible()
  // Записку только что получили: на ней ярлык, замечание 28.
  await expect(table.button(/Записка для книги/)).toContainText('Новая записка')
  const saved = await savedOf(page)
  expect(saved.open).toEqual({})
  expect(saved.games[0].sum).toEqual({ t: 'Вы {a}, {foe} {b}', v: { a: 45, foe: 'Нао', b: 36.5 } })
  expect(saved.games[0].rec.log).toHaveLength(24)
  await table.button('Дальше').click()
  await expect(page.getByRole('navigation')).toBeVisible()
})

test('П-7 соперник спорит один раз, второй раз соглашается', async ({ open }) => {
  test.slow()
  const page = await open({ state: stateWith(finished(true)), hurry: 8 })
  const table = await startCount(page)
  await table.tap('hc')
  await table.button('Играть дальше').click()
  await expect(table.sheet.getByText('Играем дальше. Ваш ход.')).toBeVisible()
  // Соперник может ещё походить. Пасуем, пока не дойдёт до подсчёта.
  const counting = heading(table, 'Считаем вместе')
  for (let i = 0; i < 12 && !(await counting.isVisible()); i++) {
    await table.button('Пас').click()
    await expect(counting.or(table.sheet.getByText('думает', { exact: true }))).toBeVisible()
    await expect(counting.or(table.button('Пас').and(page.locator(':enabled')))).toBeVisible()
  }
  await expect(table.button('Всё верно')).toBeVisible()
  const total = () => table.sheet.getByRole('row').nth(1).innerText()
  const was = await total()
  await table.tap('ea')
  await expect.poll(total).not.toBe(was)
  await expect(counting).toBeVisible()
  await table.button('Всё верно').click()
  await expect(table.button(/^(Дальше|На тропу)$/)).toBeVisible()
})

test('П-4 Т-15 вторая победа над Горо: подпись, и ворота рынка открываются', async ({ open }) => {
  const game: UnfinishedGame = { ...OPEN.goro, log: finished(true).log }
  const state = stateWith(game, { goro: { w: 1, l: 0 } }, ROUTE.indexOf('goro'))
  const page = await open({ state, hurry: 8 })
  const table = await resume(page)
  await expect(table.sheet.getByText('Побед 1 из 2')).toBeVisible()
  await expect(table.sheet.getByText('Без подсказок')).toBeVisible()
  await expect(table.button(/Чай|Песок|Веер/)).toHaveCount(0)
  await table.button('Пас').click()
  await table.button('Всё верно').click()
  await expect(heading(table, 'Горо ставит подпись')).toBeVisible()
  expect((await savedOf(page)).done.goro).toBe(1)
  await table.button('Дальше').click()
  await expect(page.getByRole('button', { name: /Подпись Горо\. Пройдено/ })).toBeVisible()
  expect((await savedOf(page)).beat.goro).toMatchObject({ w: 2 })
})

test('П-4 одной победы над боссом мало: зовут на следующую партию', async ({ open }) => {
  const game: UnfinishedGame = { ...OPEN.goro, log: finished(true).log }
  const page = await open({ state: stateWith(game, {}, ROUTE.indexOf('goro')), hurry: 8 })
  const table = await resume(page)
  await table.button('Пас').click()
  await table.button('Всё верно').click()
  await expect(table.sheet.getByText('Побед 1 из 2. Для подписи нужны две.')).toBeVisible()
  await table.button('Ещё партию').click()
  await expect(table.sheet.getByText('Побед 1 из 2')).toBeVisible()
  await expect(table.button('Сдаться')).toBeVisible()
  expect((await savedOf(page)).done.goro).toBeUndefined()
})

test('П-9 третье поражение подряд даёт фору', async ({ open }) => {
  const page = await open({ state: stateWith(OPEN.nao1, { nao1: { w: 0, l: 2, s: -2 } }), hurry: 8 })
  const table = await resume(page)
  await resign(table)
  await expect(table.sheet.getByText(/в следующей партии у вас фора 2 камня/)).toBeVisible()
  expect((await savedOf(page)).beat.nao1).toEqual({ w: 0, l: 3, s: 0, h: 2 })
  await table.button('Ещё партию').click()
  await expect(table.sheet.getByText('Фора 2 камня')).toBeVisible()
})

test('П-10 разбор находит ошибку, показывает продолжение, отсюда можно сыграть', async ({ open }) => {
  const page = await open({ state: stateWith(BLUNDER), hurry: 8 })
  const table = await resume(page)
  await resign(table)
  await expect(table.sheet.getByText(/Перелом случился на ходу 19\./)).toBeVisible({ timeout: 15_000 })
  await table.button('Разобрать 1 важный ход').click()
  await expect(table.sheet.getByText('Важное место 1 из 1')).toBeVisible()
  await expect(table.sheet.getByText(/соперник сразу снял 4 камня/)).toBeVisible()
  await table.tap('eh')
  await expect(table.sheet.getByText('Этот ход снимает 4 камня.')).toBeVisible({ timeout: 15_000 })
  await expect(heading(table, 'Да, сюда')).toBeVisible()
  await table.button('К итогу').click()
  await expect(heading(table, 'Не в этот раз')).toBeVisible()
  await table.button('Разобрать 1 важный ход').click()
  await table.tap('eh')
  await table.button('Сыграть отсюда').click({ timeout: 15_000 })
  await expect(table.sheet.getByText('Ход 19 из прошлой партии')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Выйти' })).toBeVisible()
})

test('Замечания 32 и 33: от «Сдаться» ничего не прыгает, а записку за поражение не дают', async ({
  open,
}) => {
  test.skip(target === 'old', 'в прототипе лист прыгает')
  const page = await open({ state: { ...stateWith(OPEN.nao1), notes: [] }, hurry: 8 })
  await page.setViewportSize({ width: 1920, height: 911 })
  const table = await resume(page)
  const tops = async () => [
    (await table.button('Сдаться').boundingBox())!.y,
    (await table.sheet.boundingBox())!.height,
  ]
  const before = await tops()
  await table.button('Сдаться').click()
  await expect(table.button('Играть дальше')).toBeVisible()
  expect(await tops()).toEqual(before)
  await table.button('Сдаться').click()
  await expect(heading(table, 'Не в этот раз')).toBeVisible()
  expect((await savedOf(page)).notes).toEqual([])
})
