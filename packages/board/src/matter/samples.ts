// Образцы для мастерской: угол настоящей доски и пара настоящих камней.
import { type BoardLook, findBoard } from '../looks/boards.ts'
import type { StoneLook } from '../looks/stones.ts'
import { makeCanvas } from './math.ts'
import { drawShadow } from './shadow.ts'
import { stoneTexture } from './stone.ts'
import { woodTexture } from './wood.ts'

const WIDTH = 300
const HEIGHT = 150
const ready = new Map<string, string>()

function once(key: string, draw: (pen: CanvasRenderingContext2D) => void): string {
  let url = ready.get(key)
  if (!url) {
    const canvas = makeCanvas(WIDTH, HEIGHT)
    draw(canvas.getContext('2d')!)
    url = canvas.toDataURL()
    ready.set(key, url)
  }
  return url
}

export const boardSample = (look: BoardLook): string =>
  once(`board ${look.id}`, (pen) => {
    const cell = 44
    const lip = 14
    const wood = woodTexture(look, { width: WIDTH, height: HEIGHT - lip, lip, cell })
    pen.drawImage(wood, 0, 0, WIDTH, HEIGHT)
    pen.strokeStyle = look.line
    const line = (i: number, from: [number, number], to: [number, number]) => {
      pen.lineWidth = i ? 1.6 : 2.6
      pen.beginPath()
      pen.moveTo(...from)
      pen.lineTo(...to)
      pen.stroke()
    }
    for (let i = 0; i < 7; i++) line(i, [34 + i * cell, 30], [34 + i * cell, HEIGHT - lip])
    for (let i = 0; i < 3; i++) line(i, [34, 30 + i * cell], [WIDTH, 30 + i * cell])
  })

export const stonesSample = (look: StoneLook): string =>
  once(`stones ${look.id}`, (pen) => {
    const board = findBoard('kaya')
    pen.drawImage(woodTexture(board, { width: WIDTH, height: HEIGHT, lip: 0, cell: 60 }), 0, 0)
    const pair = [
      ['B', 104],
      ['W', 198],
    ] as const
    pair.forEach(([color, x], i) => {
      drawShadow(pen, { x, y: 74, r: 46 })
      const stone = stoneTexture(look, color, 46, i + 1, board.face)
      pen.drawImage(stone, x - stone.width / 2, 74 - stone.height / 2)
    })
  })
