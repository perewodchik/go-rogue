import type { Point } from '@tropa/go'
import { type MouseEvent, useEffect, useState } from 'react'
import type { Match, PlayCard } from '../match.ts'
import type { SimOptions } from './scenarios.ts'

export interface Aim {
  point: Point | null
  /** Прицел стоит там, куда правила пускают. */
  canPut: boolean
  /** Сейчас ход человека. */
  isMine: boolean
  move(dx: number, dy: number): void
  confirm(): void
  /** Передумал: прицел снят, снова видны кнопки партии. */
  drop(): void
}

/** Ход в два шага: прицел и подтверждение. Мышью второй щелчок по тому же пункту тоже ставит камень. */
export function useAim(
  { game, table }: Match,
  card: PlayCard | null,
  {
    options,
    isHeld,
  }: { options: SimOptions; /** Рядом о чём-то спрашивают: доска подождёт. */ isHeld: boolean },
) {
  const [point, setPoint] = useState<Point | null>(null)
  const isMine = !!card && !card.busy && !isHeld && card.turn === game.me
  const isOn = options.confirm && isMine
  // Помощь и пас сбрасывают прицел на столе.
  useEffect(() => setPoint(isOn ? table.aimed : null), [card, isOn, table])
  const aimAt = (next: Point | null) => setPoint(table.aimAt(next))
  const canPut = isOn && !!point && !game.board.refusal(game.me, point)
  const confirm = () => {
    if (!canPut) return
    table.choose(point)
    setPoint(null)
  }
  const aim: Aim = {
    point,
    canPut,
    isMine,
    move: (dx, dy) => isMine && aimAt(table.moveCursor(dx, dy)),
    confirm,
    drop: () => aimAt(null),
  }
  return {
    aim,
    /** Щелчок по столу. Во время подсчёта и разбора доска отвечает сама. */
    onClickCapture(event: MouseEvent) {
      if (!options.confirm || !card) return
      event.stopPropagation()
      if (!isMine) return
      const next = table.pick(event.clientX, event.clientY)
      const isMouse = (event.nativeEvent as PointerEvent).pointerType === 'mouse'
      if (isMouse && next && next === point) confirm()
      else aimAt(next)
    },
    /** Стрелки на клавиатуре двигает сама доска, прицел идёт следом. */
    onKeyDown: () => {
      if (isOn && table.aimed) aimAt(table.aimed)
    },
  }
}
