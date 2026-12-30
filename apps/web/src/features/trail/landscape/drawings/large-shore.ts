// Порт и горная школа: сети на просушке, склад, причал с лодкой, каток, лыжи, снежная крепость.
import {
  type Art,
  circle,
  each,
  ellipse,
  fill,
  place,
  rect,
  repeat,
  shade,
  stroke,
  WHITE,
  WOOD,
} from './brush.ts'
import { fir } from './large-far.ts'
import type { LargeScene } from './large-scene.ts'
import { barrel, buoy } from './shore-things.ts'
import { crateBox } from './town.ts'

const RED = '#D9593B'
const DEEP_RED = '#B4432B'
const SNOW = '#F4F2FF'
const SNOW_SHADE = '#D3CFEA'
const ICE = '#B9D4EC'

const ripples = (w: number, y: number): Art =>
  stroke(`M${-w / 2} ${y}q12-8 24 0t24 0M${w / 2 - 48} ${y + 9}q12-8 24 0t24 0`, '#D5EDF0', 4)
const ski = (x: number, color: string): Art =>
  fill(`M${x}-4V-120q0-16 9-20 3 10 1 22V-4Z`, color) + rect(x, -62, 10, 12, '#4A3D94')

export const shoreScenes = {
  nets: {
    w: 300,
    h: 160,
    draw: () =>
      shade(250, 20) +
      each([-116, 0, 116], (x) => rect(x - 5, -128, 10, 128, WOOD.dark, 3)) +
      stroke('M-116-116Q-58-92 0-116Q58-92 116-116', WOOD.deep, 4) +
      fill('M-112-112Q-58-90-4-112L-12-34Q-60-16-104-40Z', '#5E9BB4', 'opacity=".45"') +
      fill('M4-112Q58-90 112-112L102-50Q62-22 12-38Z', '#E0A65A', 'opacity=".45"') +
      repeat(5, (i) => stroke(`M${-98 + i * 20}-${102 - (i % 3) * 3}L${-92 + i * 17}-34`, '#3F7288', 1.6)) +
      repeat(4, (i) =>
        stroke(`M-108 ${-94 + i * 15}Q-58 ${-72 + i * 15}-8 ${-94 + i * 15}`, '#3F7288', 1.6),
      ) +
      repeat(5, (i) => stroke(`M${18 + i * 20}-${102 - (i % 3) * 3}L${22 + i * 17}-38`, '#A8743A', 1.6)) +
      repeat(4, (i) => stroke(`M8 ${-94 + i * 14}Q58 ${-72 + i * 14} 108 ${-94 + i * 14}`, '#A8743A', 1.6)) +
      each([-96, -58, -20, 24, 62, 98], (x, i) => circle(x, -106 + (i % 3) * 4, 6, i % 2 ? WHITE : RED)) +
      place(-62, 4, 0.8, barrel()) +
      place(70, 5, 0.7, crateBox()),
  },
  storehouse: {
    w: 330,
    h: 190,
    draw: () =>
      shade(270, 24) +
      rect(-124, -104, 248, 104, '#E9D9BC', 3) +
      rect(68, -104, 56, 104, '#D2C09F', 3) +
      fill('M-138-100L-104-152H104L138-100Z', RED) +
      fill('M66-152H104L138-100H78Z', DEEP_RED) +
      repeat(6, (i) => stroke(`M${-86 + i * 34}-150L${-104 + i * 42}-102`, DEEP_RED, 2)) +
      rect(-86, -76, 104, 76, '#2F5F7C', 2) +
      repeat(4, (i) => rect(-86, -76 + i * 19, 104, 3, '#24495F')) +
      rect(-94, -84, 120, 8, WOOD.dark, 2) +
      rect(42, -68, 46, 34, '#5D7189', 2) +
      stroke('M65-68v34M42-51h46', WHITE, 3) +
      place(104, 6, 0.86, barrel()) +
      place(-118, 7, 0.8, crateBox()),
  },
  jetty: {
    w: 320,
    h: 130,
    draw: () =>
      ellipse(0, 0, 150, 14, '#16323A', 'opacity=".09"') +
      each([-126, -56, 14], (x) => rect(x, -40, 11, 46, WOOD.deep, 3)) +
      fill('M-144-46H34L44-30H-150Z', '#E6CFA4') +
      fill('M-150-30H44v9H-150Z', WOOD.dark) +
      repeat(9, (i) => stroke(`M${-128 + i * 20}-46l-1 16`, '#C4A372', 2)) +
      each([-138, 22], (x) => rect(x, -78, 11, 44, WOOD.middle, 3) + rect(x, -80, 11, 6, WOOD.light, 2)) +
      fill('M58-26H150Q142 4 122 4H82Q64 4 58-26Z', '#3E8F92') +
      fill('M122-26H150Q142 4 122 4H112Z', '#2F7376') +
      rect(54, -31, 100, 7, WHITE, 3) +
      rect(80, -24, 44, 6, WOOD.middle, 2) +
      stroke('M28-58Q44-26 60-26', '#6B4652', 2.5) +
      ripples(290, 10),
  },
  buoys: {
    w: 260,
    h: 130,
    draw: () =>
      ellipse(0, 2, 122, 12, '#16323A', 'opacity=".09"') +
      place(-70, 0, 1, buoy(RED, DEEP_RED)) +
      place(18, 6, 0.8, buoy('#F1B24B', '#CE9132')) +
      place(88, -2, 0.92, buoy(RED, DEEP_RED)) +
      ripples(230, 10),
  },
  rink: {
    w: 330,
    h: 150,
    draw: () =>
      ellipse(0, -28, 158, 40, SNOW) +
      ellipse(2, -26, 140, 31, SNOW_SHADE) +
      ellipse(0, -30, 138, 30, ICE) +
      stroke('M-92-34q46 26 96 2t84 2M-60-46q30 10 62 0', '#E3F0FA', 4) +
      place(-128, -40, 0.62, fir()) +
      each([-92, -46, 0, 46, 92], (x) => rect(x - 4, -88 + Math.abs(x) * 0.06, 8, 30, WOOD.dark, 2)) +
      stroke('M-96-74Q0-90 96-74', WOOD.middle, 7) +
      place(126, -34, 0.5, fir()) +
      place(
        34,
        -20,
        1,
        stroke('M-8-10v8h24M-12 0h34', '#6E4A52', 4) + fill('M-10-30H4v10q14 0 14 8H-10Z', RED),
      ),
  },
  skis: {
    w: 270,
    h: 170,
    draw: () =>
      shade(190, 20, 6) +
      rect(-92, -58, 184, 9, WOOD.dark, 3) +
      each([-92, 82], (x) => rect(x, -84, 11, 84, WOOD.deep, 3)) +
      each([-70, -52, -18, 0, 34, 52], (x, i) =>
        ski(x, ['#D9593B', '#D9593B', '#F1B24B', '#F1B24B', '#3E8F92', '#3E8F92'][i]!),
      ) +
      fill('M-100-86Q-88-98-76-86ZM76-86Q88-98 100-86Z', SNOW) +
      place(
        96,
        6,
        1,
        stroke('M-34-2H30q14 0 14-14', DEEP_RED, 5) +
          rect(-34, -22, 66, 7, WOOD.light, 2) +
          stroke('M-22-15v13M20-15v13', WOOD.dark, 4),
      ),
  },
  fort: {
    w: 300,
    h: 140,
    draw: () =>
      shade(240, 22) +
      fill('M-122 0V-52h26v-16h30v16h28v-16h30v16h28v-16h30v16h28v-16h26V0Z', SNOW) +
      fill('M66 0V-52h12v-16h26V0Z', SNOW_SHADE) +
      stroke('M-118-34H100M-118-16H100', SNOW_SHADE, 3) +
      repeat(5, (i) => stroke(`M${-94 + i * 44}-34v16M${-116 + i * 44}-50v14`, SNOW_SHADE, 3)) +
      rect(-6, -124, 7, 62, WOOD.dark) +
      fill('M1-122L50-108 1-94Z', RED) +
      each(
        [
          [-104, 2],
          [-88, 4],
          [-96, -8],
          [120, 3],
        ],
        ([x, y]) => circle(x, y, 9, '#FFFFFF'),
      ) +
      place(134, -8, 0.56, fir()),
  },
  cabin: {
    w: 320,
    h: 190,
    draw: () =>
      place(-124, -10, 0.94, fir()) +
      shade(190, 22, 26) +
      rect(-58, -84, 172, 84, '#A9714E', 3) +
      repeat(5, (i) => rect(-58, -70 + i * 15, 172, 3, '#8F5C40')) +
      rect(78, -84, 36, 84, '#8F5C40', 3) +
      rect(70, -152, 20, 44, '#7E6A78', 2) +
      fill('M-80-80L28-146L136-80Z', '#6E4A52') +
      fill('M-84-80L28-150L140-80L120-76 100-84 78-76 52-84 28-76 2-84-22-76-44-84-64-76Z', SNOW) +
      rect(-40, -58, 34, 58, WOOD.deep, 2) +
      circle(-13, -28, 2.6, '#F1B24B') +
      rect(14, -58, 46, 34, WOOD.deep, 2) +
      rect(18, -54, 38, 26, '#F9E3A8') +
      stroke('M37-54v26', WOOD.deep, 3),
  },
} satisfies Record<string, LargeScene>
