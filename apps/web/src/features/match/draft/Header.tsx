import { Icon, type IconName } from '@tropa/ui'
import styles from './Panel.module.css'

const HeadButton = ({ icon, label, onClick }: { icon: IconName; label: string; onClick(): void }) => (
  <button type="button" className={styles['headButton']} aria-label={label} title={label} onClick={onClick}>
    <Icon name={icon} />
  </button>
)

export interface HeaderProps {
  title: string
  terms: string
  onSettings(): void
  onLeave(): void
}
/** Выход, условия партии и настройки. Одни и те же на всех экранах. */
export const Header = ({ title, terms, onSettings, onLeave }: HeaderProps) => (
  <header className={styles['head']}>
    <HeadButton icon="leave" label="Выйти" onClick={onLeave} />
    <p>
      <b>{title}</b>
      <small>{terms}</small>
    </p>
    <HeadButton icon="settings" label="Настройки" onClick={onSettings} />
  </header>
)
