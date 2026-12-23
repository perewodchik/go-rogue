import { type AnyLang, i18n, isLang, type Lang } from '@tropa/i18n'
import { readText, writeText } from '../platform/index.ts'

const KEY = 'tropa.lang'
/** Китайские знаки весят много, поэтому шрифт загружается только с китайским языком. */
const CHINESE_FONT = 'https://fonts.googleapis.com/css2?family=Noto+Sans+SC:wght@500;700;900&display=swap'

/** Язык из адреса главнее сохранённого. xx это проверочный язык: переведённое стоит в ⟦скобках⟧. */
export async function startLang(): Promise<void> {
  const asked = new URLSearchParams(location.search).get('lang')
  const lang = [asked, readText(KEY)].find((value): value is AnyLang => isLang(value) || value === 'xx')
  await load(lang ?? 'ru')
}
/** Человек выбрал язык сам. */
export async function chooseLang(lang: Lang): Promise<void> {
  writeText(KEY, lang)
  await load(lang)
}
export const hasChosenLang = (): boolean => !!readText(KEY)

async function load(lang: AnyLang): Promise<void> {
  await i18n.setLang(lang)
  document.documentElement.lang = i18n.now.htmlLang
  document.title = i18n.now.t('Тропа го')
  if (lang === 'zh') addChineseFont()
}

function addChineseFont(): void {
  if (document.getElementById('font-zh')) return
  const link = document.createElement('link')
  Object.assign(link, { id: 'font-zh', rel: 'stylesheet', href: CHINESE_FONT })
  document.head.append(link)
}
