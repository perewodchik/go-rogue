import { describe, expect, test } from 'vitest'
import { readGolden } from '../../../tests/support/golden.ts'
import { flaw } from '../check/rules.ts'
import { stringsInCode } from '../check/sources.ts'
import { I18n, isLang, type Lang, loadDictionary, Translator } from './index.ts'

interface Sample {
  lang: Lang
  plural: [number, string][]
  values: string
  missing: string
  numbers: string[]
  date: string
  title: string
  html: string
}

test.each(readGolden<Sample[]>('languages'))('язык $lang говорит как в прототипе', async (sample) => {
  const translator = new Translator(sample.lang, await loadDictionary(sample.lang))
  const { t, num, date } = translator
  for (const [n, text] of sample.plural) expect(t('{n} задача|{n} задачи|{n} задач', { n })).toBe(text)
  expect(t('Коми {k}', { k: num(6.5) })).toBe(sample.values)
  expect(t('Такой строки в словаре нет {x}', { x: 1 })).toBe(sample.missing)
  expect([0, 6.5, 7, 12.34, -0.05, 100.96].map(num)).toEqual(sample.numbers)
  expect(date(Date.UTC(2026, 2, 5, 12))).toBe(sample.date)
  expect(t('Тропа го')).toBe(sample.title)
  expect(translator.htmlLang).toBe(sample.html)
  expect([...translator.missing]).toEqual(sample.lang === 'ru' ? [] : ['Такой строки в словаре нет {x}'])
})

describe('перевод', () => {
  test('проверочный язык ставит скобки, пустая строка остаётся пустой', () => {
    const { t } = new Translator('xx')
    expect(t('Ход {k}', { k: 3 })).toBe('⟦Ход 3⟧')
    expect(t('')).toBe('')
    expect(t(undefined)).toBe('')
  })

  test('сохранённая фраза: числа по правилам языка, имена переводятся', () => {
    const { phrase } = new Translator('en', { 'Вы {a}, {foe} {b}': 'You {a}, {foe} {b}', Мика: 'Mika' })
    const message = { t: 'Вы {a}, {foe} {b}', v: { a: 40.5, foe: 'Мика', b: 41 } }
    expect(phrase(message, (value) => value === 'Мика')).toBe('You 40.5, Mika 41')
    expect(phrase(message)).toBe('You 40.5, Мика 41')
    expect(phrase('')).toBe('')
  })

  test('язык меняется целиком, поздний словарь не перебивает последний выбор', async () => {
    const i18n = new I18n()
    let changes = 0
    i18n.subscribe(() => changes++)
    await Promise.all([i18n.setLang('en'), i18n.setLang('zh')])
    expect(i18n.now.lang).toBe('zh')
    expect(changes).toBe(1)
  })

  test('узнаёт языки', () => {
    expect(['ru', 'en', 'zh', 'xx', 'de', null, 'toString'].filter(isLang)).toEqual(['ru', 'en', 'zh', 'xx'])
  })
})

describe('проверка словарей', () => {
  test('в словарях нет сломанных переводов', async () => {
    for (const lang of ['en', 'zh'] as const)
      for (const [key, text] of Object.entries(await loadDictionary(lang)))
        expect(flaw(lang, key, text), key).toBeNull()
  })
  test('замечает ошибки', () => {
    expect(flaw('en', 'Ход {k}', 'Move')).toBe('подстановки')
    expect(flaw('en', 'Ход', 'Ход')).toBe('кириллица')
    expect(flaw('zh', 'а|б|в', 'a|b')).toBe('форм должно быть 1')
  })
  test('находит строки в коде', () => {
    const code = `t('Ход {k}', { k }); now.t("Пас"); msg('Ко\\'ми'); const x = { t: 'Ничья' }; <A label="Вид" />; at('Нет')`
    expect(stringsInCode(code)).toEqual(['Ход {k}', 'Пас', "Ко'ми", 'Ничья', 'Вид'])
  })
})
