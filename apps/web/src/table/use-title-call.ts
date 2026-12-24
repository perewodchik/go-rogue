import { useI18n } from '@tropa/i18n'
import { useEffect } from 'react'

/** Вкладка в стороне, а ход наш: зовём заголовком страницы. */
export function useTitleCall(isCalling: boolean): void {
  const { t } = useI18n()
  useEffect(() => {
    if (!isCalling) return
    const title = document.title
    const show = () => {
      document.title = document.hidden ? `● ${t('Ваш ход')}` : title
    }
    show()
    document.addEventListener('visibilitychange', show)
    return () => {
      document.removeEventListener('visibilitychange', show)
      document.title = title
    }
  }, [isCalling, t])
}
