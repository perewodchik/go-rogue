// Партия на OGS: своя или чужая. Доска, сцены и камни те же, что у соперников с тропы.
import { useI18n } from '@tropa/i18n'
import { Button } from '@tropa/ui'
import { useState } from 'react'
import { useStore } from 'zustand'
import { currentDistrict, getSaved } from '../../../model/index.ts'
import { close } from '../../../nav/index.ts'
import { PairSheet, SheetEnd, SheetText, TableScreen, useDesk } from '../../../table/index.ts'
import { GameSheet } from './GameSheet.tsx'
import { LiveSession } from './LiveSession.ts'
import { OverSheet } from './OverSheet.tsx'

export function LiveScreen({ id }: { id: number }) {
  const { t } = useI18n()
  const [session, setSession] = useState<LiveSession | null>(null)
  const desk = useDesk((opened) => {
    setSession(new LiveSession(opened, id))
    return Promise.resolve()
  })
  if (!desk || !session) return null
  const leave = () => {
    desk.leave()
    close()
  }
  return (
    <TableScreen
      desk={desk}
      district={currentDistrict(getSaved())}
      leaveLabel={t('Выйти')}
      onLeave={() => close()}
      low="sheet"
    >
      <LiveSheet session={session} onLeave={leave} />
    </TableScreen>
  )
}

function LiveSheet({ session, onLeave }: { session: LiveSession; onLeave(): void }) {
  const { t } = useI18n()
  const { stage, failure, shot } = useStore(session.state)
  if (stage === 'over') return <OverSheet id={session.id} shot={shot!} onLeave={onLeave} />
  if (stage === 'game') return <GameSheet session={session} />
  if (stage === 'opening')
    return (
      <PairSheet>
        <SheetText>
          <h2>{t('Открываем партию')}</h2>
          <p>{t('Ждём ответа от OGS.')}</p>
        </SheetText>
      </PairSheet>
    )
  return (
    <PairSheet>
      <SheetText>
        <h2>{t('Не получилось')}</h2>
        <p>{failure}</p>
      </SheetText>
      <SheetEnd>
        <Button variant="primary" wide onClick={onLeave}>
          {t('Назад')}
        </Button>
      </SheetEnd>
    </PairSheet>
  )
}
