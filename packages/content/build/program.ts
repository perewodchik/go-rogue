// Вся программа: ступени, разделы, уроки. Источник: docs/learning/01-program.md.
import type { Stage } from '../src/types.ts'
import { readText } from './sources.ts'

const withoutLinks = (text: string) => text.replace(/\[(.+?)\]\(.+?\)/g, '$1')

export function buildProgram(ready: Set<string>): Stage[] {
  const stages: Stage[] = []
  for (const line of readText('docs/learning/01-program.md').split(/\r?\n/)) readLine(line, stages, ready)
  for (const stage of stages) stage.sections = stage.sections.filter((section) => section.lessons.length)
  return stages
}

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
  const lesson = /^\| (\d\.\d\d) \| (.+?) \| (.+?) \|/.exec(line)
  if (kyu) stage.kyu = kyu[1]!
  else if (exam) stage.exam = exam[1]!
  else if (section) stage.sections.push({ title: section[1]!, lessons: [] })
  else if (lesson) {
    const [, id, title] = lesson as unknown as [string, string, string]
    stage.sections.at(-1)?.lessons.push({ id, title: withoutLinks(title), ready: ready.has(id) })
  }
}
