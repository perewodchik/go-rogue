import { Icon, type IconName } from '@tropa/ui'
import styles from './Keys.module.css'

interface KeyProps {
  icon: IconName
  label: string
  isOff?: boolean
  onPress(): void
}
export const Key = ({ icon, label, isOff, onPress }: KeyProps) => (
  <button
    type="button"
    className={styles['key']}
    aria-label={label}
    title={label}
    aria-disabled={isOff}
    // disabled снял бы фокус с кнопки, и стрелки перестали бы листать.
    onClick={isOff ? undefined : onPress}
  >
    <Icon name={icon} />
  </button>
)
