// Тропа прототипа: ветки с записками соперников, его сценки и доска. В приложении их больше нет или они
// нарисованы заново, а дорогу и пейзаж по-прежнему сверяем с образцами, где они были.
import { readFileSync } from 'node:fs'

interface OldBranch {
  at: string
  look: string
  t: string
  nodes: object[]
}
type Draw = (...args: never[]) => string
interface OldTropa {
  districts: { id: string; branches?: OldBranch[] }[]
  draw: { goban: Draw; scene: Record<string, () => string> }
}

const PROTOTYPE = 'design/concepts/tropa/js'
const Tropa = { state: { done: {}, notes: [] }, on() {}, save() {} } as unknown as OldTropa
for (const file of ['data/content', 'data/world', 'data/scenery'])
  new Function('window', 'Tropa', readFileSync(`${PROTOTYPE}/${file}.js`, 'utf8'))({ Tropa }, Tropa)

export const oldGoban = Tropa.draw.goban
export const oldScenes = Tropa.draw.scene

const isNotes = ({ nodes }: OldBranch): boolean => nodes.some((node) => 'notes' in node)
export const oldBranchesOf = (district: string): OldBranch[] =>
  Tropa.districts.find(({ id }) => id === district)?.branches ?? []
/** Ветка «Записки Мики» и подобные: теперь записки лежат в карточке соперника, замечание 19. */
export const oldNotesBranches = (district: string): OldBranch[] => oldBranchesOf(district).filter(isNotes)

/** Названия этих веток на других языках: из словарей приложения они ушли вместе с ветками. */
export function oldWord(lang: string, word: string): string {
  if (lang === 'ru') return word
  const words: Record<string, string> = {}
  const i18n = { add: (_: string, part: object) => Object.assign(words, part) }
  new Function('Tropa', readFileSync(`${PROTOTYPE}/i18n/${lang}/world.js`, 'utf8'))({ i18n })
  return words[word]!
}
