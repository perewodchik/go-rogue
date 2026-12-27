// Замечание со снимком страницы. F2 открывает форму, второй F2 снимает страницу,
// Ctrl+Enter отправляет, Esc закрывает.
// Телефон достаточно потрясти. Странице форма не мешает: её можно листать и перейти в другой раздел.
import { useI18n } from '@tropa/i18n'
import { cx, Icon } from '@tropa/ui'
import { useEffect } from 'react'
import { usePlace } from '../../../nav/index.ts'
import { useMedia } from '../../../platform/index.ts'
import { onShake } from '../core/shake.ts'
import { change, closeForm, openForm, shoot, useForm } from '../core/window.ts'
import { BigShot } from './BigShot.tsx'
import styles from './Feedback.module.css'
import { FeedbackForm } from './FeedbackForm.tsx'
import { Toast } from './Toast.tsx'

function onF2(event: KeyboardEvent): void {
  const { key, ctrlKey, altKey, shiftKey, metaKey, repeat } = event
  if (key !== 'F2' || ctrlKey || altKey || shiftKey || metaKey || repeat) return
  event.preventDefault()
  const { isOpen, view, enlarged } = useForm.getState()
  if (enlarged) return
  if (isOpen && view === 'new') return void shoot()
  openForm()
  change({ view: 'new' })
}

/** sectionName: как раздел называется в меню. */
export function Feedback({ sectionName }: { sectionName(id: string): string | undefined }) {
  const { t } = useI18n()
  const isAtTable = usePlace(({ activity }) => !!activity)
  /** Симуляция партии открыта адресом, а не занятием, но стол там такой же. */
  const isAtSim = usePlace(({ route }) => route.screen === 'dev' && route.tool === 'match' && !!route.page)
  const isOnTrail = usePlace(({ activity, route }) => !activity && route.screen === 'trail')
  /** На телефоне кнопка летает только над тропой, на остальных экранах его трясут. */
  const isPhone = useMedia('(max-width: 760px)')
  const hasOpener = isOnTrail || !isPhone
  const { isOpen, toast, enlarged } = useForm()
  useEffect(() => {
    addEventListener('keydown', onF2, true)
    return () => removeEventListener('keydown', onF2, true)
  }, [])
  useEffect(() => onShake(openForm), [])
  return (
    <div
      className={cx(
        styles['feedback'],
        isAtTable && styles['atTable'],
        isAtSim && styles['atSim'],
        !hasOpener && styles['alone'],
      )}
      data-noshot
      data-own-escape
    >
      {isOpen && <FeedbackForm sectionName={sectionName} />}
      {hasOpener && (
        <button
          type="button"
          className={styles['opener']}
          title={`${t('Замечание')} (F2)`}
          aria-label={t('Замечание')}
          aria-expanded={isOpen}
          onClick={isOpen ? closeForm : openForm}
        >
          <Icon name="note" />
          <span>{t('Замечание')}</span>
        </button>
      )}
      {toast && !isOpen && <Toast />}
      {enlarged && <BigShot shot={enlarged} />}
    </div>
  )
}
