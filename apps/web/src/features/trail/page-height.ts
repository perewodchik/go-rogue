// Сколько места нужно под дорогой: ниже её петли только земля.
import type { RoadLayout } from './layout/types.ts'

/** На телефоне это место занимает меню внизу. */
export const heightWithGate = ({ low, frame }: RoadLayout): number =>
  Math.round(low + (frame.phone ? 68 : 80))
