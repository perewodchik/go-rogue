import { useI18n } from '@tropa/i18n'
import { Icon, type IconName } from '@tropa/ui'
import styles from './Panel.module.css'

const HeadButton = ({ icon, label, onClick }: { icon: IconName; label: string; onClick(): void }) => (
  <button type="button" className={styles['headButton']} aria-label={label} title={label} onClick={onClick}>
    <Icon name={icon} />
  </button>
)

export interface HeaderProps {
  title: string
  brief: string
  onSettings(): void
  onLeave(): void
}
/** Выход, условия партии и настройки. Одни и те же на всех экранах. */
export function Header({ title, brief, onSettings, onLeave }: HeaderProps) {
  const { t } = useI18n()
  return (
    <header className={styles['head']}>
      <HeadButton icon="leave" label={t('Выйти')} onClick={onLeave} />
      <p>
        <b>{title}</b>
        <small title={brief}>{brief}</small>
      </p>
      <HeadButton icon="settings" label={t('Настройки')} onClick={onSettings} />
    </header>
  )
}
