// Крупные сцены рынка.
import { pick, circle, CREAM, each, fill, place, rect, repeat, shade, stroke, WOOD } from './brush.ts'
import { cloud, tree } from './greenery.ts'
import type { LargeScene } from './large-scene.ts'
import { bench, cat, cup, cushion, lamp, pot, table } from './things.ts'
import { crate, fountain, planter, rolls, spool, stall, vases } from './town.ts'

export const marketScenes = {
  shops: {
    w: 470,
    h: 230,
    draw: () =>
      place(
        -118,
        -6,
        1,
        stall('#C4533A', CREAM, '#6E3D49', rolls(['#D66A86', '#F1C24B', '#4F8A8B', '#F0B48E', '#7B5A78'])),
      ) +
      place(120, 0, 1, stall('#3E8F92', CREAM, '#2F5560', vases())) +
      place(-6, 10, 0.8, crate('#E08A4A', '#EFA868')),
  },
  fountain: {
    w: 320,
    h: 150,
    draw: () => fountain() + place(-138, 6, 0.9, planter()) + place(140, 6, 0.9, planter('#F1C24B')),
  },
  fruit: {
    w: 360,
    h: 220,
    draw: () =>
      place(
        -52,
        -4,
        1,
        stall(
          '#E0A03F',
          CREAM,
          '#7A4B3A',
          place(-34, 0, 0.7, crate('#E08A4A', '#EFA868')) + place(34, 0, 0.7, crate('#9CBF62', '#B7D27F')),
        ),
      ) +
      place(104, 6, 0.94, crate('#C4533A', '#D96E55')) +
      place(150, 14, 0.8, planter('#F6E9CC')),
  },
  cafe: {
    w: 330,
    h: 150,
    draw: () =>
      place(-90, 0, 1, planter('#D66A86')) +
      place(20, 0, 1, table(120, 46)) +
      place(-14, -51, 0.9, pot('#4F8A8B', '#3A6A6C')) +
      place(24, -50, 1, cup()) +
      place(48, -49, 1, cup()) +
      place(-52, 6, 0.9, cushion('#C4533A')) +
      place(100, 6, 0.9, cushion('#3E8F92')) +
      place(142, 8, 0.8, cat()),
  },
  lines: {
    w: 380,
    h: 190,
    draw: () =>
      rect(-170, -170, 9, 170, WOOD.dark, 3) +
      rect(161, -170, 9, 170, WOOD.dark, 3) +
      stroke('M-166-158Q0-132 166-158', '#6B4652', 3) +
      each(
        [
          ['#C73A5E', -132, 58, 96],
          ['#F1C24B', -66, 46, 78],
          ['#3E8F92', -12, 62, 104],
          ['#F0B48E', 58, 44, 72],
          ['#7B5A78', 110, 40, 90],
        ],
        ([f, x, w, h]) => rect(x, -146, w, h, f, 3) + rect(x + w * 0.72, -146, w * 0.28, h, '#0000001a', 2),
      ) +
      place(-104, 8, 1, spool('#C73A5E', '#9E2847')) +
      place(-66, 12, 1, spool('#E0A93F', '#BB8425')),
  },
  florist: {
    w: 330,
    h: 200,
    draw: () =>
      shade(230, 24) +
      stroke('M96-52L146-66', WOOD.dark, 7) +
      rect(-92, -58, 188, 34, WOOD.middle, 3) +
      rect(56, -58, 40, 34, WOOD.dark, 3) +
      rect(-92, -42, 188, 3, WOOD.deep) +
      each(
        [
          [-66, '#D66A86'],
          [-30, '#F1C24B'],
          [6, '#FBF7EC'],
          [42, '#C73A5E'],
          [76, '#E08A4A'],
        ],
        ([x, c], i) =>
          cloud(x, -56, 44, 40 + (i % 2) * 10, i % 2 ? '#78A473' : '#8DB77F', i) +
          each(
            [
              [-11, -76],
              [3, -88],
              [13, -72],
              [-2, -68],
            ],
            ([a, b]) =>
              circle(x + a, b - (i % 2) * 8, 6.5, c) + circle(x + a, b - (i % 2) * 8, 2.2, '#FFF7DC'),
          ),
      ) +
      each(
        [-54, 54],
        (x) =>
          `<circle cx="${x}" cy="-22" r="22" fill="none" stroke="${WOOD.deep}" stroke-width="7"/>` +
          stroke(`M${x - 18}-22h36M${x}-40v36`, WOOD.dark, 3.5) +
          circle(x, -22, 5, WOOD.light),
      ) +
      rect(-6, -168, 7, 110, WOOD.dark) +
      fill('M-92-140Q-4-206 86-140Z', '#C73A5E') +
      fill('M-32-140Q-26-172-3-174 20-172 26-140Z', CREAM) +
      fill('M50-160Q74-152 86-140H44Q44-150 36-166Z', '#0001') +
      place(-132, 6, 0.9, planter('#F6E9CC')),
  },
  books: {
    w: 340,
    h: 180,
    draw: () =>
      shade(250, 24) +
      rect(-104, -58, 9, 58, WOOD.dark) +
      rect(95, -58, 9, 58, WOOD.dark) +
      fill('M-108-72H108L118-58H-118Z', WOOD.light) +
      rect(-118, -58, 236, 9, WOOD.middle) +
      rect(-96, -26, 192, 7, WOOD.dark) +
      repeat(15, (i) => {
        const h = 40 + ((i * 17) % 22)
        const c = pick(['#C4533A', '#3E8F92', '#F1C24B', '#7B5A78', '#F0B48E', '#4F6CA8'], i * 5)
        return rect(-94 + i * 12.6, -68 - h, 11, h, c, 2) + rect(-94 + i * 12.6, -68 - h + 8, 11, 4, '#fff6')
      }) +
      repeat(5, (i) =>
        rect(
          -82 + (i % 2) * 5,
          -32 - i * 9,
          50,
          8,
          pick(['#4F6CA8', CREAM, '#C4533A', '#E0A93F', '#3E8F92'], i),
          2,
        ),
      ) +
      repeat(3, (i) =>
        rect(28 + (i % 2) * 6, -32 - i * 9, 46, 8, pick(['#7B5A78', '#F0B48E', '#3E8F92'], i), 2),
      ) +
      place(148, 8, 0.8, cat()),
  },
  corner: {
    w: 320,
    h: 230,
    draw: () =>
      place(-98, 0, 1, lamp(204)) +
      place(76, -8, 1, tree(214, 7)) +
      fill('M42-22H110L102 2H50Z', '#B9694A') +
      rect(38, -26, 76, 9, '#C97C58', 3) +
      place(-6, 4, 1, bench()),
  },
} satisfies Record<string, LargeScene>
