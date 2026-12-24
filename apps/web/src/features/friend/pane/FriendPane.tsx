// Вкладка «С другом»: условия и ссылка, доска рядом, начатые партии сверху.
import { useI18n } from '@tropa/i18n'
import { useAccount } from '../../../model/index.ts'
import { useInvite } from './choice.ts'
import styles from './FriendPane.module.css'
import { Invitation } from './Invitation.tsx'
import { InviteForm } from './InviteForm.tsx'
import { MyGames } from './MyGames.tsx'
import { NoServer } from './NoServer.tsx'
import { InvitePreview } from './Preview.tsx'
import { useInviteWatch } from './use-invite-watch.ts'
import { useMyGames } from './use-my-games.ts'

export function FriendPane() {
  const { t } = useI18n()
  const server = useAccount((account) => account.server)
  if (server === 'off') return <NoServer />
  if (server === 'on') return <Pane />
  return (
    <div className={styles['pane']}>
      <section className={styles['card']}>
        <p className={styles['soft']}>{t('Подключаемся…')}</p>
      </section>
    </div>
  )
}

function Pane() {
  const invite = useInvite((state) => state.invite)
  const login = useAccount((account) => account.user?.login)
  const { games, load } = useMyGames()
  const isChecked = useInviteWatch(load)
  if (!isChecked) return <div className={styles['pane']} />
  return (
    <div className={styles['pane']}>
      <section className={styles['card']}>
        {invite ? <Invitation invite={invite} onCancel={load} /> : <InviteForm key={login} />}
      </section>
      <InvitePreview />
      <MyGames games={games.filter(({ id }) => id !== invite?.id)} />
    </div>
  )
}
