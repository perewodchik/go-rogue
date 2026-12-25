// Дощатый забор с дырой: одна доска обломана, другая повисла, третья лежит в траве.
import { type Art, circle, each, fill, place, rect, shade, WOOD } from './brush.ts'
import { tuft } from './greenery.ts'

const HALF = 90
const STEP = 15
const PLANK = 12

/** Доска забора с острым верхом, справа тень. */
function plank(x: number, height: number, color: string): Art {
  const top = -height
  return (
    fill(`M${x} 2V${top + 6}L${x + PLANK / 2} ${top}L${x + PLANK} ${top + 6}V2Z`, color) +
    fill(`M${x + 8} 2V${top + 2}L${x + PLANK} ${top + 6}V2Z`, '#6B4B3A', 'opacity=".2"')
  )
}
const nails = (x: number): Art =>
  circle(x + PLANK / 2, -31.5, 1.3, WOOD.deep) + circle(x + PLANK / 2, -12.5, 1.3, WOOD.deep)
const whole = (x: number, i: number): Art =>
  plank(x, 43 + ((i * 7) % 4), i % 2 ? WOOD.light : '#CDA06C') + nails(x)

/** Перекладина до дыры: конец обломан. toward: 1 обломан справа. */
function rail(y: number, from: number, to: number): Art {
  const s = Math.sign(to - from)
  return fill(`M${from} ${y}H${to}l${s * 5} 2l${-s * 6} 1.500l${s * 3} 3H${from}Z`, WOOD.dark)
}
const LEFT = [0, 1, 2, 3]
const RIGHT = [8, 9, 10, 11]
const at = (i: number): number => -HALF + i * STEP + 1.5

export const brokenFence = (): Art =>
  shade(82, 9, -52) +
  shade(82, 9, 44.9) +
  rail(-35, -HALF, -22) +
  rail(-16, -HALF, -14) +
  rail(-35, HALF, 15) +
  rail(-16, HALF, 24) +
  each(LEFT, (i) => whole(at(i), i)) +
  // Обломанная доска: от неё остался пенёк с острым сколом.
  fill('M-29 2V-20l4-5 2 6 3-9 3 7V2Z', '#CDA06C') +
  fill('M-21 2V-23l1-1 3 3V2Z', '#6B4B3A', 'opacity=".2"') +
  circle(-23, -12.5, 1.3, WOOD.deep) +
  each(RIGHT, (i) => whole(at(i), i)) +
  // Доска держится на одном гвозде.
  `<g transform="rotate(19 22 -32)">${plank(16, 42, WOOD.light)}${circle(22, -32, 1.5, WOOD.deep)}</g>` +
  tuft(-7, 1, 0.8, '#78A473') +
  tuft(-74, 5, 0.6, '#8DB77F') +
  tuft(76, 6, 0.6, '#8DB77F') +
  place(-38, 15.8, 1, `<g transform="rotate(-7)">${fallen()}</g>`) +
  tuft(40, 21, 0.7, '#78A473')

function fallen(): Art {
  return (
    fill('M-6 4H58L62 8-2 9Z', '#16323A', 'opacity=".13"') +
    fill('M-6-6H50l7 5.500-7 5.500H-6l3-4-4-2Z', WOOD.light) +
    rect(-4, 2, 55, 3, '#B98B58') +
    circle(12, -1, 1.3, WOOD.deep) +
    circle(38, -1, 1.3, WOOD.deep)
  )
}
