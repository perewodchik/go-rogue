// npm run content: собирает packages/content/src/data из curriculum/ и build/source.
import { chooseArticles } from './articles.ts'
import { countTopics } from './collection.ts'
import { saveData } from './json.ts'
import { buildLessons } from './lessons.ts'
import { buildManual } from './manual.ts'
import { readNumbers, saveNumbers } from './numbers.ts'
import { buildNotes } from './notes.ts'
import { buildPositions, buildProblems } from './problems.ts'
import { buildProgram } from './program.ts'
import { verifyDiagram, verifyLessons, verifyPositions, verifyProblems } from './verify.ts'

const problemsFound: string[] = []
const report = (problem: string) => problemsFound.push(problem)

const numbers = readNumbers()
const lessons = buildLessons()
const problems = buildProblems(numbers, report)
const positions = buildPositions(numbers, report)
verifyLessons(lessons, report)
verifyProblems(problems, lessons, report)
verifyPositions(positions, lessons, report)
const notes = buildNotes(numbers)
for (const { title, parts = [] } of notes)
  for (const part of parts) if (typeof part !== 'string') verifyDiagram(`записка «${title}»`, part, report)
const manual = await buildManual(report)

stopIfWrong()
saveNumbers(numbers)
saveData('lessons', lessons)
saveData('problems', problems)
saveData('positions', positions)
saveData('program', buildProgram(new Set(lessons.map(({ id }) => id))))
saveData('problem-counts', countTopics())
saveData('notes', notes)
saveData('manual', manual)
saveData('page-index', Object.fromEntries(manual.pages.map(({ id, title, lead }) => [id, { title, lead }])))
saveData('articles', chooseArticles(manual.pages))

// Ссылки смотрим в том, что приложение загрузит: поэтому после записи.
const { verifyLinks } = await import('./verify-links.ts')
verifyLinks(manual, notes, report)
stopIfWrong()

const count = Object.values(problems).flat().length
console.log(
  `Уроков ${lessons.length}, задач ${count}, страниц учебника ${manual.pages.length}, записок ${notes.length}.`,
)
console.log('Все позиции и ссылки проверены.')

function stopIfWrong(): void {
  if (!problemsFound.length) return
  for (const problem of problemsFound) console.error(problem)
  console.error(`Ошибок: ${problemsFound.length}.`)
  process.exit(1)
}
