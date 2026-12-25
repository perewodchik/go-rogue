// Партия на Fox. Доска, сцены и камни те же, что у соперников с тропы.
import { useI18n } from '@tropa/i18n'
import { Button } from '@tropa/ui'
import { useState } from 'react'
import { useStore } from 'zustand'
import { currentDistrict, getSaved } from '../../../model/index.ts'
import { close } from '../../../nav/index.ts'
import { PairSheet, SheetEnd, SheetText, TableScreen, useDesk, useTitleCall } from '../../../table/index.ts'
import { flawText } from '../core/words.ts'
import { FoxTable } from './FoxTable.ts'
import { GameSheet } from './GameSheet.tsx'
import { OverSheet } from './OverSheet.tsx'
import { isMyTurn } from './status.ts'

export function FoxScreen() {
  const { t } = useI18n()
  const [table, setTable] = useState<FoxTable | null>(null)
  const desk = useDesk((opened) => {
    setTable(new FoxTable(opened))
    return Promise.resolve()
  })
  if (!desk || !table) return null
  const back = () => close({ screen: 'play', section: 'fox' })
  const leave = () => {
    desk.leave()
    back()
  }
  return (
    <TableScreen
      desk={desk}
      district={currentDistrict(getSaved())}
      leaveLabel={t('Выйти')}
      onLeave={back}
      low="sheet"
    >
      <FoxSheet table={table} onLeave={leave} />
    </TableScreen>
  )
}

function FoxSheet({ table, onLeave }: { table: FoxTable; onLeave(): void }) {
  const { t } = useI18n()
  const { game, flaw, isLoading } = useStore(table.state)
  useTitleCall(!!game && isMyTurn(game))
  if (game)
    return game.phase === 'end' ? <OverSheet game={game} onLeave={onLeave} /> : <GameSheet table={table} />
  if (isLoading)
    return (
      <PairSheet>
        <SheetText>
          <h2>{t('Открываем партию')}</h2>
          <p>{t('Ждём ответа от Fox.')}</p>
        </SheetText>
      </PairSheet>
    )
  return (
    <PairSheet>
      <SheetText>
        <h2>{flaw ? t('Связь с Fox закрыта') : t('Партии нет')}</h2>
        <p>{flaw ? flawText(flaw) : t('Она уже закончилась или ещё не началась.')}</p>
      </SheetText>
      <SheetEnd>
        <Button variant="primary" wide onClick={onLeave}>
          {t('Назад')}
        </Button>
      </SheetEnd>
    </PairSheet>
  )
}
