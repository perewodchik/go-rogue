import { useI18n } from '@tropa/i18n'
import type { HistoryItem } from '@tropa/protocol'
import { Button, Card } from '@tropa/ui'
import { useSaved } from '../../../model/index.ts'
import { go } from '../../../nav/index.ts'
import { joinGames } from '../games/entry.ts'
import { GameList } from '../games/GameList.tsx'
import page from './Home.module.css'
import styles from './LastGames.module.css'

const SHOWN = 3
/** Последние партии. far: что прислал сервер. */
export function LastGames({ far }: { far: HistoryItem[] }) {
  const { t } = useI18n()
  const own = useSaved((state) => state.games)
  const games = joinGames(own, far).slice(0, SHOWN)
  return (
    <Card>
      <header className={page['head']}>
        <h2>{t('Последние партии')}</h2>
        {!!games.length && (
          <Button aria-label={t('Все партии')} onClick={() => go({ screen: 'account', tab: 'games' })}>
            {t('Все')}
          </Button>
        )}
      </header>
      {games.length ? (
        <GameList games={games} back={{ screen: 'account' }} />
      ) : (
        <p className={styles['none']}>{t('Первая партия ждёт на тропе.')}</p>
      )}
    </Card>
  )
}
