// Вечерний город и крыша: лапшичная на колёсах, автомат, афиша, баки, бельё, телескоп.
// Свет тёплый, стены тёмные.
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
  WHITE,
  WOOD,
} from './brush.ts'
import { goban } from './goban.ts'
import type { LargeScene } from './large-scene.ts'
import { bench, cat, cushion, lantern, table } from './things.ts'
import { bike, planter } from './town.ts'

const GLOW = '#FFD978'
const LIGHT = '#F9E3A8'
const STEEL = { light: '#7C8DA8', middle: '#5F7090', dark: '#495876' }
const BRICK = { light: '#8E4C50', dark: '#713A42' }

/** Пятно света на земле. */
const pool = (x: number, w: number): Art => ellipse(x, 2, w / 2, w * 0.07, GLOW, 'opacity=".16"')
/** Гирлянда фонариков между двумя столбами. */
const garland = (w: number, y: number, count: number): Art =>
  stroke(`M${-w / 2} ${y}Q0 ${y + 44} ${w / 2} ${y}`, WOOD.deep, 3) +
  repeat(count, (i) => {
    const u = (i + 1) / (count + 1)
    return place((u - 0.5) * w, y + 88 * u * (1 - u) + 30, 0.5, lantern('#F0A35A', '#D98544'))
  })

