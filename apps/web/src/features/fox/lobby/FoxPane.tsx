// Вкладка «Fox»: вход, выбор зала и поиск соперника.
import { useI18n } from '@tropa/i18n'
import type { FoxStatus } from '@tropa/protocol'
import { Card } from '@tropa/ui'
import { type ReactNode, useEffect } from 'react'
import { hasServer } from '../../../platform/index.ts'
import { dropSearch, hold, isSafeSite, useFox } from '../core/session.ts'
import styles from './FoxPane.module.css'
import { BeforeLogin, HowItGoes } from './Hints.tsx'
import { LoginCard } from './LoginCard.tsx'
import { SearchCard } from './SearchCard.tsx'

const isInside = (status: FoxStatus) => status === 'on' || status === 'lost'

export function FoxPane() {
  const { t } = useI18n()
  const view = useFox((state) => state.view)
  const isLinked = useFox((state) => state.isLinked)
  useEffect(hold, [])
  useEffect(() => dropSearch, [])
  if (!hasServer())
    return (
      <Closed>
        {t(
          'С Fox связывается сервер приложения, а страница открыта без него. Дважды щёлкните start.cmd в папке приложения: страница откроется заново, и здесь будет вход.',
        )}
      </Closed>
    )
  if (!view) return <Closed>{isLinked ? t('Подключаемся к серверу…') : t('Нет связи с сервером.')}</Closed>
  if (view.status === 'closed')
    return (
      <Closed>
        {t(
          'На этом сервере вход в Fox выключен. Включает его хозяин сервера: перед запуском нужно задать TROPA_FOX=on.',
        )}
      </Closed>
    )
  if (isInside(view.status))
    return (
      <div className={styles['pane']}>
        <SearchCard view={view} />
        <HowItGoes />
      </div>
    )
  if (!isSafeSite())
    return (
      <Closed>
        {t(
          'Сайт открыт без шифрования, и пароль от Fox мог бы прочесть кто-то ещё в вашей сети. Откройте приложение на том компьютере, где оно запущено, или по адресу с https.',
        )}
      </Closed>
    )
  return (
    <div className={styles['pane']}>
      <LoginCard view={view} />
      <BeforeLogin />
    </div>
  )
}

/** Войти отсюда нельзя: почему и что сделать. */
function Closed({ children }: { children: ReactNode }) {
  const { t } = useI18n()
  return (
    <div className={styles['pane']}>
      <Card className={styles['card']}>
        <h1>{t('Партия на Fox')}</h1>
        <p>{children}</p>
      </Card>
    </div>
  )
}
