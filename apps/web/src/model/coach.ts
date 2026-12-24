// Советчик: сильная программа на сервере. Нет сервера или программы: null, и думает свой движок.
import type { EngineMove } from '@tropa/engine'
import type { Board, Color } from '@tropa/go'
import type { Advice, AdvicePosition } from '@tropa/protocol'
import { hasServer, request } from '../platform/index.ts'

export interface CoachMove extends EngineMove {
  /** На сколько очков впереди тот, кто ходит. */
  lead: number
}
export interface Question {
  board: Board
  color: Color
  komi: number
}

/** Дольше ждать нельзя: человек смотрит на доску. */
const PATIENCE = 6000
/** Разбор спрашивает всю партию сразу, позиция на M2 занимает около 250 мс. */
const PATIENCE_EACH = 400
/** Сервер ответил, что программы нет: до перезагрузки страницы не спрашиваем. */
let isAway = false

/** Будит программу заранее: загрузка занимает несколько секунд. */
export function wakeCoach(): void {
  void send([], 1)
}

/** Ответы по порядку вопросов или null, если думать придётся самим. */
export async function askCoach(
  questions: Question[],
  visits: number,
  signal?: AbortSignal,
): Promise<CoachMove[] | null> {
  const late = new Promise<null>((done) => {
    const timer = setTimeout(() => done(null), PATIENCE + questions.length * PATIENCE_EACH)
    signal?.addEventListener('abort', () => (clearTimeout(timer), done(null)), { once: true })
  })
  const advice = await Promise.race([send(questions.map(positionOf), visits), late])
  return advice && advice.map(toMove)
}

async function send(positions: AdvicePosition[], visits: number): Promise<Advice[] | null> {
  if (isAway || !hasServer()) return null
  const answer = await request('POST /api/advice', { positions, visits }).catch(() => null)
  if (answer && !answer.advice) isAway = true
  return answer?.advice ?? null
}

function positionOf({ board, color, komi }: Question): AdvicePosition {
  return { size: board.size, ...board.stones(), turn: color, ko: board.ko, komi }
}

function toMove({ win, lead, moves }: Advice): CoachMove {
  const candidates = moves.flatMap(({ point, visits, win }) => (point ? [{ point, visits, win }] : []))
  const visits = moves.reduce((sum, move) => sum + move.visits, 0)
  return { point: moves[0]?.point ?? null, win, lead, visits, candidates }
}
