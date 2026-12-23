import type { Lang } from '../src/plural.ts'

const FORMS: Record<Exclude<Lang, 'ru'>, number> = { en: 2, zh: 1 }

const holes = (text: string) =>
  [...new Set([...text.matchAll(/\{(\w+)\}/g)].map((match) => match[1]))].sort().join()

/** Что не так с переводом. null: всё в порядке. */
export function flaw(lang: Exclude<Lang, 'ru'>, key: string, translation: string): string | null {
  if (holes(key) !== holes(translation)) return 'подстановки'
  if (/[А-Яа-яЁё]/.test(translation)) return 'кириллица'
  if (!translation.trim()) return 'пусто'
  if (key.includes('|') && translation.split('|').length !== FORMS[lang])
    return `форм должно быть ${FORMS[lang]}`
  return null
}
