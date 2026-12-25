import type { Color, Point } from '@tropa/go'
import type { BoardOptions, BoardSettings, PlaceOptions } from '../view/BoardView.ts'
import type { View } from '../view/crop.ts'
import type { Spot } from '../view/frame.ts'
import type { Mark } from '../view/marks.ts'
import type { Territory } from '../view/land.ts'

/** Чьи чаши стоят у доски и сколько камней каждый снял. */
export interface Bowls {
  me: Color
  foe: Color
  /** Сколько снятых камней лежит в крышке у игрока этого цвета. */
  captured?: Partial<Record<Color, number>>
}
export interface SceneSettings extends BoardSettings {
  /** Живой свет на столе. */
  light?: boolean
}

/** Окно с доской. Экран партии знает только это, поэтому сцена может быть и трёхмерной. */
export interface Scene {
  setView(view: View): void
  setStones(black: readonly Point[], white: readonly Point[]): void
  place(point: Point, color: Color, options?: PlaceOptions): Promise<void>
  remove(points: readonly Point[]): Promise<void>
  marks(marks: readonly Mark[]): void
  territory(land: Territory | null): void
  /** Камень под указателем. */
  ghost(point: Point | null, color?: Color): void
  /** Координаты окна в пункт. */
  pick(x: number, y: number): Point | null
  /** Пункт в координаты сцены: оттуда взлетают камни победы. */
  spotOf(point: Point): Spot
  bowls(bowls: Bowls | null): void
  setLook(look: SceneSettings): void
  /** Сменилась тема: метки её цвета. */
  redraw(): void
  destroy(): void
}

export interface SceneContext extends SceneSettings, Pick<BoardOptions, 'onKnock' | 'calm'> {
  /** Адрес рисунка по имени. */
  image(name: string): string
  /** Ничего не двигается: образец в мастерской. */
  still?: boolean
}

export interface SceneDef {
  id: string
  name: string
  note: string
  /** Рисунок стола. Он же служит образцом. */
  image?: string
  /** Образец, если рисунка нет: значение background. */
  sample?: string
  /** Верхний край с живым светом и без него: в этот цвет красится строка с часами. Нет: цвет из темы. */
  top?: readonly [lit: string, plain: string]
  /** Рисунок ещё не готов: рядом с названием стоит «эскиз». */
  sketch?: boolean
  mount(host: HTMLElement, context: SceneContext): Scene
}
