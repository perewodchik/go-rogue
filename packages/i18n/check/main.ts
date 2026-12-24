// npm run i18n [-- --list]: непереведённое, лишнее, сломанные подстановки, неверное число форм.
import { loadDictionary } from '../src/dictionaries.ts'
import { flaw } from './rules.ts'
import { collectQuoted, collectSources } from './sources.ts'

/**
 * Есть в словарях прототипа, но показать их он не может: учебник и вкладка друга загружены всегда,
 * а у совета всегда есть причина.
 */
const UNREACHABLE = new Set([
  'Страницы ещё пишутся',
  'Страницы ещё пишутся. Загляните позже.',
  'Скоро',
  'Здесь можно будет позвать друга по ссылке.',
  'Стоит освежить',
])
const full = process.argv.includes('--list')
const sources = collectSources()
const quoted = collectQuoted()
let failed = false

function report(title: string, lines: string[]) {
  console.log(`${title}: ${lines.length}`)
  if (full) for (const line of lines) console.log(`  ${line}`)
}

for (const lang of ['en', 'zh'] as const) {
  const dictionary = await loadDictionary(lang)
  const missing = [...sources].filter((key) => !Object.hasOwn(dictionary, key))
  const extra = Object.keys(dictionary).filter(
    (key) => !sources.has(key) && !quoted.has(key) && !UNREACHABLE.has(key),
  )
  const flaws = Object.entries(dictionary).flatMap(([key, translation]) => {
    const why = flaw(lang, key, translation)
    return why ? [`${why}: ${key} → ${translation}`] : []
  })
  console.log(`${lang}: строк ${sources.size}, переводов ${Object.keys(dictionary).length}`)
  report('  не переведено', missing)
  report('  лишних', extra)
  report('  ошибок', flaws)
  failed ||= missing.length + extra.length + flaws.length > 0
}
if (failed) {
  console.log('Поправили русскую фразу? Перевод перенесёт npm run i18n:move')
  process.exitCode = 1
}
