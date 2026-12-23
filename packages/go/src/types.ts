export type Color = 'B' | 'W'
/** Пункт двумя буквами, как в SGF: 'aa' слева вверху. */
export type Point = string

export interface Position {
  size: number
  black: readonly Point[]
  white: readonly Point[]
}
/** Без пункта это пас. */
export interface Move {
  color: Color
  point: Point | null
}

export const otherColor = (color: Color): Color => (color === 'B' ? 'W' : 'B')
