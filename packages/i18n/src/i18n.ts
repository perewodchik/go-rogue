import { type Dictionary, loadDictionary } from './dictionaries.ts'
import { type AnyLang, pickForm } from './plural.ts'

export type Values = Record<string, string | number | null | undefined>
/** Фраза, которую переведут позже: её можно сохранить и прочитать на любом языке. */
export type Message = string | { t: string; v?: Values }

const LOCALES: Record<AnyLang, string> = { ru: 'ru-RU', en: 'en-GB', zh: 'zh-CN', xx: 'ru-RU' }
const DAY: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'long' }

/** Переводы одного языка. Ключ это русская строка, формы числа через черту, подстановки в {скобках}. */
export class Translator {
  readonly lang: AnyLang
  /** Строки, которым не нашлось перевода. */
  readonly missing = new Set<string>()
  private readonly dictionary: Dictionary

  constructor(lang: AnyLang, dictionary: Dictionary = {}) {
    this.lang = lang
    this.dictionary = dictionary
  }

  has = (key: string): boolean => this.lang === 'ru' || Object.hasOwn(this.dictionary, key)

  t = (key: string | null | undefined, values?: Values): string => {
    if (!key) return ''
    let text = this.has(key) ? (this.dictionary[key] ?? key) : this.untranslated(key)
    if (values) {
      if ('n' in values && text.includes('|'))
        text = pickForm(this.lang, text.split('|'), Math.abs(Number(values.n)))
      text = text.replace(/\{(\w+)\}/g, (_, name: string) => String(values[name] ?? ''))
    }
    return this.lang === 'xx' ? `⟦${text}⟧` : text
  }

  /** Сохранённая фраза. isTerm узнаёт подстановки, которые тоже надо перевести: имена персонажей. */
  phrase = (
    message: Message | null | undefined,
    isTerm: (value: string) => boolean = () => false,
  ): string => {
    if (!message || typeof message === 'string') return this.t(message)
    if (!message.v) return this.t(message.t)
    const values = Object.entries(message.v).map(([name, value]): [string, Values[string]] => {
      if (name !== 'n' && typeof value === 'number') return [name, this.num(value)]
      return [name, typeof value === 'string' && isTerm(value) ? this.t(value) : value]
    })
    return this.t(message.t, Object.fromEntries(values))
  }

  /** Число с одним знаком после запятой: 6,5. */
  num = (value: number): string =>
    String(Math.round(value * 10) / 10).replace('.', this.lang === 'ru' ? ',' : '.')

  date = (time: number | Date, options = DAY): string =>
    new Intl.DateTimeFormat(LOCALES[this.lang], options).format(time)

  /** Значение для атрибута lang страницы. */
  get htmlLang(): string {
    if (this.lang === 'zh') return 'zh-CN'
    return this.lang === 'xx' ? 'ru' : this.lang
  }

  private untranslated(key: string): string {
    if (this.lang !== 'xx') this.missing.add(key)
    return key
  }
}

/** Текущий язык приложения. Новый язык вступает в силу, когда загружен его словарь. */
export class I18n {
  private current = new Translator('ru')
  private readonly listeners = new Set<() => void>()
  private wanted: AnyLang = 'ru'

  /** Обращайтесь каждый раз заново: после смены языка здесь другой переводчик. */
  get now(): Translator {
    return this.current
  }

  async setLang(lang: AnyLang): Promise<void> {
    this.wanted = lang
    const dictionary = await loadDictionary(lang)
    // Пока словарь загружался, могли выбрать другой язык.
    if (this.wanted !== lang || this.current.lang === lang) return
    this.current = new Translator(lang, dictionary)
    for (const listener of this.listeners) listener()
  }

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener)
    return () => this.listeners.delete(listener)
  }
}

export const i18n = new I18n()
