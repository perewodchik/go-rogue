// Чтение файлов страницы. Каждый читается один раз.
export interface StyleText {
  css: string
  /** От чего считать адреса внутри. */
  base: string
}

const PATIENCE = 4000
const kept = new Map<string, Promise<string>>()

function once(key: string, read: () => Promise<string>): Promise<string> {
  const known = kept.get(key)
  if (known) return known
  const reading = read().catch((error: unknown) => {
    kept.delete(key)
    throw error
  })
  kept.set(key, reading)
  return reading
}
async function load(url: string): Promise<Response> {
  const answer = await fetch(url, { signal: AbortSignal.timeout(PATIENCE) })
  if (!answer.ok) throw new Error(`${answer.status} ${url}`)
  return answer
}
export const textOf = (url: string): Promise<string> =>
  once(`text ${url}`, async () => (await load(url)).text())
/** Файл целиком внутри адреса data:. */
export const dataOf = (url: string): Promise<string> =>
  once(`data ${url}`, async () => {
    const blob = await (await load(url)).blob()
    return new Promise((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = () => resolve(reader.result as string)
      reader.onerror = () => reject(reader.error!)
      reader.readAsDataURL(blob)
    })
  })

const LINKS = /url\(\s*(?:"([^"]*)"|'([^']*)'|([^)\s"']*))\s*\)/g
/** Адреса файлов в стилях. */
export const linksIn = (css: string): string[] =>
  [...css.matchAll(LINKS)].map(([, a, b, c]) => a ?? b ?? c ?? '')

/** Картинки из стилей. Они лежат в переменных: одна и та же не повторяется в снимке двадцать раз. */
export class Album {
  private readonly names = new Map<string, string>()

  /** Заменяет адреса картинок именами переменных. */
  collect(css: string, base: string): string {
    return css.replace(LINKS, (all: string, a?: string, b?: string, c?: string) => {
      const link = a ?? b ?? c
      if (!link || /^(data:|#)/.test(link)) return all
      if (!URL.canParse(link, base)) return 'none'
      const url = new URL(link, base).href
      if (!this.names.has(url)) this.names.set(url, `--shot-${this.names.size}`)
      return `var(${this.names.get(url)})`
    })
  }
  /** Правило, в котором переменные получают сами картинки. */
  async rule(): Promise<string> {
    const pictures = [...this.names].map(async ([url, name]) => {
      const data = await dataOf(url).catch(() => null)
      return `${name}:${data ? `url("${data}")` : 'none'}`
    })
    return `html{${(await Promise.all(pictures)).join(';')}}`
  }
}
