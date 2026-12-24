// Сколько места нужно под дорогой: ниже её петли только земля.
import type { RoadLayout } from './layout/types.ts'

export const heightWithGate = ({ low }: RoadLayout): number => Math.round(low + 80)
