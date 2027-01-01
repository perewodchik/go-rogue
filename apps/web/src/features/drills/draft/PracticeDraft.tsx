// Черновик новой «Практики»: стол ученика на рассвете, вид сверху, как за партией.
// Доски здесь только там, где за них садятся. Сборники это стопки карточек, темы записаны в тетради.
import { BoardArt } from '@tropa/board'
import { positions } from '@tropa/content'
import { useI18n } from '@tropa/i18n'
import { Button, cx, Icon } from '@tropa/ui'
import { type CSSProperties, useEffect, useState } from 'react'
import { artUrl, getSaved, isDone, lessonOfPosition, type Saved } from '../../../model/index.ts'
import { go, open } from '../../../nav/index.ts'
import { chooseMain, type MainThing } from '../choose-main.ts'
import { pictureOfPlay } from '../picture.ts'
import { type Deck, Decks } from './Decks.tsx'
import { Diary } from './Diary.tsx'
import styles from './PracticeDraft.module.css'

interface PracticeProps {
  /** Сборники задач. Их собирает app. */
  decks(state: Saved): Deck[]
  /** Стоит на месте раздела: стол во весь экран, меню висит над ним. */
  isPage?: boolean
}
export default function PracticeDraft({ decks, isPage }: PracticeProps) {
  const { t } = useI18n()
  // Разминку выбирают один раз: пока человек смотрит на страницу, она не перемешивается.
  const [state] = useState(getSaved)
  const [main] = useState(() => chooseMain(state))
  const games = positions.flatMap((_, index) => (isDone(state, lessonOfPosition(index)!) ? [index] : []))
  useVeil(isPage)
  return (
    <div
      className={cx(styles['desk'], isPage && styles['whole'])}
      style={{ '--art': `url("${artUrl('table-dawn')}")` } as CSSProperties}
    >
      <section className={styles['main']}>
        <FirstBoard main={main} />
        <WarmUp main={main} />
      </section>
      <section>
        <h2>{t('Сборники задач')}</h2>
        <Decks decks={decks(state)} />
      </section>
      <Diary state={state} />
      {games.length > 0 && (
        <section>
          <h2>{t('Доиграть позицию')}</h2>
          <ul className={styles['games']}>
            {games.map((index) => (
              <Game key={index} index={index} isWon={isDone(state, `pos-${index}`)} />
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}

/** Пелена под меню цвета стола, пока он во весь экран. */
function useVeil(isPage?: boolean): void {
  useEffect(() => {
    if (!isPage) return
    document.body.style.setProperty('--veil', '#2c466e')
    return () => void document.body.style.removeProperty('--veil')
  }, [isPage])
}

const begin = ({ start }: MainThing) => (start ? open(start) : go({ screen: 'trail' }))

/** Главная доска стола: на ней уже стоит первая задача. Сесть за неё можно и нажав на саму доску. */
const FirstBoard = ({ main }: { main: MainThing }) => (
  <button type="button" className={styles['board']} tabIndex={-1} aria-hidden onClick={() => begin(main)}>
    <BoardArt position={main.pile[0] ?? { size: 9, black: [], white: [] }} />
  </button>
)

function WarmUp({ main }: { main: MainThing }) {
  // Про разминку всё сказано в названии, остальным нужна строка пояснения.
  const isMix = main.start?.kind === 'mix'
  return (
    <div className={styles['words']}>
      <h1>{main.title}</h1>
      {!isMix && <p>{main.text}</p>}
      <div>
        <Button variant="primary" onClick={() => begin(main)}>
          {main.label}
        </Button>
        {main.repeat && <Button onClick={() => open({ kind: 'mistakes' })}>{main.repeat}</Button>}
      </div>
    </div>
  )
}

function Game({ index, isWon }: { index: number; isWon: boolean }) {
  const { t } = useI18n()
  const position = positions[index]!
  return (
    <li>
      <button type="button" title={t(position.goal)} onClick={() => open({ kind: 'position', index })}>
        <span className={styles['board']}>
          <BoardArt position={pictureOfPlay(position)} />
        </span>
        <b>
          {t(position.title)}
          {isWon && (
            <i title={t('Доиграна с победой')}>
              <Icon name="tick" />
            </i>
          )}
        </b>
      </button>
    </li>
  )
}
