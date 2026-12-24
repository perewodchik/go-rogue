import { useI18n } from '@tropa/i18n'
import type { HistoryItem } from '@tropa/protocol'
import { Button, Card, cx, NoteBox } from '@tropa/ui'
import { useSaved } from '../../../model/index.ts'
import { go } from '../../../nav/index.ts'
import { joinGames } from '../games/entry.ts'
import { GameList } from '../games/GameList.tsx'
import { useCopyLink } from '../games/use-copy-link.ts'
import styles from './LastGames.module.css'

const SHOWN = 4
/** Последние партии. far: что прислал сервер. */
export function LastGames({ far, className }: { far: HistoryItem[]; className?: string }) {
  const { t } = useI18n()
  const own = useSaved((state) => state.games)
  const { copied, said, copy } = useCopyLink()
  const games = joinGames(own, far).slice(0, SHOWN)
  return (
    <Card className={cx(styles['last'], className)}>
      <header>
        <h2>{t('Последние партии')}</h2>
        {!!games.length && (
          <Button aria-label={t('Все партии')} onClick={() => go({ screen: 'account', tab: 'games' })}>
            {t('Все')}
          </Button>
        )}
      </header>
      <NoteBox small className={styles['said']} role="status" hidden={!said}>
        {said}
      </NoteBox>
      {games.length ? (
        <GameList
          games={games}
          back={{ screen: 'account' }}
          copied={copied}
          onCopy={(game) => void copy(game)}
        />
      ) : (
        <p className={styles['none']}>{t('Первая партия ждёт на тропе.')}</p>
      )}
    </Card>
  )
}
