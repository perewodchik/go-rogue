export type Lang = 'ru' | 'en' | 'zh'
/** xx это проверочный язык: всё, что прошло через перевод, стоит в ⟦скобках⟧. */
export type AnyLang = Lang | 'xx'

export const LANGS: Record<Lang, string> = { ru: 'Русский', en: 'English', zh: '中文' }

export const isLang = (value: unknown): value is AnyLang =>
  value === 'xx' || (typeof value === 'string' && Object.hasOwn(LANGS, value))

/** Какая из форм «задача|задачи|задач» подходит числу. */
export function pickForm(lang: AnyLang, forms: string[], count: number): string {
  return forms[Math.min(formIndex(lang, count), forms.length - 1)]!
}

function formIndex(lang: AnyLang, count: number): number {
  if (lang === 'en') return count === 1 ? 0 : 1
  if (lang === 'zh') return 0
  if (!Number.isInteger(count)) return 1
  const last = count % 10
  const lastTwo = count % 100
  if (last === 1 && lastTwo !== 11) return 0
  return last > 1 && last < 5 && (lastTwo < 12 || lastTwo > 14) ? 1 : 2
}
