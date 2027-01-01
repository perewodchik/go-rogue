// Стол глазами сценария: доска управляется клавишами, лист кнопками.
import { expect, type Page } from '@playwright/test'
import type { LessonStep, View } from './lessons.ts'

const LETTERS = 'abcdefghijklmnopqrs'
const at = (point: string) => [LETTERS.indexOf(point[0]!), LETTERS.indexOf(point[1]!)] as const

export class Table {
  readonly page: Page
  readonly board
  readonly sheet
  constructor(page: Page) {
    this.page = page
    this.board = page.getByRole('application', { name: /Доска/ })
    this.sheet = page.getByRole('complementary').last()
  }

  /** Ставит метку на пункт стрелками от угла видимой части доски и нажимает Enter. */
  async tap(point: string, corner: readonly [number, number] = [0, 0]): Promise<void> {
    const [x, y] = at(point)
    const keys = [
      ...Array<string>(18).fill('ArrowLeft'),
      ...Array<string>(18).fill('ArrowUp'),
      ...Array<string>(x - corner[0]).fill('ArrowRight'),
      ...Array<string>(y - corner[1]).fill('ArrowDown'),
      'Enter',
    ]
    await this.board.evaluate((board: HTMLElement, keys: string[]) => {
      // Метка ходит по доске у тех, кто пришёл клавишей Tab.
      document.body.dataset['keys'] = ''
      board.focus()
      for (const key of keys)
        board.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }))
    }, keys)
  }

  button(name: string | RegExp) {
    return this.sheet.getByRole('button', { name })
  }

  /** Действие из «Ещё». */
  async more(name: string | RegExp): Promise<void> {
    await this.button(/^Ещё/).first().click()
    await this.sheet.getByRole('dialog', { name: 'Ещё' }).getByRole('button', { name }).click()
  }
  /** Пас просит подтверждения. */
  async pass(): Promise<void> {
    await this.button('Пас').click()
    await expect(this.sheet.getByText('Пропустить ход?')).toBeVisible()
    await this.button('Пас').click()
  }
  async resign(): Promise<void> {
    await this.more(/^Сдаться/)
    await this.button('Сдаться').click()
  }

  /** Выбор из двух кнопок: стоят рядом, одного размера. */
  async expectTwins(one: string, other: string): Promise<void> {
    const boxes = await Promise.all([one, other].map((name) => this.button(name).boundingBox()))
    const [first, second] = boxes.map((box) => [box!.y, box!.width, box!.height].map(Math.round))
    expect(first).toEqual(second)
  }

  /** Стол ждёт хода, когда на листе написано, чей он. */
  async myTurn(): Promise<void> {
    await expect(
      this.sheet.getByText(/^(Ход (чёрных|белых)|Поставьте (чёрный|белый) камень.*)$/),
    ).toBeVisible()
  }
}

/** Проходит один шаг урока без ошибок и нажимает «Дальше» или «Готово». */
export async function passStep(table: Table, step: LessonStep, view: View): Promise<void> {
  await solveStep(table, step, view)
  await table.button(/^(Дальше|Готово)$/).click()
}
export async function solveStep(table: Table, step: LessonStep, view: View): Promise<void> {
  const tap = async (point: string) => {
    await table.tap(point, [view.x0, view.y0])
    await table.page.waitForTimeout(160)
  }
  if (step.kind === 'choice') {
    const answer = step.opts![step.right!]!
    await table.sheet.getByRole('button', { name: answer, exact: true }).click()
  }
  if (step.kind === 'count') {
    const { B, W } = step.score!
    if (step.isLead) await table.sheet.getByLabel('Разница').fill(String(B ?? W))
    else if (B !== undefined) await table.sheet.getByLabel('Чёрные').fill(String(B))
    if (!step.isLead && W !== undefined) await table.sheet.getByLabel('Белые').fill(String(W))
    await table.button('Проверить').click()
  }
  if (step.kind === 'dead') {
    await expect(table.sheet.getByText(/^Остал(ся|ось) \d+ кам/)).toBeVisible()
    for (const point of step.dead!) await tap(point)
  }
  const mine = step.d.who || step.d.v[0]?.[0]
  const byHand =
    step.kind === 'solve' || (step.kind === 'show' && step.d.v.length > 0 && step.d.v.length <= 3)
  if (byHand) {
    await table.myTurn()
    if (step.d.v[0]?.[0] !== mine) await table.page.waitForTimeout(200) // первым ходит соперник
    for (const move of step.d.v.filter((move) => move[0] === mine)) await tap(move.slice(1))
  }
}
