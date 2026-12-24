import { useI18n } from '@tropa/i18n'
import { Button, Chips } from '@tropa/ui'
import { useStore } from 'zustand'
import { PairSheet, SheetEnd } from '../../../table/index.ts'
import { termsText } from '../game-terms.ts'
import { LinkBox } from '../LinkBox.tsx'
import { Waiting } from '../Waiting.tsx'
import styles from './Cards.module.css'
import type { FriendSession } from './FriendSession.ts'
import sheet from './FriendSheet.module.css'

/** Хозяин ждёт соперника за столом. */
export function HostCard({ session, onLeave }: { session: FriendSession; onLeave(): void }) {
  const i18n = useI18n()
  const { t } = i18n
  const { game, isBusy } = useStore(session.state)
  const cancel = async () => {
    await session.act('cancel')
    onLeave()
  }
  return (
    <PairSheet tall>
      <div />
      <div className={sheet['inside']}>
        <div className={styles['host']}>
          <Waiting>
            <h2>{game.again ? t('Ждём соперника') : t('Ждём друга')}</h2>
          </Waiting>
          <p>
            {game.again
              ? t('Приглашение уже на экране у соперника. Если страница закрыта, отправьте ссылку.')
              : t('Отправьте ссылку. Кто первым сядет за доску, тот и сыграет.')}
          </p>
          <Chips items={termsText({ ...game, clock: game.clock?.kind ?? 'none' }, i18n)} />
          <LinkBox id={game.id} />
          <SheetEnd>
            <Button disabled={isBusy} onClick={() => void cancel()}>
              {t('Отменить приглашение')}
            </Button>
          </SheetEnd>
        </div>
      </div>
    </PairSheet>
  )
}
