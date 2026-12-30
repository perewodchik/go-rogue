// Низ карточки одинаков во всех шагах: слева источники, справа «Далее».
import { useI18n } from '@tropa/i18n'
import { Button } from '@tropa/ui'
import { createContext, type ReactNode, useContext } from 'react'
import styles from './corners.module.css'

/** Что стоит слева. Задаёт занятие, а рисует каждый шаг вместе со своей кнопкой. */
export const FootNote = createContext<ReactNode>(null)

/** Кнопка видна всегда. Нет onNext: шаг ещё не сделан, она погашена. */
export function Foot({ onNext }: { onNext?: (() => void) | undefined }) {
  const { t } = useI18n()
  return (
    <footer className={styles['foot']}>
      <div>{useContext(FootNote)}</div>
      <Button variant="primary" disabled={!onNext} onClick={onNext}>
        {t('Далее')}
      </Button>
    </footer>
  )
}
