// Проверяет всё, что игра говорит о позициях: node curriculum/cho/audit.ts [cho|senseis] [номера] [data]
//
// Проходит каждое записанное дерево ответов и заново доказывает каждое утверждение, на котором стоят тексты
// apps/web/src/features/life/words.ts: «белые мертвы», «дошло до ко», «уже не спасти», «два глаза», подсказку.
import { readFileSync } from 'node:fs'
import { Board, type Point } from '../../packages/go/src/index.ts'
import type { Stand, Worth } from './judge.ts'
import { hintOf, judgeOf, type Packed, type Source } from './solve.ts'
import type { Answer } from './tree.ts'

const LIMIT = 30_000_000
const read = <T>(file: string) => JSON.parse(readFileSync(file, 'utf8')) as T
const [book = 'cho', only = '', folder = 'packages/content/src/data'] = process.argv.slice(2)
type Problem = Omit<Source, 'tune'> & { target?: string; worth: Worth; hint: string }
const tunesIn = book === 'cho' ? 'cho/problems.json' : 'senseis/life-tunes.json'
const tunes = new Map(read<Pick<Source, 'n' | 'tune'>[]>(`curriculum/${tunesIn}`).map(({ n, tune }) => [n, tune]))
const problems = read<Problem[]>(`${folder}/${book}-problems.json`)
const answers = new Map(read<Packed[]>(`${folder}/${book}-answers.json`).map((own) => [own.n, own]))
const wanted = only ? new Set(only.split(',').map(Number)) : null
const split = (points: string) => points.split(' ')

/** Что не так с задачей. Пусто: всё сказанное правда. */
function audit({ worth: top, hint, target, ...problem }: Problem): string[] {
  const { goal, n } = problem
  const tune = { ...tunes.get(n), ...(target && { stones: target }) }
  const judge = judgeOf({ ...problem, tune }, LIMIT)
  const { me, rival } = judge
  const turns = answers.get(n)!.turns as Record<string, Answer>[]
  const wrong = new Set<string>()
  const bent = tune.bent ? split(tune.bent) : []
  /** Точная цена: изогнутая четвёрка в углу это смерть. */
  const priceOf = (stand: Stand, side: typeof me): Worth => {
    const worth = judge.worth(stand, side, 4)
    return goal === 'kill' && worth === 2 && judge.worth(stand, side, 3) === 3 ? 3 : worth
  }
  const isDead = (worth: Worth) => worth >= 3
  const seen = new Set<string>()

  const walk = (stand: Stand, at: number, isStraight: boolean, before: Worth, line: string) => {
    const key = [at, stand[0].low, stand[0].high, stand[0].ko, isStraight].join()
    if (seen.has(key)) return
    seen.add(key)
    for (const [points, answer] of Object.entries(turns[at]!))
      for (const point of split(points)) check(stand, point, answer, isStraight, before, `${line} ${point}`)
  }
  function check(stand: Stand, point: Point, answer: Answer, isStraight: boolean, before: Worth, line: string) {
    const say = (text: string) => wrong.add(`${line.trim()}: ${text}`)
    const next = judge.move(stand, point === 'else' ? null : point, me, 'walled')
    if (!next) return say('ход невозможен')
    const isBent = isStraight && stand === judge.start && bent.includes(point)
    const worth = isBent ? 3 : priceOf(next, rival)
    const isSame = worth === before || (isDead(worth) && isDead(before)) || (!!answer.bent && worth >= 2)
    if (isStraight && !!answer.good !== isSame) say(`верный ${!!answer.good}, а цена ${worth} из ${before}`)
    const after = answer.reply ? judge.move(next, answer.reply, rival) : judge.move(next, null, rival)
    if (!after) return say(`ответ ${answer.reply} невозможен`)
    const { end, eyes, reply } = answer
    if (!answer.good && !end && priceOf(after, me) > worth) say(`ответ ${reply} не лучший`)
    if (eyes && !judge.eyes(reply ? after : next)) say('двух глаз ещё нет')
    if (end === 'done' && !isDead(worth) && !answer.bent && !isBent) say(`«готово», а цена ${worth}`)
    if (end === 'lost' && priceOf(after, me) > 0) say(`«уже не выйдет», а цена ${priceOf(after, me)}`)
    if (end === 'ko') {
      const left = Math.max(worth, reply ? priceOf(after, me) : 0)
      if (left === 0 || isDead(left as Worth)) say(`«ко», а цена ${left}`)
    }
    if (answer.next !== undefined) walk(after, answer.next, isStraight && !!answer.good, isStraight && answer.good ? before : worth, `${line} ${reply ?? '-'}`)
  }

  const real = Math.max(...judge.tries(judge.start).map(({ point, next }) => (point && bent.includes(point) ? 3 : priceOf(next, rival)))) as Worth
  if (real !== top && !(isDead(real) && isDead(top))) wrong.add(`цена задачи ${top}, а выходит ${real}`)
  walk(judge.start, 0, true, top, '')
  const good = Object.entries(turns[0]!).flatMap(([points, own]) => (own.good ? split(points) : [])).filter((point) => point !== 'else')
  const own = hintOf(judge, good, Board.from({ size: 19, black: split(problem.black), white: split(problem.white) }))
  if (top >= 3 && own !== hint) wrong.add(`подсказка ${hint}, а верна ${own}`)
  return [...wrong]
}

let many = 0
let bad = 0
for (const problem of problems) {
  if (wanted && !wanted.has(problem.n)) continue
  many++
  try {
    const wrong = audit(problem)
    if (!wrong.length) continue
    bad++
    console.log(`${problem.n}: ${wrong.slice(0, 4).join('; ')}${wrong.length > 4 ? ` … всего ${wrong.length}` : ''}`)
  } catch (error) {
    bad++
    console.log(`${problem.n}: не проверена, ${(error as Error).message}`)
  }
}
console.log(`Проверено ${many}, с вопросами ${bad}`)
