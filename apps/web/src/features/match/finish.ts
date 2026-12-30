// Партия закончена: счёт с соперником, фора на будущее, запись, пройденный шаг и записка.
import { type Note, people } from '@tropa/content'
import type { Score } from '@tropa/go'
import { i18n, type Message } from '@tropa/i18n'
import {
  addGame,
  duelRecord,
  finishStep,
  getSaved,
  giveNote,
  isDone,
  nextNote,
  record,
  setDuelRecord,
} from '../../model/index.ts'
import { markFresh } from '../../nav/index.ts'
import { type HandicapRule, nextHandicap } from './handicap-rule.ts'
import type { Match } from './match.ts'
import { positionIndex } from './terms.ts'
import { SIGNATURE_WINS } from './texts.ts'

export interface Outcome {
  won: boolean
  tie: boolean
  /** На сколько очков. Есть только после подсчёта. */
  margin: number
  score: Score | null
  sum: Message
  /** Что стало с форой, словами. */
  handicap: string
  note: Note | undefined
  /** Хозяин доски поставил подпись. */
  signed: boolean
  /** Шаг пройден или был пройден раньше. */
  cleared: boolean
}

export function finishMatch(match: Match, score: Score | null): Outcome {
  const { game } = match
  const { terms, me } = game
  const { won, tie, margin } = resultOf(match, score)
  const outcome = { won, tie, margin, score, sum: sumOf(match, score, won) }
  if (terms.simulated)
    return {
      ...outcome,
      handicap: '',
      note: won && !terms.foeName ? nextNote(getSaved(), terms.rival, game.board.size) : undefined,
      signed: false,
      cleared: false,
    }
  const handicap = tie ? '' : countResult(match, won)
  const index = positionIndex(terms.id)
  addGame({
    kind: 'bot',
    foe: terms.rival,
    won,
    sum: outcome.sum as { t: string },
    n: game.board.size,
    me,
    rec: {
      komi: game.komi,
      me,
      setup: { b: [...game.setup.black], w: [...game.setup.white] },
      log: game.log.map(({ c, p }) => [c, p || null]),
    },
  })
  if (index !== null) record({ type: 'position', index, won })
  return { ...outcome, handicap, ...moveOn(match, won) }
}

function resultOf({ game, ending }: Match, score: Score | null) {
  if (score) {
    const lead = score[game.me].all - score[game.rival].all
    return { won: lead > 0, tie: !lead, margin: Math.abs(lead) }
  }
  const won = ending === 'resign' || (ending === 'first' && game.log.at(-1)?.c === game.me)
  return { won, tie: false, margin: 0 }
}

/** Итог словами: его читают и в истории партий, поэтому лежит ключ и значения. */
function sumOf({ game, ending, rival }: Match, score: Score | null, won: boolean): Message {
  const foe = game.terms.foeName ?? people[rival].name
  if (score) return { t: 'Вы {a}, {foe} {b}', v: { a: score[game.me].all, foe, b: score[game.rival].all } }
  if (ending === 'flag') return { t: 'Вы сдались' }
  if (ending === 'resign') return { t: '{foe} сдаётся', v: { foe } }
  return won ? { t: 'Первый камень снят, и он ваш' } : { t: '{foe} снимает камень раньше', v: { foe } }
}

function countResult({ game }: Match, won: boolean): string {
  const { terms, board } = game
  const old = duelRecord(getSaved(), terms.id)
  const counted = won ? { ...old, w: old.w + 1 } : { ...old, l: old.l + 1 }
  const isOnTrail = !terms.free && !terms.start && !terms.first
  const rule = isOnTrail ? nextHandicap(counted, won, board.size, terms.komi) : null
  setDuelRecord(terms.id, rule?.record ?? counted)
  return rule?.changed ? handicapText(rule.changed) : ''
}
function handicapText({ better, handicap: n }: NonNullable<HandicapRule['changed']>): string {
  const { t, num } = i18n.now
  if (!better && n === 1)
    return t('Три поражения подряд: в следующей партии коми будет всего {k}.', { k: num(0.5) })
  if (!better)
    return t(
      'Три поражения подряд: в следующей партии у вас фора {n} камень.|Три поражения подряд: в следующей партии у вас фора {n} камня.|Три поражения подряд: в следующей партии у вас фора {n} камней.',
      { n },
    )
  if (n > 1)
    return t(
      'Три победы подряд: фора теперь {n} камень.|Три победы подряд: фора теперь {n} камня.|Три победы подряд: фора теперь {n} камней.',
      { n },
    )
  return n
    ? t('Три победы подряд: дальше без камней форы, коми {k}.', { k: num(0.5) })
    : t('Три победы подряд: дальше без форы.')
}

/** Пройден ли шаг и что за это дают. Записку соперник отдаёт за победу, и на тропе, и в свободной партии. */
function moveOn({ game: { terms }, rival }: Match, won: boolean) {
  const { id, start, free, boss, size } = terms
  const wins = duelRecord(getSaved(), id).w
  const cleared = start ? won : !boss || wins >= SIGNATURE_WINS
  const isNew = !free && !start && !isDone(getSaved(), id)
  if (cleared && !free) {
    finishStep(id)
    if (isNew) markFresh(id)
  }
  const note = !won || start ? undefined : nextNote(getSaved(), rival, size, free ? undefined : id)
  if (note) giveNote(note)
  return { cleared, note, signed: boss && cleared && isNew }
}
