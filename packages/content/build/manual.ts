// Учебник: страницы написаны в curriculum/textbook, содержание и правила в docs/learning/13-textbook.md.
import { readdirSync } from 'node:fs'
import type { Manual, ManualPage, ManualStep } from '../src/book-types.ts'
import { type MapDiagram, readMap } from './diagram-map.ts'
import type { Report } from './verify.ts'

interface StepSource {
  say?: string
  d?: MapDiagram
}
interface PageSource {
  id: string
  t: string
  lead: string
  topic?: string
  from?: string
  steps: StepSource[]
  miss?: StepSource
  try?: { lessons?: string[]; drills?: string[]; pos?: number[] }
  see?: string[]
}
interface PartSource {
  id: string
  t: string
  about: string
  pages: PageSource[]
}

const FOLDER = new URL('../../../curriculum/textbook/', import.meta.url)

async function readParts(): Promise<PartSource[]> {
  const files = readdirSync(FOLDER).filter((file) => file.endsWith('.mjs'))
  const load = async (file: string) => (await import(new URL(file, FOLDER).href)).default as PartSource
  return Promise.all(files.sort().map(load))
}

export async function buildManual(report: Report): Promise<Manual> {
  const parts = await readParts()
  return {
    parts: parts.map(({ id, t, about, pages }) => ({
      id,
      title: t,
      about,
      pages: pages.map((page) => page.id),
    })),
    pages: parts.flatMap((part) => part.pages.map((page) => toPage(page, part.id, report))),
  }
}

function toPage(source: PageSource, part: string, report: Report): ManualPage {
  const where = `учебник, ${part}/${source.id}`
  const { topic, from, miss, see = [] } = source
  const { lessons = [], drills = [], pos = [] } = source.try ?? {}
  if (!source.steps.length || source.steps.length > 8) report(`${where}: шагов ${source.steps.length}`)
  const toStep = ({ say = '', d }: StepSource, name: string): ManualStep => {
    if (!say && !d) report(`${where}: пустой ${name}`)
    return { text: say, ...(d && { diagram: readMap(d, `${where}, ${name}`, report) }) }
  }
  return {
    id: source.id,
    part,
    title: source.t,
    lead: source.lead,
    ...(topic && { topic }),
    ...(from && { from }),
    steps: source.steps.map((step, i) => toStep(step, `шаг ${i + 1}`)),
    ...(miss && { mistake: toStep(miss, 'ошибка') }),
    practice: { lessons, problems: drills, positions: pos },
    neighbours: see,
  }
}
