// Столы районов. Рисунок сверху вниз, доску в середину ставит код.
import { drift, ripples } from './effects.ts'
import { flatScene } from './flat.ts'
import type { SceneDef } from './types.ts'

/** Снежинки образца: место в процентах и радиус. */
const FLAKES = [
  [8, 22, 3],
  [18, 66, 2],
  [27, 34, 4],
  [36, 82, 3],
  [45, 16, 2],
  [54, 58, 4],
  [63, 28, 3],
  [71, 76, 2],
  [80, 44, 4],
  [90, 18, 3],
  [94, 72, 3],
  [12, 90, 2],
  [50, 92, 2],
] as const
const snow = FLAKES.map(
  ([x, y, r]) => `radial-gradient(circle at ${x}% ${y}%, #fff ${r}px, transparent ${r + 0.6}px)`,
)

export const scenes: readonly SceneDef[] = [
  flatScene({
    id: 'tea',
    name: 'Стол в чайной',
    note: 'Циновка, чайник, тихое утро',
    image: 'table-tea',
    color: '#DDE8B9',
    top: ['#CEDBA8', '#D3E0AB'],
    light: 'leaf',
  }),
  flatScene({
    id: 'market',
    name: 'Лавка тканей',
    note: 'Красная скатерть Фуми',
    image: 'table-market',
    color: '#D9506A',
    top: ['#C94560', '#C94560'],
  }),
  flatScene({
    id: 'temple',
    name: 'Сад камней',
    note: 'Песок, мох, падают листья бамбука',
    image: 'table-temple',
    color: '#E6EBDD',
    top: ['#DFE4D6', '#E3E9DA'],
    light: 'bamboo',
    effect: drift('#5FA77F', 7, 'leaf'),
  }),
  flatScene({
    id: 'port',
    name: 'Причал',
    note: 'Доски пирса и канат',
    image: 'table-port',
    color: '#BFDCE6',
    top: ['#B5C8C5', '#B5D5E1'],
    light: 'dusk',
  }),
  flatScene({
    id: 'school',
    name: 'Снег у школы',
    note: 'Синие сумерки, падает снег',
    sample: [...snow, '#BFBAE7'].join(','),
    color: '#BFBAE7',
    top: ['#BFBAE7', '#BFBAE7'],
    effect: drift('#FFFFFF', 34, 'flake'),
  }),
  flatScene({
    id: 'salon',
    name: 'Ночной салон',
    note: 'Бархат и одна лампа',
    image: 'table-night',
    color: '#2B2C60',
    top: ['#211E4A', '#2B2C5D'],
    light: 'lamp',
  }),
  flatScene({
    id: 'hall',
    name: 'Верхний зал',
    note: 'Большой стол у окна, скоро рассвет',
    image: 'table-dawn',
    color: '#314872',
    top: ['#384D67', '#385276'],
    light: 'dusk',
  }),
  flatScene({
    id: 'pond',
    name: 'Пруд',
    note: 'От ходов расходятся круги',
    sketch: true,
    image: 'table-pond',
    color: '#6CC5C1',
    top: ['#6CC5C1', '#6CC5C1'],
    effect: ripples,
  }),
  flatScene({
    id: 'navy',
    name: 'Нэйви',
    note: 'Тёмно-синее сукно, и кнопки тоже',
    sample: 'linear-gradient(90deg,#22386a 31%,#E9BE72 0 69%,#22386a 0)',
    color: '#22386a',
    top: ['#22386a', '#22386a'],
  }),
  flatScene({
    id: 'plain',
    name: 'Чистый цвет',
    note: 'Ничего, кроме доски',
    sample: 'linear-gradient(90deg,var(--ground2) 31%,#E9BE72 0 69%,var(--ground2) 0)',
  }),
]

export const findScene = (id?: string): SceneDef => scenes.find((scene) => scene.id === id) ?? scenes[0]!
