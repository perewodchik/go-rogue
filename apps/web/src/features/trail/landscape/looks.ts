// Каким нарисован район: что за холмами, что на свободных местах, какая трава.
import type { DistrictId } from '@tropa/content'
import { type Backdrop, hillside, orchard, planes, street, village } from './drawings/backdrops.ts'
import { type Art, place } from './drawings/brush.ts'
import { farScenes, fir } from './drawings/large-far.ts'
import { marketScenes } from './drawings/large-market.ts'
import type { LargeScene } from './drawings/large-scene.ts'
import { stationScenes } from './drawings/large-station.ts'
import { planter } from './drawings/town.ts'

export interface Look {
  /** Цвет травинок. */
  mark: string
  /** Чем заменить траву: волны, сугробы, плитка. */
  dash?: string
  bloom?: readonly string[]
  /** Насколько светлее верх холма, проценты. */
  lit?: number
  /** За гребнем, посреди раздела, за последним гребнем. */
  back?: Backdrop
  mid?: Backdrop
  last?: Backdrop
  /** Крупные сцены по очереди, каждая один раз. */
  large: LargeScene[]
  /** Что стоит у ворот. Нет ничего: куст. */
  foot?: () => Art
}
const { stop, home, field, yard, pond, well, rice, grove, cart } = stationScenes
const { fountain, cafe, shops, lines, florist, corner, fruit, books } = marketScenes
const { boat, cargo, firs, snowman, night } = farScenes

export const looks: Record<DistrictId, Look> = {
  tea: {
    mark: '#A3C489',
    bloom: ['#F3D98A', '#FFFFFF', '#E9A7A0'],
    back: hillside,
    mid: orchard,
    last: village,
    large: [stop, home, field, yard, pond, well, rice, grove, cart],
  },
  market: {
    mark: '#C98B6F',
    bloom: ['#D66A86', '#F1C24B', '#FFFFFF'],
    back: street,
    mid: planes,
    last: street,
    large: [fountain, cafe, shops, lines, florist, corner, fruit, books],
    foot: () => planter('#F1C24B'),
  },
  temple: {
    mark: '#74B790',
    bloom: ['#E3F1DC', '#F3D98A', '#FFFFFF'],
    back: hillside,
    large: [pond, grove, well],
  },
  port: { mark: '#C4E4EF', dash: 'q9-7 18 0t18 0', large: [boat, cargo], foot: () => planter('#FF6B4A') },
  school: {
    mark: '#F4F2FF',
    dash: 'q12-10 26 0',
    large: [firs, snowman],
    foot: () => place(-6, 0, 0.5, fir()),
  },
  salon: { mark: '#3F4080', dash: 'h34', lit: 5, large: [night], foot: () => planter('#C2486F') },
  hall: { mark: '#46638F', dash: 'h34', lit: 6, large: [night], foot: () => planter('#FF9F6B') },
}
