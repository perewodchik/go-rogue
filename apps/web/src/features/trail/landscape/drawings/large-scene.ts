import type { Art } from './brush.ts'

/** Крупная сцена и место, которое она занимает. */
export interface LargeScene {
  w: number
  h: number
  draw: () => Art
}
