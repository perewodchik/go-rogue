import type { Color } from '@tropa/go'
import { useEffect, useRef } from 'react'
import { findBoard } from '../../looks/boards.ts'
import { findStones } from '../../looks/stones.ts'
import { drawBowl } from '../../matter/bowl.ts'

/** Тень чаши выходит за её борт. */
const ROOM = 1.5

/** Та же чаша с камнями, что стоит за столом партии. Размер даёт CSS, `size` это чёткость рисунка. */
export function BowlArt({ color, size = 176 }: { color: Color; size?: number }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const pen = canvas.current?.getContext('2d')
    if (!pen) return
    const r = size / 2 / ROOM
    const density = 2
    pen.setTransform(density, 0, 0, density, 0, 0)
    pen.clearRect(0, 0, size, size)
    drawBowl(pen, {
      x: size / 2,
      y: size / 2,
      r,
      color,
      stones: findStones(),
      wood: findBoard().face,
      density,
    })
  }, [color, size])
  return <canvas ref={canvas} width={size * 2} height={size * 2} aria-hidden="true" />
}
