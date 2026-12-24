import { useI18n } from '@tropa/i18n'
import { Button, Icon } from '@tropa/ui'
import { useEffect, useRef } from 'react'
import { change, openForm, useForm } from '../core/window.ts'
import styles from './Feedback.module.css'

const STAY = 5000
const LINGER = 1500

/** «Записано» над кнопкой. Пока на неё смотрят, она не исчезает. */
export function Toast() {
  const { t } = useI18n()
  const toast = useForm((state) => state.toast)!
  const box = useRef<HTMLDivElement>(null)
  const isDone = toast !== 'writing'
  useEffect(() => {
    if (!isDone) return
    let timer = setTimeout(hide, STAY)
    function hide() {
      if (box.current!.matches(':hover, :focus-within')) timer = setTimeout(hide, LINGER)
      else change({ toast: null })
    }
    return () => clearTimeout(timer)
  }, [toast, isDone])
  const words = () => {
    if (!isDone) return t('Записываем…')
    return toast.no === null ? t('Записано. Отправим чуть позже.') : t('Записано, №{no}', { no: toast.no })
  }
  return (
    <div ref={box} className={styles['toast']} role="status">
      <i>
        <Icon name="done" />
      </i>
      <b>{words()}</b>
      {isDone && (
        <Button onClick={openForm}>
          {t('Ещё одно')}
          <kbd>F2</kbd>
        </Button>
      )}
    </div>
  )
}
