// Курс «Углы» целиком: каждое занятие до конца, «Всё вместе» и повторение на другой день.
import { CHOICE, LINES } from '../../apps/web/src/features/course/corners/lessons/index.ts'
import { dayOf } from '../../apps/web/src/features/course/corners/repeat.ts'
import { linesFor, mixFor } from '../../apps/web/src/features/course/corners/session.ts'
import { NOW } from '../support/browser.ts'
import { main, myTurn, play, press, solve, tap } from '../support/corner-lesson.ts'
import { expect, test } from '../support/fixtures.ts'

for (const [i, lesson] of LINES.entries())
  test(`занятие ${lesson.id} проходят целиком`, async ({ open }) => {
    test.setTimeout(90_000)
    const page = await open({ hash: `drills/course/${lesson.id}` })
    await tap(page, lesson.parts[0]!.moves[1]!.point)
    await press(page, 'Далее')
    for (const part of lesson.parts) {
      for (let k = 0; k < part.moves.length; k++) await press(page, 'Следующий ход')
      await press(page, 'Далее')
    }
    for (const part of lesson.parts)
      for (const mine of [(at: number) => at % 2 === 1, (at: number) => at % 2 === 0, () => true]) {
        await play(page, part, 0, (at) => at >= part.given && mine(at))
        await press(page, 'Далее')
      }
    for (const question of [...lesson.slips, ...lesson.boards]) await solve(page, question)
    const turns = [3, 5, 2, 4, 1, 6]
    for (let k = 0; k < lesson.parts.length * 3; k++) {
      const part = lesson.parts[k % lesson.parts.length]!
      await play(page, part, turns[k]!, (at) => at >= part.given)
      if (k + 1 < lesson.parts.length * 3) await press(page, 'Далее')
    }
    await expect(main(page).getByRole('status')).toContainText('занятие пройдено')
    await press(page, 'Далее')
    await expect(page).toHaveURL(new RegExp(LINES[i + 1]?.id ?? CHOICE.id))
    await expect(main(page).getByRole('link', { name: 'Углы' })).toBeVisible()
  })

test('«Какой вариант выбрать» проходят целиком', async ({ open }) => {
  const page = await open({ hash: 'drills/course/joseki-choice' })
  for (const { title } of CHOICE.points) {
    await expect(main(page).getByRole('heading', { name: title })).toBeVisible()
    await press(page, 'Далее')
  }
  for (const question of CHOICE.boards) await solve(page, question)
  await expect(main(page).getByRole('heading', { level: 1 })).toHaveText('Всё вместе')
})

/** Часы в тестах стоят: набор позиций зависит от даты. */
const TODAY = dayOf(NOW)

test('«Всё вместе»: двенадцать позиций, в конце то, где ошиблись', async ({ open, page }) => {
  test.setTimeout(90_000)
  await open({ hash: 'drills/course/joseki-mix' })
  const items = mixFor(TODAY)
  for (const [i, item] of items.entries()) {
    await expect(main(page).getByText(`${i + 1} из 12`, { exact: true })).toBeVisible()
    if (item.kind === 'ask') {
      await solve(page, item.question)
      continue
    }
    if (!i) {
      await myTurn(page)
      await press(page, 'Подсказать')
    }
    await play(page, item.part, item.turn, (at) => at >= item.part.known)
    await press(page, 'Далее')
  }
  await expect(main(page).getByRole('heading', { name: 'Что повторить' })).toBeVisible()
  await expect(main(page).getByRole('listitem')).toHaveCount(1)
  await main(page).getByRole('link', { name: 'К списку занятий' }).click()
  await expect(main(page).getByRole('listitem').filter({ hasText: 'Всё вместе' })).toContainText('Двенадцать')
  await expect(main(page).getByRole('img', { name: 'Пройдено' })).toHaveCount(1)
})

test('на другой день карточка зовёт вспомнить, после повторения её нет', async ({ open, page }) => {
  const read = { 'course/star-invasion': 1, [`recall/star-invasion/${TODAY - 1}/ok`]: 1 }
  await open({ hash: 'drills', state: { read } })
  await expect(main(page).getByRole('heading', { name: 'Вспомнить сегодня' })).toBeVisible()
  await main(page).getByRole('link', { name: 'Вспомнить', exact: true }).click()
  const [item] = linesFor(['star-invasion'], TODAY)
  if (item?.kind !== 'line') throw new Error('Ждали линию')
  await play(page, item.part, item.turn, (at) => at >= item.part.known)
  await press(page, 'Далее')
  await expect(main(page).getByText('Всё вспомнили.', { exact: false })).toBeVisible()
  await main(page).getByRole('link', { name: 'К списку занятий' }).click()
  await expect(main(page).getByRole('heading', { level: 1 })).toHaveText('Углы')
  await expect(main(page).getByRole('heading', { name: 'Вспомнить сегодня' })).toBeHidden()
  await open({
    hash: 'drills/course/joseki-recall',
    state: { read: { ...read, [`recall/star-invasion/${TODAY}/ok`]: 1 } },
  })
  await expect(main(page).getByText('Следующий раз: 15 марта.', { exact: false })).toBeVisible()
})
