// Доска, два бота и шанс чёрных. Живая партия и запись выглядят одинаково.
import { type Color, type Move, otherColor } from '@tropa/go'
import { useI18n } from '@tropa/i18n'
import { StoneDot } from '@tropa/ui'
import type { ReactNode } from 'react'
import { Players, PlayersStatus } from '../../../table/index.ts'
import type { ArenaState } from '../core/arena.ts'
import { ladder } from '../core/bots.ts'
import type { PlayedGame } from '../core/ledger.ts'
import { boardAfter, turnAfter, unpackMoves } from '../core/moves.ts'
import { nameOf, type PlayerId } from '../core/players.ts'
import { PlayerFace } from '../PlayerFace.tsx'
import { resultText } from '../texts.ts'
import { ChanceBar } from './ChanceBar.tsx'
import styles from './Stage.module.css'
import { WatchBoard } from './WatchBoard.tsx'

export interface Scene {
  size: number
  black: PlayerId
  white: PlayerId
  /** Ходы, которые уже на доске. */
  moves: Move[]
  /** null: в записи шансов нет. */
  chance: number | null
  /** Есть, когда на доске конец партии. */
  result: PlayedGame | null
}
/** size: какая доска ждёт, пока никто не играет. */
export function fromLive({ live, pairing }: ArenaState, size: number): Scene {
  if (live) return live
  return { size, black: ladder[0]!, white: ladder[1]!, ...pairing, moves: [], chance: null, result: null }
}
export const fromRecord = (game: PlayedGame, at: number): Scene => ({
  size: game.size,
  black: game.black,
  white: game.white,
  moves: unpackMoves(game.moves).slice(0, at),
  chance: null,
  result: at === game.count ? game : null,
})

/** children: чем управляют партией. */
export function Stage({ scene, children }: { scene: Scene; children: ReactNode }) {
  const { t } = useI18n()
  const { moves, chance, result } = scene
  const turn = turnAfter(moves.length)
  const board = boardAfter(moves, scene.size)
  const plate = (color: Color) => {
    const who = color === 'B' ? scene.black : scene.white
    return {
      name: t(nameOf(who)),
      note: t('снято: {k}', { k: board.capturedBy(color) }),
      mark: <Seat who={who} color={color} />,
    }
  }
  return (
    <div className={styles['stage']}>
      <WatchBoard key={scene.size} moves={moves} size={scene.size} />
      <div className={styles['side']}>
        <Players
          className={styles['players']}
          plates={{ B: plate('B'), W: plate('W') }}
          bottom="W"
          active={result ? result.winner : moves.length ? turn : null}
        >
          <PlayersStatus>{statusText(moves, result, t)}</PlayersStatus>
        </Players>
        {chance !== null && <ChanceBar chance={chance} />}
        {children}
      </div>
    </div>
  )
}

function statusText(moves: Move[], result: PlayedGame | null, t: ReturnType<typeof useI18n>['t']): string {
  if (result) return `${t('Ход {k}', { k: moves.length })}. ${resultText(result)}`
  if (!moves.length) return t('Доска пуста, первыми ходят чёрные.')
  const last = moves.at(-1)!
  const passed = last.point ? '' : ` ${last.color === 'B' ? t('Чёрные пасуют.') : t('Белые пасуют.')}`
  const next = otherColor(last.color) === 'B' ? t('Ходят чёрные.') : t('Ходят белые.')
  return `${t('Ход {k}', { k: moves.length })}.${passed} ${next}`
}

function Seat({ who, color }: { who: PlayerId; color: Color }) {
  return (
    <span className={styles['seat']}>
      <PlayerFace who={who} className={styles['face']} />
      <StoneDot color={color} className={styles['stone']} />
    </span>
  )
}
