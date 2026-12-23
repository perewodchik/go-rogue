// npm run content: собирает packages/content/src/data из curriculum/ и build/source.
import { saveData } from './json.ts'
import { buildLessons } from './lessons.ts'
import { buildPositions, buildProblems, countTopics } from './problems.ts'
import { buildProgram } from './program.ts'
import { verifyLessons, verifyPositions, verifyProblems } from './verify.ts'

const problemsFound: string[] = []
const report = (problem: string) => problemsFound.push(problem)

const lessons = buildLessons()
const problems = buildProblems()
const positions = buildPositions()
verifyLessons(lessons, report)
verifyProblems(problems, lessons, report)
verifyPositions(positions, lessons, report)

if (problemsFound.length) {
  for (const problem of problemsFound) console.error(problem)
  console.error(`Ошибок: ${problemsFound.length}. Данные не записаны.`)
  process.exit(1)
}
saveData('lessons', lessons)
saveData('problems', problems)
saveData('positions', positions)
saveData('program', buildProgram(new Set(lessons.map(({ id }) => id))))
saveData('problem-counts', countTopics())
const count = Object.values(problems).flat().length
console.log(`Уроков ${lessons.length}, задач ${count}, позиций ${positions.length}. Все позиции проверены.`)
