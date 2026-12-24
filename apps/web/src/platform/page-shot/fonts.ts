// Шрифты снимка: только те файлы, буквы которых есть на странице.
import { dataOf, linksIn, type StyleText } from './files.ts'

export const FACE = /@font-face\s*\{[^}]*\}/g
/** Высота полоски с пробными буквами и место под каждую. */
export const PROBE = 20

interface FontFile {
  family: string
  style: string
  url: string
  range?: string
  weights: [number, number]
}
export interface Fonts {
  css: string
  /** По букве каждого шрифта: по ним видно, что картинка дорисовалась. */
  probes: string[]
}

const property = (rule: string, name: string) =>
  rule.match(new RegExp(`${name}\\s*:\\s*([^;}]+)`))?.[1]?.trim()

/** Сборщик пишет U+0000-00FF коротко: U+??. Вопрос заменяет любую цифру. */
function covers(range: string | undefined, code: number): boolean {
  if (!range) return true
  return range.split(',').some((part) => {
    const [from, to = from] = part.trim().replace(/^U\+/i, '').split('-')
    return code >= parseInt(from!.replace(/\?/g, '0'), 16) && code <= parseInt(to!.replace(/\?/g, 'F'), 16)
  })
}

/** Один файл на все толщины встраиваем один раз. */
function filesOf(styles: readonly StyleText[], codes: readonly number[]): FontFile[] {
  const files = new Map<string, FontFile>()
  for (const { css, base } of styles)
    for (const rule of css.match(FACE) ?? []) {
      const link = linksIn(property(rule, 'src') ?? '')[0]
      const range = property(rule, 'unicode-range')
      if (!link || !codes.some((code) => covers(range, code))) continue
      const url = new URL(link, base).href
      const family = property(rule, 'font-family') ?? ''
      const style = property(rule, 'font-style') ?? 'normal'
      const weights = (property(rule, 'font-weight') ?? '400')
        .replace('normal', '400')
        .replace('bold', '700')
        .split(/\s+/)
        .map(Number)
      const key = `${family} ${style} ${url}`
      const known = files.get(key)?.weights ?? []
      const all = [...known, ...weights]
      files.set(key, { family, style, url, range, weights: [Math.min(...all), Math.max(...all)] })
    }
  return [...files.values()]
}

export async function readFonts(styles: readonly StyleText[], text: string): Promise<Fonts> {
  const codes = [...new Set(Array.from(text, (letter) => letter.codePointAt(0)!))]
  const fonts: Fonts = { css: '', probes: [] }
  await Promise.all(
    filesOf(styles, codes).map(async ({ family, style, url, range, weights }) => {
      const data = await dataOf(url).catch(() => null)
      if (!data) return
      const [thin, bold] = weights
      const only = range ? `unicode-range:${range}` : ''
      fonts.css += `@font-face{font-family:${family};font-style:${style};font-weight:${thin} ${bold};font-display:block;src:url("${data}");${only}}\n`
      const code = codes.find(
        (each) => covers(range, each) && /[\p{L}\p{N}]/u.test(String.fromCodePoint(each)),
      )
      if (code === undefined) return
      const font = `${style} ${thin} 16px/${PROBE}px ${family.replace(/"/g, "'")}`
      const left = fonts.probes.length * PROBE
      fonts.probes.push(
        `<i style="position:absolute;left:${left}px;top:0;font:${font};color:#000">${String.fromCodePoint(code)}</i>`,
      )
    }),
  )
  return fonts
}
