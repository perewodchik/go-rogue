import { useI18n } from '@tropa/i18n'
import { Icon, type IconName } from '@tropa/ui'
import { openStudy } from '../study/study.ts'
import styles from './Panel.module.css'
import type { StageGame } from './types.ts'

interface HeadButtonProps {
  icon: IconName
  label: string
  onClick(): void
}
const HeadButton = ({ icon, label, onClick }: HeadButtonProps) => (
  <button type="button" className={styles['headButton']} aria-label={label} title={label} onClick={onClick}>
    <Icon name={icon} />
  </button>
)

export interface HeaderProps {
  title: string
  brief: string
  study?: StageGame['study']
  onSettings(): void
  onLeave(): void
}
/** Выход, условия партии и настройки. Одни и те же на всех экранах. */
export function Header({ title, brief, study, onSettings, onLeave }: HeaderProps) {
  const { t } = useI18n()
  return (
    <header className={styles['head']}>
      <HeadButton icon="leave" label={t('Выйти')} onClick={onLeave} />
      <p>
        <b>{title}</b>
        <small title={brief}>{brief}</small>
      </p>
      <div className={styles['headButtons']}>
        {study && (
          <HeadButton icon="branch" label={t('Разобрать на доске')} onClick={() => openStudy(study)} />
        )}
        <HeadButton icon="settings" label={t('Настройки')} onClick={onSettings} />
      </div>
    </header>
  )
}
