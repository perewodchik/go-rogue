import { cx, Icon, type IconName } from '@tropa/ui'
import styles from './Panel.module.css'

function HeadButton(props: { icon: IconName; label: string; badge?: number; onClick(): void }) {
  const { icon, label, badge = 0, onClick } = props
  return (
    <button
      type="button"
      className={styles['headButton']}
      aria-label={badge ? `${label}, новых сообщений: ${badge}` : label}
      title={label}
      onClick={onClick}
    >
      <Icon name={icon} />
      {badge > 0 && <b>{badge}</b>}
    </button>
  )
}

export interface HeaderProps {
  title: string
  terms: string
  unread: number
  /** null: переписка уже на листе, или писать некому. */
  onChat: (() => void) | null
  onSettings(): void
  onLeave(): void
}
/** Выход, условия партии, чат и настройки. Одни и те же на всех экранах. */
export function Header({ title, terms, unread, onChat, onSettings, onLeave }: HeaderProps) {
  return (
    <header className={cx(styles['head'], onChat && styles['twoKeys'])} data-part>
      <HeadButton icon="leave" label="Выйти" onClick={onLeave} />
      <p>
        <b>{title}</b>
        <small>{terms}</small>
      </p>
      {onChat && <HeadButton icon="chat" label="Чат" badge={unread} onClick={onChat} />}
      <HeadButton icon="settings" label="Настройки" onClick={onSettings} />
    </header>
  )
}
