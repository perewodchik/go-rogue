// Замечание 27: место под реплику соперника всегда на две строки, и ни одна реплика не выходит из него.
import { readFileSync } from 'node:fs'
import { people, rivalLines } from '../../packages/content/src/index.ts'
import { type Dictionary, loadDictionary } from '../../packages/i18n/src/index.ts'
import { target } from '../support/app.ts'
import { expect, test } from '../support/fixtures.ts'
import { OPEN, RESUME, stateWith } from '../support/matches.ts'
import { Table } from '../support/table.ts'

test.skip(target === 'old', 'в прототипе лист прыгал')

const read = (file: string) => readFileSync(`apps/web/src/features/match/${file}.ts`, 'utf8')
const phrasesIn = (file: string) => [...read(file).matchAll(/t\(\s*'([^']+)'/g)].map(([, text]) => text!)
const HINT = 'Попробуйте сюда. {why}'

/** Всё, что бывает в пузыре: реплики всех соперников и подсказки со всеми именами. */
function linesIn(dictionary: Dictionary | null): string[] {
  const t = (text: string) => String(dictionary?.[text] ?? text)
  const forms = (text: string) => t(text).split('|')
  const said = Object.values(rivalLines).flatMap((lines) => Object.values(lines).flat())
  const names = Object.values(people).map(({ name }) => t(name))
  const tips = ['player-turn', 'rival-turn', 'scenario'].flatMap(phrasesIn).filter((text) => text !== HINT)
  return [
    ...said.map((text) => t(String(text))),
    ...tips.flatMap(forms).flatMap((tip) => names.map((name) => tip.replace('{foe}', name))),
    ...phrasesIn('explain-move')
      .flatMap(forms)
      .map((why) => t(HINT).replace('{why}', why)),
  ].map((text) => text.replace(/\{\w+\}/g, '128'))
}

/** Экран и сколько строк на нём можно. На самом узком телефоне длинной подсказке нужна третья. */
const SCREENS = [
  { width: 1920, height: 911, most: 2 },
  { width: 1440, height: 900, most: 2 },
  { width: 1100, height: 800, most: 2 },
  { width: 820, height: 1180, most: 2 },
  { width: 390, height: 844, most: 2 },
  { width: 320, height: 568, most: 3 },
]

for (const lang of ['ru', 'en', 'zh'] as const)
  test(`Реплики умещаются: ${lang}`, async ({ open }) => {
    const lines = linesIn(lang === 'ru' ? null : await loadDictionary(lang))
    expect(lines.length).toBeGreaterThan(400)
    const page = await open({ state: stateWith(OPEN.nao1), hurry: 8 })
    await page.getByRole('button', { name: RESUME }).first().dispatchEvent('click')
    await expect(new Table(page).button('Пас')).toBeEnabled()
    await page.evaluate((lang) => (document.documentElement.lang = lang), lang)
    for (const { most, ...size } of SCREENS) {
      await page.setViewportSize(size)
      // Стол перестраивается не сразу: ждём, пока лист займёт своё место.
      const width = () => page.locator('aside p[class*="bubble"]').evaluate((bubble) => bubble.clientWidth)
      await expect.poll(async () => (await width()) === (await width()) && (await width()) > 200).toBe(true)
      const measured = await page.evaluate((lines) => {
        const bubble = document.querySelector<HTMLElement>('aside p[class*="bubble"]')!
        const line = parseFloat(getComputedStyle(bubble).lineHeight)
        return lines.map((text) => {
          bubble.textContent = text
          const range = document.createRange()
          range.selectNodeContents(bubble)
          return {
            text,
            rows: Math.round(range.getBoundingClientRect().height / line),
            height: bubble.offsetHeight,
          }
        })
      }, lines)
      const where = `${lang} ${size.width}`
      expect(
        measured.filter(({ rows }) => rows > most).map(({ text }) => text),
        where,
      ).toEqual([])
      const heights = new Set(measured.filter(({ rows }) => rows < 3).map(({ height }) => height))
      expect(heights.size, where).toBe(1)
    }
  })
