import type { Point } from '@tropa/go'
import { type MouseEvent, useEffect, useState } from 'react'
import type { TableController } from '../TableController.ts'
import type { StageGame } from './types.ts'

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
interface AimFrom {
  game: StageGame
  /** Ходы подтверждают. */
  isOn: boolean
  /** Рядом о чём-то спрашивают: доска подождёт. */
  isHeld: boolean
}

/** Ход в два шага: прицел и подтверждение. Мышью второй щелчок по тому же пункту тоже ставит камень. */
export function useAim(table: TableController, { game, isOn, isHeld }: AimFrom) {
  const [point, setPoint] = useState<Point | null>(null)
  const { turn, isBoardFree } = game
  const isMine = !!turn && !isHeld
  const isAiming = isOn && isMine
  // Помощь, пас и ход соперника сбрасывают прицел на столе, поэтому сверяемся с ним каждый раз.
  useEffect(() => setPoint(isAiming ? table.aimed : null))
  const aimAt = (next: Point | null) => setPoint(table.aimAt(next))
  const canPut = isAiming && !!point && !turn.refuses(point)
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
    /** Щелчок по столу. */
    onClickCapture(event: MouseEvent) {
      if (!isOn || isBoardFree) return
      event.stopPropagation()
      if (!isMine) return
      const next = table.pick(event.clientX, event.clientY)
      const isMouse = (event.nativeEvent as PointerEvent).pointerType === 'mouse'
      if (isMouse && next && next === point) confirm()
      else aimAt(next)
    },
    /** Стрелки на клавиатуре двигает сама доска, прицел идёт следом. */
    onKeyDown: () => {
      if (isAiming && table.aimed) aimAt(table.aimed)
    },
  }
}
