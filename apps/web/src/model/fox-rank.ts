// Сила в счёте Fox: 0 это 18 кю, 18 это 1 дан. Дальше профессионалы, у них два ряда чисел.
import type { Words } from '@tropa/protocol'

const PRO = 27
const PRO_AGAIN = 100
/** Во всём приложении 30 это 1 дан. */
const SHIFT = 12
export function foxRank(grade: number | null): Words | number | undefined {
  if (grade === null || grade < 0) return undefined
  if (grade < PRO) return grade + SHIFT
  const k = grade >= PRO_AGAIN ? grade - PRO_AGAIN + 1 : grade - PRO + 1
  return k <= 9 ? { t: '{k} дан про', v: { k } } : undefined
}
