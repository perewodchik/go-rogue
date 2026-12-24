// Таблицы стилей страницы, переписанные для снимка.
import { type Album, type StyleText, textOf } from './files.ts'
import { FACE } from './fonts.ts'

const rulesOf = (sheet: CSSStyleSheet) => [...sheet.cssRules].map((rule) => rule.cssText).join('\n')

async function read(sheet: CSSStyleSheet, lenient: boolean): Promise<StyleText | null> {
  const { media, href, ownerNode } = sheet
  if (sheet.disabled || (media.mediaText && !matchMedia(media.mediaText).matches)) return null
  if (!href) return { css: ownerNode?.textContent || rulesOf(sheet), base: document.baseURI }
  try {
    return { css: await textOf(href), base: href }
  } catch (error) {
    try {
      return { css: rulesOf(sheet), base: href }
    } catch {
      if (lenient || !href.startsWith('file:')) return null
      throw error
    }
  }
}
/**
 * Текст всех таблиц. Страницу открыли как файл, и свою таблицу прочитать нельзя: ошибка.
 * lenient: брать, что читается. Тогда отсюда нужны только шрифты.
 */
export async function readStyles({ lenient = false } = {}): Promise<StyleText[]> {
  const all = await Promise.all([...document.styleSheets].map((sheet) => read(sheet, lenient)))
  return all.filter((style) => style !== null)
}

/**
 * Доли окна считаем от настоящего окна: у снимка своё, оно на полоску выше.
 * Внутрь url() не заходим: в коде картинки тоже встречается «5vh».
 */
export const fixUnits = (css: string): string =>
  css.replace(
    /url\([^)]*\)|(?<![\w#])(-?\d*\.?\d+)[dsl]?v(h|w|min|max)\b/g,
    (all: string, amount?: string, side?: string) =>
      amount ? `calc(${amount} * var(--shot-v${side}))` : all,
  )
/** И условия @media тоже. */
const settleMedia = (css: string): string =>
  css.replace(
    /@media([^{;]+)\{/g,
    (_, query: string) => `@media ${matchMedia(query.trim()).matches ? 'all' : 'not all'}{`,
  )
export const rewrite = (styles: readonly StyleText[], album: Album): string =>
  styles
    .map(({ css, base }) => {
      const own = css
        .replace(/\/\*[\s\S]*?\*\//g, '')
        .replace(FACE, '')
        .replace(/@import[^;]+;/g, '')
      return fixUnits(settleMedia(album.collect(own, base))).replace(/:root\b/g, 'html')
    })
    .join('\n')
/** Буквы, которые пишут сами стили. */
export const quotedIn = (css: string): string =>
  [...css.matchAll(/content\s*:\s*(["'])(.*?)\1/g)].map((found) => found[2]).join('')