export const eveningScenes = {
  noodles: {
    w: 330,
    h: 200,
    draw: () =>
      pool(0, 300) +
      shade(230, 20) +
      circle(-70, -18, 18, WOOD.deep) +
      circle(70, -18, 18, WOOD.deep) +
      circle(-70, -18, 7, WOOD.light) +
      circle(70, -18, 7, WOOD.light) +
      rect(-104, -78, 208, 54, WOOD.middle, 3) +
      rect(62, -78, 42, 54, WOOD.dark, 3) +
      rect(-112, -86, 224, 10, WOOD.light, 3) +
      rect(-96, -146, 192, 60, '#5B3140') +
      ellipse(0, -112, 78, 24, GLOW, 'opacity=".35"') +
      each([-96, 88], (x) => rect(x, -150, 8, 66, WOOD.dark)) +
      fill('M-128-146L-104-178H104L128-146Z', '#9C3F60') +
      fill('M64-178H104L128-146H76Z', '#7E3050') +
      repeat(5, (i) => rect(-96 + i * 39, -146, 36, 24, i % 2 ? '#E9D3B4' : '#C9553F', 2)) +
      each([-46, 6, 50], (x) => fill(`M${x - 14}-100h28l-6 14h-16Z`, WHITE)) +
      stroke('M-46-106q-6-8 0-14t0-14M50-106q-6-8 0-14', '#FFFFFF66', 3) +
      place(-116, -84, 0.72, lantern()) +
      place(116, -84, 0.72, lantern()) +
      place(-30, 8, 0.7, stool()) +
      place(26, 10, 0.7, stool()),
  },
  vending: {
    w: 280,
    h: 190,
    draw: () =>
      pool(-40, 200) +
      shade(170, 18, -30) +
      each(
        [
          [-96, '#C9553F', '#A33F30'],
          [-22, '#3F7F9C', '#2E617A'],
        ] as const,
        ([x, body, side]) =>
          rect(x - 32, -138, 64, 138, body, 5) +
          rect(x + 20, -138, 12, 138, side, 5) +
          rect(x - 26, -130, 44, 76, '#FFF3CF', 3) +
          repeat(9, (i) =>
            rect(
              x - 22 + (i % 3) * 14,
              -125 + Math.floor(i / 3) * 25,
              9,
              18,
              ['#D9593B', '#4E9A6A', '#3F6FB0'][(i + (x > -50 ? 1 : 0)) % 3]!,
              2,
            ),
          ) +
          rect(x - 24, -30, 40, 16, INK, 3) +
          circle(x + 8, -44, 3.5, LIGHT),
      ) +
      place(80, 2, 0.86, bike()),
  },
  posters: {
    w: 270,
    h: 170,
    draw: () =>
      shade(190, 16) +
      each([-94, 86], (x) => rect(x, -146, 9, 146, WOOD.deep, 2)) +
      rect(-104, -150, 208, 96, WOOD.dark, 4) +
      rect(-98, -144, 196, 84, '#E7D8BC', 2) +
      rect(-90, -138, 56, 72, '#9C3F60', 2) +
      circle(-62, -108, 15, WHITE) +
      circle(-53, -96, 12, INK) +
      rect(-26, -138, 52, 72, '#F6EBD2', 2) +
      repeat(5, (i) => stroke(`M${-18 + i * 9}-130v38M-18 ${-130 + i * 9.5}h36`, '#B08E60', 1.4)) +
      each(
        [
          [-9, -120, 1],
          [0, -111, 0],
          [9, -101, 1],
        ],
        ([x, y, w]) => circle(x, y, 4.2, w ? '#FFFFFF' : INK),
      ) +
      repeat(2, (i) => rect(-18, -84 + i * 8, 36 - i * 10, 3, '#8F694D', 1)) +
      rect(34, -138, 56, 72, '#34507E', 2) +
      fill('M40-72L62-118L84-72Z', '#E8A54A') +
      place(112, 4, 0.72, planter('#E58FA6')),
  },
  terrace: {
    w: 330,
    h: 180,
    draw: () =>
      pool(0, 290) +
      each([-140, 130], (x) => rect(x, -152, 9, 152, WOOD.deep, 3)) +
      garland(270, -146, 5) +
      place(-48, 0, 1, table(120, 44)) +
      place(-48, -56, 0.62, goban()) +
      place(70, 2, 0.8, bench()) +
      place(-120, 4, 0.6, cushion('#9C3F60')),
  },
  tank: {
    w: 260,
    h: 220,
    draw: () =>
      shade(170, 20) +
      each([-62, -4, 54], (x) => rect(x, -76, 9, 76, STEEL.dark, 2)) +
      stroke('M-56-68L-2-6M56-68L2-6', STEEL.dark, 5) +
      rect(-78, -84, 156, 10, STEEL.light, 3) +
      fill('M-66-84V-172H66V-84Z', WOOD.middle) +
      fill('M30-84V-172H66V-84Z', WOOD.dark) +
      repeat(5, (i) => stroke(`M${-44 + i * 22}-172v88`, WOOD.deep, 1.6, 'opacity=".5"')) +
      stroke('M-66-150H66M-66-108H66', STEEL.dark, 5) +
      fill('M-76-170L0-208L76-170Z', STEEL.middle) +
      fill('M0-208L76-170H30Z', STEEL.dark) +
      stroke('M84 0V-160M98 0V-160', STEEL.light, 3) +
      repeat(9, (i) => stroke(`M84 ${-12 - i * 17}h14`, STEEL.light, 3)),
  },
  laundry: {
    w: 320,
    h: 160,
    draw: () =>
      shade(270, 14) +
      each(
        [-132, 124],
        (x) => rect(x, -138, 8, 138, STEEL.light, 3) + rect(x - 14, -136, 36, 6, STEEL.light, 3),
      ) +
      stroke('M-128-132Q0-110 128-132', '#C9CFDD', 2.5) +
      each(
        [
          [-104, 46, 62, '#E7D8BC'],
          [-48, 40, 50, '#B45763'],
          [0, 52, 66, '#8FA9C6'],
          [62, 44, 54, '#E9C27C'],
        ],
        ([x, w, h, color]) =>
          fill(`M${x}-122q${w / 2} 6 ${w} 0v${h}q${-w / 4}-8 ${-w / 2} 0t${-w / 2} 0Z`, color),
      ) +
      repeat(8, (i) => rect(-100 + i * 28, -126, 4, 10, WOOD.light, 1)) +
      place(96, 4, 0.72, cat()),
  },
  telescope: {
    w: 270,
    h: 180,
    draw: () =>
      shade(150, 16, -20) +
      stroke('M-24-84L-62 0M-24-84L16 0M-24-84V-4', WOOD.dark, 7) +
      circle(-24, -86, 10, STEEL.dark) +
      `<g transform="rotate(-32 -24 -92)">${rect(-86, -106, 108, 24, STEEL.light, 5)}${rect(-86, -92, 108, 10, STEEL.middle, 4)}${rect(18, -111, 34, 34, STEEL.middle, 5)}${rect(-104, -101, 22, 14, STEEL.dark, 4)}</g>` +
      place(78, 2, 1, stool()) +
      place(78, -40, 0.9, rect(-22, -8, 44, 8, '#F6EBD2', 2) + rect(-22, -14, 44, 7, '#9C3F60', 2)),
  },
  chimneys: {
    w: 280,
    h: 170,
    draw: () =>
      shade(220, 20) +
      rect(-108, -70, 120, 70, BRICK.light, 2) +
      rect(-20, -70, 32, 70, BRICK.dark, 2) +
      repeat(4, (i) => stroke(`M-106 ${-56 + i * 16}H10`, BRICK.dark, 2)) +
      rect(-116, -80, 136, 12, '#A9A3B0', 3) +
      each(
        [-92, -52, -12],
        (x, i) =>
          rect(x, -112 - (i % 2) * 14, 24, 34 + (i % 2) * 14, '#B56A50', 3) +
          rect(x - 4, -118 - (i % 2) * 14, 32, 8, '#8E4C3C', 3),
      ) +
      rect(40, -48, 78, 48, STEEL.light, 4) +
      rect(94, -48, 24, 48, STEEL.middle, 4) +
      circle(68, -24, 17, STEEL.dark) +
      repeat(3, (i) => stroke(`M${54 + i * 14}-38l-0 28`, STEEL.light, 2)),
  },
  garden: {
    w: 300,
    h: 130,
    draw: () =>
      shade(250, 18) +
      each(
        [
          [-84, '#E58FA6'],
          [2, '#F1C24B'],
          [86, '#E8874E'],
        ] as const,
        ([x, color], i) => place(x, i === 1 ? 4 : 0, i === 1 ? 1.06 : 0.94, planter(color)),
      ) +
      place(
        134,
        6,
        0.8,
        fill('M-16-26H12L16 0H-20Z', STEEL.light) +
          stroke('M12-20L34-34M-18-22q-14 2-10 16', STEEL.middle, 5),
      ),
  },
} satisfies Record<string, LargeScene>

