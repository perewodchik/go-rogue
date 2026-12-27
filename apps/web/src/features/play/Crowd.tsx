import { type District, districts, people, type PersonId } from '@tropa/content'
import { useI18n } from '@tropa/i18n'
import { cx, findTheme, Icon } from '@tropa/ui'
import type { CSSProperties, MouseEvent } from 'react'
import { artUrl, getSaved, hasMet } from '../../model/index.ts'
import { prefersCalm } from '../../platform/index.ts'
import { chooseRival, useChoice } from './choice.ts'
import styles from './Crowd.module.css'

/** Все соперники по районам. Нао идёт той же дорогой, что и человек, и сидит отдельно. */
export function Crowd() {
  const { t } = useI18n()
  const { name, role, style } = people.nao
  return (
    <div className={styles['crowd']}>
      {districts.map((district) => (
        <Neighbours key={district.id} district={district} />
      ))}
      <Seat who="nao" className={styles['companion']}>
        <span className={styles['about']}>
          <b>{t(name)}</b>
          <small>{t(role)}</small>
          <small className={styles['style']}>{t(style)}</small>
        </span>
      </Seat>
    </div>
  )
}

/** Знаков в одной строке карточки. Английская «Чайная у станции» длиннее: у неё есть короткое имя. */
const LONGEST = 20

function Neighbours({ district }: { district: District }) {
  const { t } = useI18n()
  const { colors, name: short } = findTheme(district.id)
  const name = t(district.name)
  const three = district.people.length === 3
  return (
    <section
      className={cx(three && styles['three'])}
      style={{ '--g': colors.ground, '--gi': colors.ink } as CSSProperties}
    >
      <h3 title={name}>{name.length > LONGEST ? t(short) : name}</h3>
      <div>
        {district.people.map((who) => (
          <Seat key={who} who={who}>
            <b>{t(people[who].name)}</b>
          </Seat>
        ))}
      </div>
    </section>
  )
}

interface SeatProps {
  who: PersonId
  className?: string
  children: React.ReactNode
}
function Seat({ who, className, children }: SeatProps) {
  const { t } = useI18n()
  const isChosen = useChoice(({ rival }) => rival === who)
  const met = hasMet(getSaved(), who)
  const choose = (event: MouseEvent) => {
    chooseRival(who)
    showChosen(event.currentTarget)
  }
  return (
    <button
      type="button"
      className={cx(styles['seat'], className)}
      aria-pressed={isChosen}
      disabled={!met}
      title={met ? undefined : t('Вы ещё не встретились')}
      style={{ '--c': people[who].color } as CSSProperties}
      onClick={choose}
    >
      <span className={styles['face']}>
        <img src={artUrl(who)} alt="" />
        {!met && <Icon name="lock" />}
      </span>
      {children}
    </button>
  )
}

const TWO_COLUMNS = 900
/** На узком окне выбранный соперник стоит над всеми: возвращаемся к нему. */
function showChosen(seat: Element): void {
  const page = seat.closest('main')!
  if (seat.closest(`.${styles['crowd']}`)!.parentElement!.parentElement!.clientWidth >= TWO_COLUMNS) return
  page.scrollTo({ top: 0, behavior: prefersCalm() ? 'auto' : 'smooth' })
}
