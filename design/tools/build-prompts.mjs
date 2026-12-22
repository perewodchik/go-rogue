// Собирает готовые промпты: node design/tools/build-prompts.mjs
import { writeFileSync, existsSync } from 'node:fs'
import { styles } from './styles.mjs'
import { cast, sheets, screens } from './screens.mjs'

const out = new URL('../prompts/', import.meta.url)
const boards = new URL('../boards/', import.meta.url)
const testIds = ['03', '08', '05']
const devices = { '9:16': 'phone', '16:9': 'desktop', '3:4': 'tablet' }

const people = (s) => cast.filter((c) => c.match.test(s.body))
for (const s of screens) s.refs = [...new Set([...people(s).map((c) => c.sheet), ...s.refs])]

for (const s of screens) {
  const quoted = [...s.body.matchAll(/"([^"]+)"/g)].map((m) => m[1])
  const twice = quoted.filter((q, i) => quoted.indexOf(q) !== i)
  if (twice.length) throw new Error(`${s.id}: текст повторяется: ${twice}`)
  for (const r of s.refs) if (r.startsWith('board') ? !existsSync(new URL(`${r}.png`, boards)) : !sheets.some((x) => x.id === r)) throw new Error(`${s.id}: нет референса ${r}`)
}

const refLine = (r) => r.startsWith('board')
  ? 'The attached board image is the exact position. Keep every line, every stone, its colour and its intersection unchanged. Redraw only the materials in the style above.'
  : 'Use the attached character sheet for faces, hair, clothing and proportions.'

function prompt(style, s) {
  const sheet = s.id.startsWith('R')
  const refs = [...new Set(s.refs.map(refLine))]
  return [
    sheet ? `Create one ${s.ratio} image.` : `Create one ${s.ratio} image: a finished ${devices[s.ratio]} game screen, flat and front-facing, filling the whole frame.`,
    `STYLE\n${style.prompt}`,
    `CONTENT\n${s.body}`,
    !sheet && people(s).length && `CHARACTERS\n${people(s).map((c) => c.text).join('\n')}`,
    refs.length && `REFERENCES\n${refs.join('\n')}`,
    !sheet && `RULES\nRender only the text given in double quotes, each phrase once, in the language and spelling given. Every element listed above appears once, and nothing else is added. Text is at least 13 px and buttons are at least 48 px high on a 390 px wide phone. Plain areas stay plain. The setting is told through everyday objects, without decorative calligraphy, dragons, cherry blossom, torii gates, glow, sparkles or glass effects.`,
  ].filter(Boolean).join('\n\n')
}

const need = (s) => s.refs.length
  ? `Приложить: ${s.refs.map((r) => r.startsWith('board') ? `[${r}.png](../boards/${r}.png)` : `лист ${r}`).join(', ')}`
  : 'Без референсов'
const block = (style, s, level = '##', label = `${s.id}. ${s.title}`) => `${level} ${label}\n\nФормат ${s.ratio}. ${need(s)}.\n\n\`\`\`text\n${prompt(style, s)}\n\`\`\`\n`

for (const st of styles) {
  const text = `# ${st.id}. ${st.name}\n\n${st.pitch}\n\n**Риск:** ${st.risk}\n\nСначала сделайте листы R1 и R2, затем экраны.\n\n${[...sheets, ...screens].map((s) => block(st, s)).join('\n')}`
  writeFileSync(new URL(`${st.id}-${st.slug}.md`, out), text)
}

const test = testIds.map((id) => screens.find((s) => s.id === id))
writeFileSync(new URL('0-style-test.md', out), `# Выбор стиля\n\nПо три экрана на стиль: карта показывает мир, партия показывает читаемость, диалог показывает людей. Листы R1 и R2 на этом шаге не нужны.\n\n${styles.map((st) => `## ${st.id}. ${st.name}\n\n${st.pitch}\n\n**Риск:** ${st.risk}\n\n${test.map((s) => block(st, { ...s, refs: s.refs.filter((r) => r.startsWith('board')) }, '###', `${st.id}${s.id}. ${s.title}`)).join('\n')}`).join('\n')}`)
console.log(`стилей ${styles.length}, экранов ${screens.length}, листов ${sheets.length}, проба ${styles.length * test.length}`)
