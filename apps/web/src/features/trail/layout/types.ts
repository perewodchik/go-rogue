import type { Branch, TrailStep } from '@tropa/content'
import type { Frame, Sizes, Vista } from './frame.ts'
import type { Box, Point, RoadPoint } from './geometry.ts'

/** Шаг с готовыми подписями: раскладка меряет текст, поэтому он уже переведён. */
export interface Stop {
  id: string
  kind: TrailStep['kind']
  boss: boolean
  title: string
  small: string
  /** Записки соперника: сколько собрано, сколько всего и та же мысль словами под именем. */
  notes?: { have: number; all: number; text: string }
  /** Статья учебника про этот урок: кружочек у камня. */
  page?: string
  /** Вывеска раздела, который начинается с этого урока. */
  sign?: string
  branch?: Branch & { name: string }
}
/** Куда встала подпись: слева, справа от камня или под ним. */
export type Side = 'l' | 'r' | 'c'
export interface Tag extends Box {
  how: Side
}
export interface PlacedStop extends Stop {
  index: number
  /** Сколько до него идти, где он и куда в нём смотрит дорога. */
  l: number
  x: number
  y: number
  tx: number
  ty: number
  r: number
}
export interface TaggedStop extends PlacedStop {
  tag: Tag
}
/** То, на что нельзя ставить подписи и сценки. */
export interface Obstacle extends Box {
  /** Камень шага. Своей подписи он не мешает. */
  owner?: string
  /** Край тротуара: мешает подписи, но не ветке. */
  line?: true
}
export interface Sign {
  title: string
  x: number
  y: number
  w: number
}
export interface Stream {
  x: number
  y: number
  tx: number
  ty: number
  wide: number
  /** Высота середины воды в этой точке. */
  lineY: (x: number) => number
}
export interface PlacedBranch {
  branch: Branch & { name: string }
  from: PlacedStop
  /** В какую сторону ушла: −1 влево, 1 вправо. */
  side: number
  stops: Point[]
  /** Середина поляны и её ширина. */
  x: number
  y: number
  wide: number
  /** Край поляны у дороги. */
  near: number
  scene: Point
  board: Sign
}
/** Ворота в конце дороги. side: с какой стороны от спуска, scale: величина. */
export interface GatePlace extends Point {
  side: number
  scale: number
}
export interface RoadLayout {
  frame: Frame
  vista: Vista
  sizes: Sizes
  stops: TaggedStop[]
  signs: Sign[]
  branches: PlacedBranch[]
  stream: Stream | null
  road: RoadPoint[]
  length: number
  gate: GatePlace
  /** Показатель, какая часть главы пройдена: у дороги, а не на ней. */
  badge: Point & { r: number }
  /** Самая нижняя точка дороги. */
  low: number
  /** Половина ширины, в которой живут подписи. */
  half: number
  hard: Obstacle[]
  soft: Box[]
}
