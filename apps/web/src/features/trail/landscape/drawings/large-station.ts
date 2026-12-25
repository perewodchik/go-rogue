// Крупные сцены у станции: они стоят на свободных местах, каждая один раз.
import { circle, each, ellipse, fill, place, rect, repeat, round, shade, stroke, WOOD } from './brush.ts'
import { goban } from './goban.ts'
import { bush, cloud, tree, tuft } from './greenery.ts'
import type { LargeScene } from './large-scene.ts'
import { house, pond, teafield } from './station.ts'
import { basket, bench, cat, cushion, lamp, suitcase } from './things.ts'

export const stationScenes = {
  home: {
    w: 400,
    h: 250,
    draw: () =>
      place(-120, -4, 1, tree(226, 4, '#E08A3C')) +
      place(46, 0, 1, house()) +
      place(182, 6, 0.8, basket('#E08A3C')),
  },
  stop: {
    w: 330,
    h: 210,
    draw: () => place(-96, 0, 1, lamp(200)) + place(10, -2, 1, bench()) + place(118, 4, 0.9, suitcase()),
  },
  field: { w: 470, h: 210, draw: teafield },
  yard: {
    w: 330,
    h: 210,
    draw: () =>
      place(86, -10, 1, tree(206, 6)) +
      place(-46, 6, 1.1, goban()) +
      place(-128, 8, 0.9, cushion('#D9593B')) +
      place(44, 12, 0.9, cat()),
  },
  pond: { w: 360, h: 110, draw: pond },
  grove: {
    w: 320,
    h: 230,
    draw: () => place(-84, -8, 1, tree(190, 2)) + place(80, -14, 1, tree(224, 5)) + place(0, 4, 0.9, bench()),
  },
  rice: {
    w: 430,
    h: 190,
    draw: () =>
      each(
        [
          [-6, -118, 250],
          [4, -70, 320],
          [14, -18, 390],
        ],
        ([x, y, w], i) =>
          fill(
            `M${x - w / 2 + 22} ${y - 34}H${x + w / 2 - 22}L${x + w / 2} ${y + 8}H${x - w / 2}Z`,
            '#A6BE86',
          ) +
          fill(
            `M${x - w / 2 + 28} ${y - 30}H${x + w / 2 - 28}L${x + w / 2 - 10} ${y + 2}H${x - w / 2 + 10}Z`,
            i % 2 ? '#A6D3DD' : '#9CCBD8',
          ) +
          repeat(2, (j) =>
            repeat(Math.floor(w / 34) - 2, (k) =>
              tuft(x - w / 2 + 48 + k * 34 + j * 12, y - 14 + j * 13, 0.74, '#6F9C6A'),
            ),
          ),
      ) +
      place(
        96,
        -66,
        1,
        rect(-4, -112, 8, 112, WOOD.dark) +
          rect(-44, -84, 88, 7, WOOD.dark, 3) +
          fill('M-40-86H40L34-58 18-62 20-26H-20L-18-62-34-58Z', '#4F6CA8') +
          fill('M6-86H40L34-58 18-62 20-26H8Z', '#3B5488') +
          circle(0, -98, 13, '#F0D9B0') +
          fill('M-30-104Q0-134 30-104Z', '#D8AB74') +
          rect(-22, -52, 44, 7, '#E0A93F'),
      ),
  },
  well: {
    w: 250,
    h: 210,
    draw: () =>
      shade(170, 22) +
      place(-92, 4, 0.8, bush(90, 3)) +
      rect(-54, -150, 9, 150, WOOD.dark) +
      rect(45, -150, 9, 150, WOOD.dark) +
      fill('M-60-44H60V-6a60 12 0 01-120 0Z', '#A7A79C') +
      fill('M24-44H60V-6a60 12 0 01-36 11Z', '#8E8F86') +
      ellipse(0, -44, 60, 13, '#C4C4B8') +
      ellipse(0, -44, 48, 9, '#5D7189') +
      stroke('M-56-30H56M-58-14H58M-20-44v14M20-30v16M-34-14v14', '#8E8F86', 2.5) +
      rect(-50, -128, 100, 8, WOOD.middle, 3) +
      stroke('M4-120v42', WOOD.deep, 3) +
      fill('M-10-80H18L14-54H-6Z', WOOD.middle) +
      fill('M8-80H18L14-54H6Z', WOOD.dark) +
      fill('M-84-146L-52-190H52L84-146Z', '#445E8E') +
      fill('M20-190H52L84-146H32Z', '#0001') +
      fill('M-84-146H84V-139H-84Z', '#2E426E') +
      rect(-56, -197, 112, 9, '#2E426E', 4) +
      place(92, 6, 0.8, basket('#A9CA90')),
  },
  cart: {
    w: 330,
    h: 170,
    draw: () =>
      shade(230, 24) +
      rect(-104, -62, 176, 12, WOOD.middle, 2) +
      rect(-104, -54, 176, 5, WOOD.dark) +
      stroke('M70-58L148-30M70-50L148-24', WOOD.dark, 6) +
      cloud(-24, -60, 150, 66, '#E3C479', 3) +
      cloud(-44, -60, 96, 44, '#F0D898', 5) +
      stroke('M-70-78l14-10M-30-92l16-8M10-78l-14-10M-48-100l12-4', '#C9A65C', 3) +
      stroke('M-104-64v-34M66-64v-34', WOOD.dark, 7) +
      `<circle cx="-16" cy="-34" r="33" fill="none" stroke="${WOOD.deep}" stroke-width="8"/>` +
      repeat(4, (i) =>
        stroke(
          `M${round(-16 - Math.cos(i * 0.785) * 28)} ${round(-34 - Math.sin(i * 0.785) * 28)}L${round(-16 + Math.cos(i * 0.785) * 28)} ${round(-34 + Math.sin(i * 0.785) * 28)}`,
          WOOD.dark,
          4,
        ),
      ) +
      circle(-16, -34, 8, WOOD.light) +
      place(-142, 6, 0.9, basket('#E08A3C')),
  },
} satisfies Record<string, LargeScene>
