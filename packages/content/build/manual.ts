// Учебник: страницы написаны в curriculum/textbook, содержание и правила в docs/learning/13-textbook.md.
import { readdirSync } from 'node:fs'
import type { Manual, ManualPage, ManualPair, ManualStep } from '../src/book-types.ts'
import { type MapDiagram, readMap } from './diagram-map.ts'
import type { Report } from './verify.ts'

interface StepSource {
  say?: string
  d?: MapDiagram
  t?: string
  more?: (string | MapDiagram)[]
  verdict?: ManualStep['verdict']
}
interface PageSource {
  id: string
  t: string
  lead: string
  topic?: string
  from?: string
  view?: ManualPage['view']
  pairs?: ManualPair[]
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
  const toStep = ({ say = '', d, t, more, verdict }: StepSource, name: string): ManualStep => {
    if (!say && !d) report(`${where}: пустой ${name}`)
    if (!t && source.view === 'article' && name !== 'ошибка') report(`${where}: ${name} без подзаголовка`)
    const read = (map: MapDiagram) => readMap(map, `${where}, ${name}`, report)
    return {
      text: say,
      ...(d && { diagram: read(d) }),
      ...(t && { title: t }),
      ...(verdict && { verdict }),
      ...(more && { more: more.map((part) => (typeof part === 'string' ? part : read(part))) }),
    }
  }
  if (source.view === 'compare') checkPairs(source, where, report)
  return {
    id: source.id,
    part,
    title: source.t,
    lead: source.lead,
    ...(topic && { topic }),
    ...(from && { from }),
    ...(source.view && { view: source.view }),
    ...(source.pairs && { pairs: source.pairs }),
    steps: source.steps.map((step, i) => toStep(step, `шаг ${i + 1}`)),
    ...(miss && { mistake: toStep(miss, 'ошибка') }),
    practice: { lessons, problems: drills, positions: pos },
    neighbours: see,
  }
}

/** Каждый рисунок страницы стоит ровно в одном вопросе. */
function checkPairs({ pairs = [], steps, miss }: PageSource, where: string, report: Report): void {
  const items = [...steps, ...(miss ? [miss] : [])]
  const used = pairs.flatMap(({ good, bad, only }) => [good, bad, only].filter((i) => i !== undefined))
  if (used.sort((a, b) => a - b).join() !== items.map((_, i) => i).join())
    report(`${where}: в вопросах шаги ${used.join()}, а на странице их ${items.length}`)
  for (const { title, good, bad, only } of pairs)
    if ((only === undefined) === (good === undefined || bad === undefined))
      report(`${where}, «${title}»: нужны две доски или одна`)
}
