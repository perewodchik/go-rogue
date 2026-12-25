import { type AnyLang, i18n, isLang, type Lang } from '@tropa/i18n'
import { note, readText, writeText } from '../platform/index.ts'

const KEY = 'tropa.lang'
/** Язык из адреса главнее сохранённого. xx это проверочный язык: переведённое стоит в ⟦скобках⟧. */
export async function startLang(): Promise<void> {
  const asked = new URLSearchParams(location.search).get('lang')
  const lang = [asked, readText(KEY)].find((value): value is AnyLang => isLang(value) || value === 'xx')
  await load(lang ?? 'ru')
}
/** Человек выбрал язык сам. */
export async function chooseLang(lang: Lang): Promise<void> {
  note('lang', { lang, was: i18n.now.lang })
  writeText(KEY, lang)
  await load(lang)
}
export const hasChosenLang = (): boolean => !!readText(KEY)

async function load(lang: AnyLang): Promise<void> {
  await i18n.setLang(lang)
  document.documentElement.lang = i18n.now.htmlLang
  document.title = i18n.now.t('Тропа го')
}
