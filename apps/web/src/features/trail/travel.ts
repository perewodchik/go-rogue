import type { District } from '@tropa/content'

/** Идёт в другой район. */
export type Travel = (to: District) => void
