import type { AnyLang } from './plural.ts'

export type Dictionary = Record<string, string>

// Части загружаются вместе, а лежат порознь, чтобы переводчику было проще. Порядок важен: последняя главнее.
const PARTS = {
  en: () =>
    Promise.all([
      import('../locales/en/ui.json', { with: { type: 'json' } }),
      import('../locales/en/content.json', { with: { type: 'json' } }),
      import('../locales/en/world.json', { with: { type: 'json' } }),
      import('../locales/en/manual.json', { with: { type: 'json' } }),
      import('../locales/en/course.json', { with: { type: 'json' } }),
      import('../locales/en/life.json', { with: { type: 'json' } }),
    ]),
  zh: () =>
    Promise.all([
      import('../locales/zh/ui.json', { with: { type: 'json' } }),
      import('../locales/zh/content.json', { with: { type: 'json' } }),
      import('../locales/zh/world.json', { with: { type: 'json' } }),
      import('../locales/zh/manual.json', { with: { type: 'json' } }),
      import('../locales/zh/course.json', { with: { type: 'json' } }),
      import('../locales/zh/life.json', { with: { type: 'json' } }),
    ]),
}
const loaded = new Map<AnyLang, Promise<Dictionary>>()

/** Словарь языка. Русскому он не нужен: ключ и есть русская строка. */
export function loadDictionary(lang: AnyLang): Promise<Dictionary> {
  if (lang === 'ru' || lang === 'xx') return Promise.resolve({})
  const known = loaded.get(lang)
  if (known) return known
  const parts = PARTS[lang]().then((files): Dictionary =>
    Object.assign({}, ...files.map((file) => file.default)),
  )
  loaded.set(lang, parts)
  // Не загрузился: в следующий раз попробуем снова.
  parts.catch(() => loaded.delete(lang))
  return parts
}
