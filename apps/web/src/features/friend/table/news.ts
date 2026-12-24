// Что изменилось в партии и что об этом сказать.
import { otherColor } from '@tropa/go'
import { i18n } from '@tropa/i18n'
import type { GameView } from '@tropa/protocol'
import { seatName } from '../../../model/index.ts'

/** Сообщение, которое держится несколько секунд. */
export interface Flash {
  text: string
  ms: number
}

/** null: прежнее сообщение устарело. undefined: пусть остаётся. */
export function newsOf(was: GameView, game: GameView): Flash | null | undefined {
  const { t } = i18n.now
  const { you, moves, phase } = game
  if (was.phase === 'wait' && phase === 'play') {
    const foe = seatName(you && game.players[otherColor(you)])
    return {
      text: you ? t('{foe} за доской. Партия началась.', { foe }) : t('Место занято, вы смотрите партию.'),
      ms: 6000,
    }
  }
  const more = moves.length - was.moves.length
  if (more > 0) return passNews(game)
  if (more < 0) return { text: t('Ход вернули.'), ms: 4000 }
  if (was.phase === 'score' && phase === 'play') return { text: t('Играем дальше.'), ms: 5000 }
  if (was.undo && !game.undo && phase === 'play' && was.undo.by === you)
    return { text: t('Соперник не согласился вернуть ход.'), ms: 5000 }
  return presenceNews(was, game)
}

function passNews({ moves, you, phase, players }: GameView): Flash | null {
  const { t } = i18n.now
  const last = moves.at(-1)!
  if (last.p || last.c === you || phase !== 'play') return null
  const foe = seatName(players[last.c])
  const text = you
    ? t('{foe} пасует. Если выгодных ходов нет, пасуйте тоже.', { foe })
    : t('{foe} пасует.', { foe })
  return { text, ms: 9000 }
}

/** Соперник встал из-за доски или вернулся. */
function presenceNews(was: GameView, { you, players, phase }: GameView): Flash | undefined {
  const { t } = i18n.now
  if (!you || phase === 'end') return undefined
  const now = players[otherColor(you)]
  const before = was.players[otherColor(you)]
  if (!now || !before || now.on === before.on) return undefined
  const foe = seatName(now)
  const text = now.on
    ? t('{foe} снова за доской.', { foe })
    : t('{foe} сейчас не за доской. Партия ждёт.', { foe })
  return { text, ms: 6000 }
}
