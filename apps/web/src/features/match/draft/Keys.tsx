// Один ряд кнопок: главное на виду, остальное в «Ещё». Вопрос или прицел занимают тот же ряд.
import { Button, cx, Icon, type IconName } from '@tropa/ui'
import type { ReactNode } from 'react'
import { useStore } from 'zustand'
import { GoButton } from '../../../table/index.ts'
import { FULL_HELP } from '../game.ts'
import type { Match } from '../match.ts'
import type { Action } from './actions.ts'
import styles from './Keys.module.css'

interface KeysProps {
  actions: readonly Action[]
  isMenuOpen: boolean
  onMenu(): void
  /** «Ещё» раскрывается прямо над своей кнопкой. */
  menu: ReactNode
}
export const Keys = ({ actions, isMenuOpen, onMenu, menu }: KeysProps) => (
  <div className={styles['keys']}>
    <Key icon="more" label="Ещё" expanded={isMenuOpen} onClick={onMenu} />
    {menu}
    {actions.map(({ id, icon, label, about, left, badge, disabled, press }) => (
      <Key key={id} {...{ icon, label, about, left, badge, disabled }} onClick={press} />
    ))}
  </div>
)

interface KeyProps {
  icon: IconName
  label: string
  about?: string
  left?: number | undefined
  badge?: number | undefined
  disabled?: boolean
  expanded?: boolean
  onClick(): void
}
const Key = ({ icon, label, about, left, badge, disabled, expanded, onClick }: KeyProps) => (
  <button
    type="button"
    title={about}
    disabled={disabled}
    aria-label={badge ? `${label}, новых сообщений: ${badge}` : undefined}
    aria-expanded={expanded}
    onClick={onClick}
  >
    <span className={styles['icon']}>
      <Icon name={icon} />
      {!!badge && <strong>{badge}</strong>}
    </span>
    <span>{label}</span>
    {left !== undefined && <Left count={left} />}
  </button>
)

const Left = ({ count }: { count: number }) => (
  <i aria-label={`осталось: ${Math.max(0, count)}`}>
    {Array.from({ length: FULL_HELP }, (_, i) => (
      <b key={i} className={cx(i >= count && styles['gone'])} />
    ))}
  </i>
)

interface AskProps {
  yes: string
  onYes(): void
  onNo(): void
}
/** Точно ли. Сам вопрос написан строкой выше. */
export const Ask = ({ yes, onYes, onNo }: AskProps) => (
  <div className={styles['choice']}>
    <Button onClick={onNo}>Отмена</Button>
    <Button variant="primary" onClick={onYes}>
      {yes}
    </Button>
  </div>
)

/** Кнопки подсчёта, итога и разбора. */
export function TalkKeys({ match: { desk } }: { match: Match }) {
  const { go, onward, alt, isBusy } = useStore(desk.state, (state) => state.content)
  if (!go && !alt) return null
  return (
    <div className={styles['choice']}>
      {alt && (
        <Button disabled={isBusy} onClick={() => desk.choose('alt')}>
          {alt}
        </Button>
      )}
      {go && <GoButton go={go} onward={onward} isBusy={isBusy} choose={desk.choose} />}
    </div>
  )
}