const stool = (): Art =>
  shade(46, 9) +
  rect(-17, -30, 7, 30, WOOD.deep) +
  rect(10, -30, 7, 30, WOOD.deep) +
  rect(-22, -38, 44, 9, WOOD.light, 3)

/** Конец дороги на крыше: помост, доска на двоих, гирлянда над ней. Дорога входит снизу посередине. */
export const roadEnd = (): Art =>
  ellipse(6, 6, 176, 20, '#0B1730', 'opacity=".3"') +
  each([-150, 140], (x) => rect(x, -214, 10, 170, WOOD.deep, 3) + circle(x + 5, -216, 8, WOOD.dark)) +
  fill('M-140-86H140L172-10H-172Z', '#9C6F52') +
  repeat(5, (i) => stroke(`M${-134 - i * 7} ${-72 + i * 15}H${134 + i * 7}`, '#835A43', 2.4)) +
  fill('M-172-10H172V6H-172Z', WOOD.deep) +
  ellipse(0, -44, 126, 30, GLOW, 'opacity=".22"') +
  garland(290, -206, 6) +
  place(0, -34, 1.24, goban()) +
  place(-104, -34, 1, cushion('#C9553F')) +
  place(104, -34, 1, cushion('#3F6FB0')) +
  place(-150, -84, 0.7, planter('#E58FA6')) +
  place(152, -84, 0.7, planter('#F1C24B'))
