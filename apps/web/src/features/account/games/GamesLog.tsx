// Все партии: с тропы, по ссылке, с OGS и из файлов.
import { useI18n } from '@tropa/i18n'
import type { HistoryKind } from '@tropa/protocol'
import { Button, Card, NoteBox } from '@tropa/ui'
import type { ReactNode } from 'react'
import { useSaved } from '../../../model/index.ts'
import { go, turnTo } from '../../../nav/index.ts'
import { type GameEntry, joinGames } from './entry.ts'
import { GameList } from './GameList.tsx'
import styles from './GamesLog.module.css'
import { KINDS, kindsName } from './kinds.ts'
import { useCopyLink } from './use-copy-link.ts'
import { useHistory } from './use-history.ts'

export function GamesLog({ kind: asked, sgf }: { kind?: HistoryKind; sgf: ReactNode }) {
  const { t } = useI18n()
  const kind = asked && KINDS.includes(asked) ? asked : undefined
  const own = useSaved((state) => state.games)
  const history = useHistory(kind)
  const { copied, said, copy } = useCopyLink()
  const all = joinGames(own, history.items, history.more ? history.items.at(-1)?.at : undefined)
  const counts = countKinds(all, history.counts)
  const total = Object.values(counts).reduce((sum, count) => sum + count, 0)
  return (
    <Card>
      <header className={styles['header']}>
        <h1>{t('Партии')}</h1>
        <Filter kind={kind} counts={counts} total={total} />
      </header>
      <NoteBox small className={styles['said']} role="status" hidden={!said}>
        {said}
      </NoteBox>
      <GameList
        games={all.filter((game) => !kind || game.kind === kind)}
        back={{ screen: 'account', tab: 'games', ...(kind && { kind }) }}
        copied={copied}
        onCopy={(game) => void copy(game)}
        empty={<Nothing hasOthers={!!total} />}
      />
      {(history.isLost || history.more) && (
        <div className={styles['more']}>
          {history.isLost ? (
            <p>{t('С сервера записи сейчас не пришли, показаны те, что есть в браузере.')}</p>
          ) : (
            <Button onClick={history.loadMore}>{t('Показать ещё')}</Button>
          )}
        </div>
      )}
      {sgf}
    </Card>
  )
}

type Counts = Partial<Record<HistoryKind, number>>
function countKinds(games: GameEntry[], far: Counts | null): Record<string, number> {
  const counts: Record<string, number> = {}
  for (const { kind } of games) counts[kind] = (counts[kind] ?? 0) + 1
  for (const [kind, count] of Object.entries(far ?? {})) counts[kind] = Math.max(counts[kind] ?? 0, count)
  return counts
}

interface FilterProps {
  kind: HistoryKind | undefined
  counts: Record<string, number>
  total: number
}
function Filter({ kind, counts, total }: FilterProps) {
  const i18n = useI18n()
  const found = KINDS.filter((id) => counts[id])
  const choices: [HistoryKind | undefined, string, number][] = [
    [undefined, i18n.t('Все'), total],
    ...KINDS.filter((id) => counts[id] || id === kind).map((id): [HistoryKind, string, number] => [
      id,
      kindsName(id, i18n),
      counts[id] ?? 0,
    ]),
  ]
  const pick = (next: HistoryKind | undefined) =>
    turnTo({ screen: 'account', tab: 'games', ...(next && { kind: next }) }, { replace: true })
  return (
    <div className={styles['kinds']} role="group" aria-label={i18n.t('Вид партий')}>
      {(found.length > 1 || kind) &&
        choices.map(([id, name, count]) => (
          <button key={name} type="button" aria-pressed={id === kind} onClick={() => pick(id)}>
            {name}
            <small>{count}</small>
          </button>
        ))}
    </div>
  )
}

function Nothing({ hasOthers }: { hasOthers: boolean }) {
  const { t } = useI18n()
  return (
    <li className={styles['none']}>
      <div>
        <h2>{hasOthers ? t('Здесь пока пусто') : t('Партий ещё не было')}</h2>
        <p>{t('Сюда попадают партии с соперниками, по ссылке, с OGS и загруженные записи.')}</p>
      </div>
      <Button variant="primary" onClick={() => go({ screen: 'play' })}>
        {t('Найти соперника')}
      </Button>
    </li>
  )
}
