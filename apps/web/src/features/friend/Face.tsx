import { cx, Portrait } from '@tropa/ui'
import type { HeroId, PersonId } from '@tropa/content'
import { faceOf } from '../../model/index.ts'
import styles from './Face.module.css'

/** Лицо игрока или пустое место, если за доской никого. */
export function Face({ face, className }: { face?: string | null; className?: string }) {
  if (!face) return <i className={cx(styles['empty'], className)} />
  return <Portrait {...faceOf(face as HeroId | PersonId)} className={className} />
}
