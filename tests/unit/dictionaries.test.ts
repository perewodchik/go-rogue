// Словари перенесены из прототипа без потерь.
import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import { loadDictionary } from '../../packages/i18n/src/index.ts'

/** Строк, которых в прототипе не было: диктор называет пункт под меткой (Д-4). */
const ADDED = [
  '{p}, чёрный камень',
  '{p}, белый камень',
  '{p}, пусто',
  // Находки 2 и 33.
  'Убрать незаконченную партию',
  '{n} ошибка на повторение|{n} ошибки на повторение|{n} ошибок на повторение',
  '{n} задача без подсказок|{n} задачи без подсказок|{n} задач без подсказок',
]
/** Кнопки для проверки ушли в панель разработчика, находка 20. */
const REMOVED = [
  'Для проверки',
  'Кнопки прототипа, в готовом приложении их не будет.',
  'Вернуть пример',
  'Открыть два района',
]

test.each(['en', 'zh'] as const)('словарь %s совпадает с прототипом', async (lang) => {
  const old: Record<string, string> = {}
  const i18n = { add: (_: string, part: object) => Object.assign(old, part) }
  for (const part of ['ui', 'content', 'world', 'manual']) {
    const file = `design/concepts/tropa/js/i18n/${lang}/${part}.js`
    new Function('Tropa', readFileSync(file, 'utf8'))({ i18n })
  }
  const { ...dictionary } = await loadDictionary(lang)
  for (const key of ADDED) {
    expect(dictionary[key], key).toBeTruthy()
    delete dictionary[key]
  }
  for (const key of REMOVED) delete old[key]
  expect(dictionary).toEqual(old)
})
