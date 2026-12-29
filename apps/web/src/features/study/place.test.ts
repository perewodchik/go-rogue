import { expect, test } from 'vitest'
import { firstBox, fit, pull, sheetHeight, stretch } from './place.ts'

const ROOM = { width: 1200, height: 800 }

test('окно всегда целиком на экране', () => {
  expect(fit({ x: 1100, y: -50, width: 430, height: 700 }, ROOM)).toEqual({
    x: 770,
    y: 0,
    width: 430,
    height: 700,
  })
  expect(fit({ x: 0, y: 0, width: 2000, height: 2000 }, ROOM)).toEqual({ x: 0, y: 0, ...ROOM })
  expect(firstBox({ width: 844, height: 390 })).toEqual({ x: 16, y: 0, width: 720, height: 390 })
  const box = firstBox(ROOM)
  expect(fit(box, ROOM)).toEqual(box)
})

test('тянут левый верхний угол: правый нижний стоит на месте, даже у самого маленького окна', () => {
  const box = { x: 300, y: 200, width: 430, height: 500 }
  const small = stretch(box, 'nw', 900, 900, ROOM)
  expect([small.x + small.width, small.y + small.height]).toEqual([730, 700])
  expect([small.width, small.height]).toEqual([320, 460])
  const big = stretch(box, 'nw', -900, -900, ROOM)
  expect(big).toEqual({ x: 0, y: 0, width: 730, height: 700 })
  expect(stretch(box, 'se', 9000, 9000, ROOM)).toEqual({ x: 300, y: 200, width: 900, height: 600 })
})

test('шторка: чуть потянули вниз, она ниже, потянули сильно, она закрылась', () => {
  const phone = { width: 390, height: 844 }
  const height = sheetHeight(null, phone)
  expect(height).toBe(720)
  expect(pull(height, 40, phone)).toEqual({ height: 680, drop: 0, closes: false })
  expect(pull(height, 480, phone).closes).toBe(true)
  expect(pull(height, -400, phone).height).toBe(824)
  // Уже низкую шторку тоже можно и подвинуть, и смахнуть.
  expect(pull(380, 30, phone).closes).toBe(false)
  expect(pull(380, 140, phone).closes).toBe(true)
})
