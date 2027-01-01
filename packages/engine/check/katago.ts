// KataGo для замеров: одна программа отвечает на вопросы всех, кто играет.
import { spawn } from 'node:child_process'
import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { createInterface } from 'node:readline'
import type { Color, Point } from '@tropa/go'

const HOME = resolve(import.meta.dirname, '../../../apps/server/katago')
const PROGRAM = process.env.TROPA_KATAGO ?? resolve(HOME, 'bin/katago')
export const MODEL = process.env.TROPA_KATAGO_MODEL ?? resolve(HOME, 'model.bin.gz')
export const WORK = resolve(import.meta.dirname, '../../../.work')
const LETTERS = 'ABCDEFGHJKLMNOPQRST'

export interface Question {
  size: number
  komi: number
  moves: [Color, Point | null][]
  visits: number
  /** За кого ходит «человеческая» сеть: rank_10k это 10 кю. */
  profile?: string | undefined
}
export interface Answer {
  /** Доля каждого пункта по строкам доски, последним пас. Запрещённые ходы меньше нуля. */
  policy: number[]
  /** На сколько очков впереди чёрные. */
  lead: number
}

export const gtpOf = (point: Point | null, size: number): string =>
  point ? LETTERS[point.charCodeAt(0) - 97]! + (size - (point.charCodeAt(1) - 97)) : 'pass'
export function pointOf(text: string, size: number): Point | null {
  if (/^pass$/i.test(text)) return null
  const row = size - Number(text.slice(1))
  return String.fromCharCode(97 + LETTERS.indexOf(text[0]!.toUpperCase()), 97 + row) as Point
}

/** Запускает программу. Вопрос и ответ на языке KataGo, номер вопроса ставим здесь. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function launchKatago(model = MODEL): (question: object) => Promise<any> {
  mkdirSync(WORK, { recursive: true })
  const config = resolve(WORK, 'rank.cfg')
  writeFileSync(
    config,
    'logDir = .work/katago-logs\nnumAnalysisThreads = 24\nnumSearchThreadsPerAnalysisThread = 1\n' +
      'nnMaxBatchSize = 32\nreportAnalysisWinratesAs = BLACK\n',
  )
  const program = existsSync(PROGRAM) ? PROGRAM : `${PROGRAM}.exe`
  const child = spawn(program, ['analysis', '-config', config, '-model', model], {
    stdio: ['pipe', 'pipe', 'ignore'],
  })
  process.on('exit', () => child.kill())
  child.on('exit', (code) => {
    throw new Error(`KataGo остановился: ${code}`)
  })
  let last = 0
  const waiting = new Map<string, (answer: unknown) => void>()
  createInterface({ input: child.stdout }).on('line', (line) => {
    const answer = JSON.parse(line)
    if (answer.error) throw new Error(`KataGo: ${answer.error}`)
    waiting.get(answer.id)?.(answer)
    waiting.delete(answer.id)
  })
  return (question) =>
    new Promise((done) => {
      const id = String(++last)
      waiting.set(id, done)
      child.stdin.write(`${JSON.stringify({ id, ...question })}\n`)
    })
}

export const RULES = { ko: 'SIMPLE', scoring: 'AREA', tax: 'NONE', suicide: false, whiteHandicapBonus: '0' }

export function startKatago(model = MODEL): (question: Question) => Promise<Answer> {
  const ask = launchKatago(model)
  return async ({ size, komi, moves, visits, profile }) => {
    const { policy, rootInfo } = await ask({
      boardXSize: size,
      boardYSize: size,
      moves: moves.map(([color, point]) => [color, gtpOf(point, size)]),
      initialPlayer: 'B',
      komi,
      rules: RULES,
      maxVisits: visits,
      includePolicy: true,
      // Люди отвечают на последний ход: без истории сеть этого не видит.
      ...(profile && { overrideSettings: { humanSLProfile: profile, ignorePreRootHistory: false } }),
    })
    return { policy, lead: rootInfo.scoreLead }
  }
}
