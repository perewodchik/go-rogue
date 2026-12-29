import { useI18n } from '@tropa/i18n'
import { Icon } from '@tropa/ui'
import { openStudy, type Study } from './study.ts'
import styles from './StudyButton.module.css'

/** Кнопка в углу доски на странице. Место вокруг доски должно быть position: relative. */
export function StudyButton({ study }: { study(): Study }) {
  const { t } = useI18n()
  return (
    <button
      type="button"
      className={styles['button']}
      aria-label={t('Разобрать на доске')}
      title={t('Разобрать на доске')}
      onClick={(event) => {
        // Нажатие на саму доску показывает ходы.
        event.stopPropagation()
        openStudy(study())
      }}
    >
      <Icon name="branch" />
    </button>
  )
}
