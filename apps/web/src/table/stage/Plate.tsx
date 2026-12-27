import { otherColor } from '@tropa/go'
import { useI18n } from '@tropa/i18n'
import { cx, StoneDot } from '@tropa/ui'
import styles from './Panel.module.css'
import type { StageSide } from './types.ts'

interface PlateProps {
  side: StageSide
  /** Лицо видно и так, рядом. */
  noFace?: boolean
  /** Важное, для которого нет своей строки: встаёт на место имени. */
  words?: string
}
/** Игрок: камень или лицо, имя, сила, снятые камни и часы. Высота не меняется, что бы ни случилось. */
export function Plate({ side, noFace, words }: PlateProps) {
  const { t } = useI18n()
  const { color, name, rank, captured, state, clock, isActive } = side
  const face = !noFace && side.face
  const taken = t('Снято камней: {k}', { k: captured })
  return (
    <div
      className={cx(styles['plate'], isActive && styles['active'], clock?.isLow && styles['hurry'])}
      data-side={color}
    >
      <span className={cx(styles['who'], !!face && styles['hasFace'])}>
        {face}
        <StoneDot color={color} className={styles['stone']} />
      </span>
      {words ? (
        <p className={styles['words']} role="status">
          {words}
        </p>
      ) : (
        <div className={styles['name']}>
          <b>{name}</b>
          <span className={styles['facts']}>
            {rank && <span>{rank}</span>}
            <span className={styles['taken']} title={taken} aria-label={taken}>
              <StoneDot color={otherColor(color)} />
              {captured}
            </span>
          </span>
        </div>
      )}
      {clock ? (
        <span className={styles['clock']}>
          {clock.note && <small title={clock.about}>{clock.note}</small>}
          <time>{clock.time}</time>
        </span>
      ) : (
        state && <em>{state}</em>
      )}
    </div>
  )
}
