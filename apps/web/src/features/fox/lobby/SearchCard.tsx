import { otherColor } from '@tropa/go'
import { useI18n } from '@tropa/i18n'
import type { FoxAction, FoxGame, FoxView } from '@tropa/protocol'
import { Button, Card, Confirm, cx, NoteBox } from '@tropa/ui'
import { useState } from 'react'
import { open } from '../../../nav/index.ts'
import { errorText } from '../../../platform/index.ts'
import { useHall } from '../core/halls.ts'
import { act, leave, useFox } from '../core/session.ts'
import { gradeText } from '../core/words.ts'
import styles from './FoxPane.module.css'
import { Halls } from './Halls.tsx'
import { Seeking } from './Seeking.tsx'

/** Кто вошёл, где искать и как идёт поиск. */
export function SearchCard({ view }: { view: FoxView }) {
  const { t } = useI18n()
  const { status, halls, search, missed, game } = view
  const isLinked = useFox((state) => state.isLinked)
  const hall = useHall(halls)
  const [flaw, setFlaw] = useState('')
  const send = (action: FoxAction) => {
    setFlaw('')
    act(action).catch((error: unknown) => setFlaw(errorText(error)))
  }
  const isReady = status === 'on' && isLinked
  const note =
    flaw ||
    (missed === 'nobody' &&
      t('За минуту никого не нашлось. Попробуйте ещё раз или выберите зал, где больше людей.')) ||
    (missed === 'refused' && t('Fox не начал поиск. Попробуйте ещё раз или выберите другой зал.'))
  return (
    <Card className={styles['card']}>
      <header className={styles['header']}>
        <h1>{t('Партия на Fox')}</h1>
        <Account view={view} isReady={isReady} />
      </header>
      {!isReady && (
        <NoteBox small>
          {isLinked ? t('Связь с Fox пропала. Подключаемся снова…') : t('Связь пропала. Подключаюсь снова…')}
        </NoteBox>
      )}
      {game?.phase === 'play' ? (
        <Started game={game} />
      ) : search ? (
        <Seeking search={search} halls={halls} onStop={() => send({ type: 'stop' })} />
      ) : hall ? (
        <>
          <Halls halls={halls} chosen={hall} />
          {note && <NoteBox small>{note}</NoteBox>}
          <Button
            variant="primary"
            wide
            disabled={!isReady}
            onClick={() => send({ type: 'find', hall: hall.id })}
          >
            {t('Найти соперника')}
          </Button>
        </>
      ) : (
        <p>{t('Fox не прислал ни одного зала. Выйдите и войдите снова.')}</p>
      )}
    </Card>
  )
}

/** Часы идут и без нас, поэтому возвращаем за доску, а не к поиску. */
function Started({ game: { players, me } }: { game: FoxGame }) {
  const { t } = useI18n()
  return (
    <>
      <p>
        <b>{t('Партия идёт: {foe}', { foe: players[otherColor(me)].name })}</b>
      </p>
      <Button variant="primary" wide onClick={() => open({ kind: 'fox' })}>
        {t('Вернуться за доску')}
      </Button>
    </>
  )
}

function Account({ view: { user, status, game }, isReady }: { view: FoxView; isReady: boolean }) {
  const { t } = useI18n()
  const [isAsking, setAsking] = useState(false)
  const lamp = isReady ? styles['on'] : status === 'lost' ? styles['wait'] : styles['lost']
  const isPlaying = game?.phase === 'play'
  if (isAsking && isPlaying)
    return (
      <Confirm
        title={t('Выйти из Fox?')}
        text={t('Партия ещё идёт. Часы не остановятся, и время может выйти.')}
        yes={t('Выйти')}
        no={t('Остаться')}
        onYes={() => void leave()}
        onNo={() => setAsking(false)}
      />
    )
  return (
    <p className={styles['account']}>
      <i className={cx(styles['lamp'], lamp)} />
      <b>{user?.name || 'Fox'}</b>
      <span className={styles['soft']}>{gradeText(user?.grade ?? null)}</span>
      <button
        type="button"
        className={styles['link']}
        onClick={() => (isPlaying ? setAsking(true) : void leave())}
      >
        {t('Выйти')}
      </button>
    </p>
  )
}
