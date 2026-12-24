// Итог партии с человеком. Хранится ключом с подстановками: в истории его прочтут на другом языке.
import { type Color, otherColor } from '@tropa/go'
import type { Message } from '@tropa/i18n'
import type { GameResult } from '@tropa/protocol'
import { wonBy } from './words.ts'

/** me: за кого играл тот, кому показываем. foe: имя соперника. */
export function resultMessage(result: GameResult, me: Color | null | undefined, foe: string): Message {
  if (result.by === 'cancel') return { t: 'Партию отменили' }
  const { winner } = result
  if (!winner) return { t: 'Ничья' }
  const isBlack = winner === 'B'
  if (result.by === 'score') {
    if (!me || !result.count) return wonBy(isBlack, result.diff)
    const [mine, theirs] = [result.count[me].all, result.count[otherColor(me)].all]
    return { t: 'Вы {a}, {foe} {b}', v: { a: mine, foe, b: theirs } }
  }
  if (result.by === 'time') return { t: isBlack ? 'Чёрные выиграли по времени' : 'Белые выиграли по времени' }
  if (me) return winner === me ? { t: '{foe} сдаётся', v: { foe } } : { t: 'Вы сдались' }
  return { t: isBlack ? 'Чёрные выиграли, белые сдались' : 'Белые выиграли, чёрные сдались' }
}
