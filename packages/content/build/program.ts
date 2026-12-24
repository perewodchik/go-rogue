// Вся программа: ступени, разделы, уроки. Источник: docs/learning/01-program.md.
import type { Stage } from '../src/types.ts'
import { readText } from './sources.ts'

const PROGRAM = 'docs/learning/01-program.md'
const withoutLinks = (text: string) => text.replace(/\[(.+?)\]\(.+?\)/g, '$1')

export function buildProgram(ready: Set<string>): Stage[] {
  const stages: Stage[] = []
  for (const line of readText(PROGRAM).split(/\r?\n/)) readLine(line, stages, ready)
  for (const stage of stages) stage.sections = stage.sections.filter((section) => section.lessons.length)
  return stages
}

const ROW = /^\| (\d\.\d\d) \| (.+?) \| (.+?) \|/
/** Название урока и чему он учит. */
export const lessonNames = (): Map<string, { title: string; skill: string }> =>
  new Map(
    readText(PROGRAM)
      .split(/\r?\n/)
      .flatMap((line) => {
        const row = ROW.exec(line)
        return row ? [[row[1]!, { title: withoutLinks(row[2]!), skill: withoutLinks(row[3]!) }]] : []
      }),
  )

function readLine(line: string, stages: Stage[], ready: Set<string>): void {
  const heading = /^## (\d)\. (.+)/.exec(line)
  if (heading) {
    stages.push({ number: Number(heading[1]), title: heading[2]!, exam: '', kyu: '', sections: [] })
    return
  }
  const stage = stages.at(-1)
  if (!stage) return
  const kyu = /^(\d+–\d+ кю)\./.exec(line)
  const exam = /^\*\*Экзамен:\*\* (.+)/.exec(line)
  const section = /^### (.+)/.exec(line)
  const lesson = ROW.exec(line)
  if (kyu) stage.kyu = kyu[1]!
  else if (exam) stage.exam = exam[1]!
  else if (section) stage.sections.push({ title: section[1]!, lessons: [] })
  else if (lesson) {
    const [, id, title] = lesson as unknown as [string, string, string]
    stage.sections.at(-1)?.lessons.push({ id, title: withoutLinks(title), ready: ready.has(id) })
  }
}
