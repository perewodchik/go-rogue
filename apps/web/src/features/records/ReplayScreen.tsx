import { type PersonId, people } from '@tropa/content'
import { type Color, otherColor } from '@tropa/go'
import { useI18n } from '@tropa/i18n'
import { Button, ButtonLink, Chips, Icon, NoteBox, Portrait } from '@tropa/ui'
import { type KeyboardEvent, useState } from 'react'
import { createPortal } from 'react-dom'
import { useStore } from 'zustand'
import {
  currentDistrict,
  faceOf,
  getSaved,
  hasMet,
  phraseText,
  rankText,
  sumText,
} from '../../model/index.ts'
import { close, open, type Replay, type Route } from '../../nav/index.ts'
import {
  Act,
  PairSheet,
  type PlayerPlate,
  Players,
  SheetEnd,
  studyOf,
  TableScreen,
  useDesk,
} from '../../table/index.ts'
import { ReplayPlayer } from './player.ts'
import { ReplayBar } from './ReplayBar.tsx'
import styles from './ReplayScreen.module.css'
import { useCopyLink } from './use-copy-link.ts'

const KEYS: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, Home: -Infinity, End: Infinity }

interface ReplayScreenProps {
  /** Номер в истории. Есть он, есть и ссылка на партию. */
  id?: string
  replay: Replay
  back?: Route
}
/** Сыгранная партия: пролистать и сыграть с любого места. */
export function ReplayScreen({ id, replay, back }: ReplayScreenProps) {
  const { t } = useI18n()
  const [player, setPlayer] = useState<ReplayPlayer | null>(null)
  const desk = useDesk((opened) => {
    setPlayer(new ReplayPlayer(opened.table, replay))
    return Promise.resolve()
  })
  if (!desk || !player) return null
  const leave = () => close(back)
  const onKey = (event: KeyboardEvent) => {
    const step = KEYS[event.key]
    if (!step || (event.target as Element).closest('[data-tray]')) return
    event.preventDefault()
    event.stopPropagation()
    player.go(player.at + step)
  }
  return (
    <TableScreen
      desk={desk}
      district={currentDistrict(getSaved())}
      leaveLabel={t('Выйти')}
      onLeave={leave}
      onKey={onKey}
      study={() => studyOf({ ...replay, title: t('Запись партии'), at: player.at, help: 'full' })}
    >
      <ReplaySheet id={id} player={player} onDone={leave} />
    </TableScreen>
  )
}

interface ReplaySheetProps {
  id: string | undefined
  player: ReplayPlayer
  onDone(): void
}
function ReplaySheet({ id, player, onDone }: ReplaySheetProps) {
  const { t, num } = useI18n()
  const { at } = useStore(player.state)
  const { replay } = player
  const { setup, komi, result, url, date = '' } = replay
  const plate = ({ name, rank }: Replay['players'][Color]): PlayerPlate => ({
    name: phraseText(name),
    note: rankText(rank),
  })
  const handicap = setup.white.length ? 0 : setup.black.length
  return (
    <PairSheet className={styles['sheet']}>
      <Players
        plates={{ B: plate(replay.players.B), W: plate(replay.players.W) }}
        bottom={replay.me || 'B'}
        active={replay.moves[at - 1]?.color}
      />
      {result && <Act>{sumText({ sum: result })}</Act>}
      <Chips
        items={[
          `${setup.size}×${setup.size}`,
          komi === null ? '' : t('Коми {k}', { k: num(komi) }),
          handicap > 1 ? t('Фора {n} камень|Фора {n} камня|Фора {n} камней', { n: handicap }) : '',
          date,
        ]}
      />
      <ReplayBar player={player} />
      <SheetEnd>
        {setup.size <= 13 && <PlayFromHere player={player} at={at} />}
        {id && <CopyLink id={id} />}
        {url && (
          <ButtonLink href={url} target="_blank" rel="noopener">
            {t('Открыть на OGS')}
          </ButtonLink>
        )}
        <Button variant="primary" wide onClick={onDone}>
          {t('Готово')}
        </Button>
      </SheetEnd>
    </PairSheet>
  )
}

function CopyLink({ id }: { id: string }) {
  const { t } = useI18n()
  const { toast, failure, copy } = useCopyLink(id)
  return (
    <>
      <NoteBox small className={styles['said']} role="status" hidden={!failure}>
        {failure}
      </NoteBox>
      {createPortal(
        <div className={styles['toast']} role="status" hidden={!toast}>
          {toast}
        </div>,
        document.body,
      )}
      <Button className={styles['copy']} onClick={() => void copy()}>
        <Icon name={toast ? 'copied' : 'link'} />
        <span>{t('Скопировать ссылку')}</span>
      </Button>
    </>
  )
}

/** Самый сильный из тех, кого уже встретили. */
const lastMet = (): PersonId =>
  (Object.keys(people) as PersonId[]).findLast((id) => hasMet(getSaved(), id)) ?? 'mika'

function PlayFromHere({ player, at }: { player: ReplayPlayer; at: number }) {
  const { t } = useI18n()
  const [rival] = useState(lastMet)
  const { moves, setup, komi } = player.replay
  const play = () => {
    const before = moves[at - 1]?.color
    const turn = moves[at]?.color ?? (before ? otherColor(before) : 'B')
    const goal = { t: 'Ход {k} из записи', v: { k: at } }
    const start = { side: turn, turn, ...player.boardAt(at).stones(), goal }
    open({ kind: 'free', terms: { rival, size: setup.size, komi: komi ?? 6.5, start } })
  }
  return (
    <Button className={styles['from']} onClick={play}>
      <Portrait {...faceOf(rival)} />
      <span>
        {t('Доиграть отсюда')}
        <small>{t('Соперник: {foe}', { foe: t(people[rival].name) })}</small>
      </span>
    </Button>
  )
}
