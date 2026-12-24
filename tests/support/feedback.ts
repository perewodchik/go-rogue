// Замечание глазами проверки: форма, снимок и то, что записал сервер.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import type { Locator, Page } from '@playwright/test'

export class FeedbackForm {
  readonly page: Page
  readonly form: Locator
  readonly text: Locator
  readonly opener: Locator
  readonly picture: Locator
  constructor(page: Page) {
    this.page = page
    this.form = page.getByRole('dialog', { name: 'Замечание', exact: true })
    this.text = this.form.getByRole('textbox')
    this.opener = page.getByRole('button', { name: 'Замечание', exact: true })
    this.picture = this.form.getByRole('img', { name: 'Снимок страницы' })
  }
  button(name: string | RegExp): Locator {
    return this.form.getByRole('button', { name })
  }
  async shoot(): Promise<void> {
    await this.page.keyboard.press('F2')
    await this.picture.waitFor()
  }
  /** Обводит часть снимка. Доли от 0 до 1. */
  async circle(x: number, y: number, size = 0.15, on = this.picture): Promise<void> {
    const box = (await on.boundingBox())!
    const at = (dx: number, dy: number) =>
      [box.x + box.width * (x + dx * size), box.y + box.height * (y + dy * size)] as const
    await this.page.mouse.move(...at(1, 0))
    await this.page.mouse.down()
    for (let i = 1; i <= 16; i++) {
      const angle = (i / 16) * 2 * Math.PI
      await this.page.mouse.move(...at(Math.cos(angle), Math.sin(angle)))
    }
    await this.page.mouse.up()
  }
}

export interface Written {
  no: number
  text: string
  page: string
  shot: string | null
  done: { at: number; reply: string } | null
  ctx: Record<string, never> & {
    marks?: { no: number; x: number; y: number; w: number; h: number; on: string; point?: string }[]
    table?: Record<string, unknown>
    errors: { msg: string }[]
    size: [number, number]
  }
}
const filesIn = (data: string) =>
  readdirSync(resolve(data, 'feedback')).filter((name) => /^\d+-.*\.json$/.test(name))
/** Что лежит в папке сервера. */
export const writtenNotes = (data: string): Written[] =>
  filesIn(data).map((name) => JSON.parse(readFileSync(resolve(data, 'feedback', name), 'utf8')) as Written)
/** Разработчик ответил. */
export function answerNote(data: string, no: number, reply: string): void {
  const file = resolve(
    data,
    'feedback',
    filesIn(data).find((name) => parseInt(name) === no)!,
  )
  const note = JSON.parse(readFileSync(file, 'utf8')) as Written
  writeFileSync(file, JSON.stringify({ ...note, done: { at: Date.now(), reply } }))
}
