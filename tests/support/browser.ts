// Браузер для съёмки: часы стоят, случайные числа заданы, шрифты берутся из сохранённых копий.
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { chromium, type Browser, type BrowserContext, type Page } from '@playwright/test'
import { channel } from '../../playwright.config.ts'
import { serveFolder } from './files.ts'

/** 12 марта 2026, 10:00 по Гринвичу. */
export const NOW = Date.UTC(2026, 2, 12, 10)
const FONTS = resolve('.work/fonts')

export const openBrowser = (): Promise<Browser> => chromium.launch({ channel })
export const servePrototype = () => serveFolder(resolve('design/concepts/tropa'))

/** Шрифты скачиваются один раз: снимки не зависят от сети. */
export async function keepFonts(context: BrowserContext): Promise<void> {
  mkdirSync(FONTS, { recursive: true })
  await context.route(/fonts\.(googleapis|gstatic)\.com/, async (route) => {
    const file = resolve(FONTS, createHash('sha1').update(route.request().url()).digest('hex'))
    if (!existsSync(file)) {
      const answer = await route.fetch()
      if (!answer.ok()) return route.abort()
      writeFileSync(`${file}.type`, answer.headers()['content-type'] ?? '')
      writeFileSync(file, await answer.body())
    }
    await route.fulfill({
      body: readFileSync(file),
      contentType: readFileSync(`${file}.type`, 'utf8'),
      headers: { 'Access-Control-Allow-Origin': '*' },
    })
  })
}

/** Закрывает OGS: съёмка и сценарии не ходят на чужой сервер, а живые партии там всё время разные. */
export async function closeOgs(context: BrowserContext): Promise<void> {
  await context.route(/online-go\.com/, (route) => route.abort())
  await context.routeWebSocket(/online-go\.com/, (socket) => socket.close())
}

export interface Setup {
  state?: object | null
  lang?: string
  seed?: number
  /** Math.random всегда отвечает этим числом: порядок не зависит от того, сколько раз его спросили. */
  chance?: number
  /** Во сколько раз короче паузы. Порядок событий прежний, а урок проходит за секунды. */
  hurry?: number
}

/** Кладёт прогресс и язык, задаёт случайные числа. Время останавливает page.clock. */
export async function prepare(
  page: Page,
  { state, lang, seed = 1, hurry = 1, chance }: Setup,
): Promise<void> {
  await page.addInitScript(
    ({ state, lang, seed, hurry, chance }) => {
      let value = seed >>> 0
      Object.assign(window, { seedRandom: (next: number) => (value = next >>> 0) })
      Math.random = () => {
        value = (value + 0x6d2b79f5) >>> 0
        let mixed = Math.imul(value ^ (value >>> 15), 1 | value)
        mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed
        return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296
      }
      if (chance !== undefined) Math.random = () => chance
      const later = window.setTimeout.bind(window)
      if (hurry > 1)
        Object.assign(window, {
          setTimeout: (run: TimerHandler, ms = 0, ...rest: unknown[]) => later(run, ms / hurry, ...rest),
        })
      if (sessionStorage.getItem('prepared')) return
      sessionStorage.setItem('prepared', '1')
      if (state) localStorage.setItem('tropa.v1', JSON.stringify(state))
      if (lang) localStorage.setItem('tropa.lang', lang)
    },
    { state, lang, seed, hurry, chance },
  )
}
