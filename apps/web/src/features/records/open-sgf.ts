// Открыть файл SGF. Запись остаётся в истории: второй раз файл искать не придётся.
import { parseSgf, SgfError, type SgfProblem } from '@tropa/go'
import { i18n } from '@tropa/i18n'
import { addGame, phraseText } from '../../model/index.ts'
import { open, type Replay } from '../../nav/index.ts'
import { fromSgf } from './replays.ts'

const PROBLEMS: Record<SgfProblem, string> = {
  'not-sgf': 'Это не похоже на запись SGF',
  size: 'Доска такого размера не поддерживается',
  'no-moves': 'В этой записи нет ходов',
}
export const sgfProblem = (error: unknown): string =>
  error instanceof SgfError ? i18n.now.t(PROBLEMS[error.problem]) : (error as Error).message

/** Один и тот же файл это одна строка истории. */
function numberOf(text: string): string {
  let hash = 5381
  for (let i = 0; i < text.length; i++) hash = ((hash * 33) ^ text.charCodeAt(i)) >>> 0
  return `sgf-${hash.toString(36)}`
}

function remember({ setup: { size: n, black, white }, moves, players, komi, result }: Replay): void {
  if (!moves.length) return
  const setup = { b: black, w: white }
  const log = moves.map(({ color, point }): [typeof color, typeof point] => [color, point])
  addGame({
    kind: 'sgf',
    who: `${phraseText(players.B.name)} – ${phraseText(players.W.name)}`,
    won: null,
    sum: result || '',
    n,
    me: null,
    id: numberOf(JSON.stringify([n, setup, log])),
    rec: { komi, me: null, setup, log, black: players.B, white: players.W },
  })
}

export async function openSgf(file: File): Promise<void> {
  const replay = fromSgf(parseSgf(await file.text()))
  remember(replay)
  open({ kind: 'replay', replay })
}
