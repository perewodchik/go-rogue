// Дальние районы, пока без уроков: лодка и груз, ели и снеговик, ночная скамейка.
import {
  type Art,
  circle,
  each,
  ellipse,
  fill,
  INK,
  place,
  rect,
  repeat,
  shade,
  stroke,
  WOOD,
} from './brush.ts'
import type { LargeScene } from './large-scene.ts'
import { bench, lamp } from './things.ts'
import { planter } from './town.ts'

export const fir = (): Art =>
  shade(70, 12) +
  rect(-6, -22, 12, 22, '#6E4A52') +
  each(['M-52-18H52L0-84Z', 'M-43-60H43L0-120Z', 'M-32-98H32L0-150Z'], (d) => fill(d, '#4C5C9A')) +
  fill('M6-20H52L12-72Z', '#3D4B85') +
  fill('M-17-124Q0-114 17-124L0-150Z', '#F4F2FF') +
  fill('M-30-84q14 9 30 0t30 0l-14-19H-16Z', '#E4E0F7')
export const farScenes = {
  boat: {
    w: 290,
    h: 190,
    draw: () =>
      ellipse(6, 2, 142, 13, '#16323A', 'opacity=".1"') +
      fill('M-128-44H132L104 0H-96Z', '#D9593B') +
      fill('M60-44H132L104 0H52Z', '#B4432B') +
      rect(-128, -52, 260, 10, '#FBF7EC', 3) +
      rect(-52, -108, 92, 56, '#FBF7EC', 5) +
      rect(14, -108, 26, 56, '#DDD6C6', 5) +
      rect(-40, -96, 26, 24, '#7FB6D0', 3) +
      rect(-6, -96, 26, 24, '#7FB6D0', 3) +
      rect(-60, -118, 108, 12, '#124B74', 4) +
      rect(74, -178, 7, 128, WOOD.dark) +
      fill('M81-176L124-162 81-148Z', '#F1B24B') +
      stroke('M-120-52L77-174', '#6B4652', 2.5) +
      stroke('M-150-2q12-8 24 0t24 0M96 6q12-8 24 0t24 0', '#D5EDF0', 4),
  },
  cargo: {
    w: 300,
    h: 170,
    draw: () =>
      shade(250, 24) +
      each(
        [
          [-70, 0, '#F1B24B', '#CE9132'],
          [58, 0, '#D9593B', '#B4432B'],
          [-10, -66, '#3E8F92', '#2F7376'],
        ],
        ([x, y, a, b]) =>
          rect(x - 62, y - 66, 124, 66, a, 3) +
          rect(x + 32, y - 66, 30, 66, b, 3) +
          repeat(6, (i) => rect(x - 50 + i * 16, y - 56, 5, 46, b, 2)),
      ) +
      place(140, 4, 1, rect(-9, -34, 18, 34, '#53657E', 4) + ellipse(0, -36, 15, 6, '#6D809A')),
  },
  firs: {
    w: 320,
    h: 170,
    draw: () => place(-96, -4, 1, fir()) + place(96, -8, 0.86, fir()) + place(4, 2, 1.12, fir()),
  },
  snowman: {
    w: 250,
    h: 150,
    draw: () =>
      place(64, -6, 0.9, fir()) +
      shade(96, 16, -46) +
      circle(-46, -30, 34, '#FFFFFF') +
      circle(-46, -78, 24, '#FFFFFF') +
      ellipse(-34, -24, 20, 27, '#E4E0F7') +
      ellipse(-38, -74, 13, 19, '#E4E0F7') +
      circle(-53, -82, 3, INK) +
      circle(-40, -82, 3, INK) +
      fill('M-46-76l24 5-24 5z', '#EE8A3E') +
      fill('M-68-62q22 14 45 0l2 9q-24 14-49 0z', '#D9593B') +
      fill('M-34-54h10l3 26h-12z', '#B4432B') +
      stroke('M-76-48l-28-20M-16-46l24-16', '#6E4A52', 5) +
      rect(-64, -106, 36, 7, '#4A3D94', 3) +
      rect(-57, -126, 22, 22, '#4A3D94', 3),
  },
  night: {
    w: 330,
    h: 210,
    draw: () =>
      place(-96, 0, 1, lamp(200)) +
      ellipse(-42, 2, 84, 12, '#FFD978', 'opacity=".16"') +
      place(24, -2, 1, bench()) +
      place(134, 4, 0.9, planter('#E58FA6')),
  },
} satisfies Record<string, LargeScene>
