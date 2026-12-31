// Каким нарисован район: что за холмами, что на свободных местах, какая трава.
import type { DistrictId } from '@tropa/content'
import { type Backdrop, hillside, orchard, planes, street, village } from './drawings/backdrops.ts'
import { type Art, place } from './drawings/brush.ts'
import { eveningScenes, roadEnd } from './drawings/large-evening.ts'
import { farScenes } from './drawings/large-far.ts'
import { marketScenes } from './drawings/large-market.ts'
import type { LargeScene } from './drawings/large-scene.ts'
import { shoreScenes } from './drawings/large-shore.ts'
import { stationScenes } from './drawings/large-station.ts'
import { bambooRidge, templeLargeScenes } from './drawings/large-temple.ts'
import { snowLantern, toro } from './drawings/temple.ts'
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
  /** Чем кончается дорога, если дальше района нет. */
  end?: () => Art
}
const { stop, home, field, yard, pond, well, rice, grove, cart } = stationScenes
const { fountain, cafe, shops, lines, florist, corner, fruit, books } = marketScenes
const { boat, cargo, firs, snowman, night } = farScenes
const { bambooGrove, bellTower, rockGarden, teaArbor, lighthouse } = templeLargeScenes
const { nets, storehouse, jetty, buoys, rink, skis, fort, cabin } = shoreScenes
const { noodles, vending, posters, terrace, tank, laundry, telescope, chimneys, garden } = eveningScenes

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
    mid: bambooRidge,
    last: bambooRidge,
    large: [bambooGrove, bellTower, rockGarden, teaArbor, pond, grove],
    foot: () => place(0, 0, 0.72, toro()),
  },
  port: {
    mark: '#C4E4EF',
    dash: 'q9-7 18 0t18 0',
    large: [boat, nets, cargo, jetty, storehouse, buoys, lighthouse],
    foot: () => planter('#FF6B4A'),
  },
  school: {
    mark: '#F4F2FF',
    dash: 'q12-10 26 0',
    large: [skis, firs, rink, cabin, fort, snowman],
    foot: () => place(-6, 0, 0.62, snowLantern()),
  },
  salon: {
    mark: '#35376F',
    dash: 'h34',
    lit: 5,
    large: [night, noodles, posters, teaArbor, vending, terrace],
    foot: () => planter('#9C3F60'),
  },
  hall: {
    mark: '#3A5480',
    dash: 'h34',
    lit: 6,
    large: [telescope, laundry, garden, tank, teaArbor, chimneys, terrace],
    foot: () => place(0, 0, 0.72, toro()),
    end: roadEnd,
  },
}
