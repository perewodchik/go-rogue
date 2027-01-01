// Черновик новой «Практики»: зал, где тренируются.
// Стена со свитком, листами и табличками, внизу татами с досками.
// Живёт во вкладке «Разработка». Внутренние страницы те же, что у нынешней.
import { BoardArt, type Cropped, FigureArt, MiniBoard } from '@tropa/board'
import { positions, type Topic, topics } from '@tropa/content'
import { useI18n } from '@tropa/i18n'
import { Button, Icon, Meter } from '@tropa/ui'
import { useState } from 'react'
import { artUrl, getSaved, isDone, lessonOfPosition, type Saved, skillOf } from '../../../model/index.ts'
import { go, open } from '../../../nav/index.ts'
import { chooseMain, type MainThing } from '../choose-main.ts'
import { FIGURES } from './figures.ts'
import styles from './PracticeDraft.module.css'
import { Window } from './Window.tsx'

interface Deck {
  id: string
  title: string
  about: string
  done: number
  of: number
  cards: Cropped[]
  open(): void
}
/** decks: сборники задач. Их собирает app. */
export default function PracticeDraft({ decks }: { decks(state: Saved): Deck[] }) {
  const { t } = useI18n()
  // Разминку выбирают один раз: пока человек смотрит на страницу, она не перемешивается.
  const [state] = useState(getSaved)
  const [main] = useState(() => chooseMain(state))
  const known = topics.filter((topic) => skillOf(state, topic).tasks.length > 0)
  const games = positions.flatMap((_, index) => (isDone(state, lessonOfPosition(index)!) ? [index] : []))
  return (
    <div className={styles['room']}>
      <div className={styles['wall']}>
        <div className={styles['front']}>
          <Scroll main={main} />
          <Window className={styles['window']} />
          <img src={artUrl('p-bowl')} alt="" />
        </div>
        <section>
          <h2>{t('Сборники задач')}</h2>
          <ul className={styles['decks']}>
            {decks(state).map((deck) => (
              <Sheets key={deck.id} {...deck} />
            ))}
          </ul>
        </section>
        {known.length > 0 && (
          <section>
            <h2>{t('По темам')}</h2>
            <ul className={styles['plates']}>
              {known.map((topic) => (
                <Plate key={topic.id} topic={topic} state={state} />
              ))}
            </ul>
          </section>
        )}
      </div>
      <section className={styles['floor']}>
        {games.length > 0 && (
          <>
            <h2>{t('Доиграть позицию')}</h2>
            <ul className={styles['seats']}>
              {games.map((index) => (
                <Seat key={index} index={index} isWon={isDone(state, `pos-${index}`)} />
              ))}
            </ul>
          </>
        )}
      </section>
    </div>
  )
}

/** Свиток на стене: одно главное дело. */
function Scroll({ main }: { main: MainThing }) {
  const start = () => (main.start ? open(main.start) : go({ screen: 'trail' }))
  // Про разминку всё сказано в названии, остальным нужна строка пояснения.
  const isMix = main.start?.kind === 'mix'
  return (
    <section className={styles['scroll']}>
      <h1>{main.title}</h1>
      {!isMix && <p>{main.text}</p>}
      <div>
        <Button variant="primary" onClick={start}>
          {main.label}
        </Button>
        {main.repeat && <Button onClick={() => open({ kind: 'mistakes' })}>{main.repeat}</Button>}
      </div>
    </section>
  )
}

/** Листы сборника приколоты к стене: сверху те задачи, до которых дошли. */
const Sheets = ({ title, about, done, of, cards, open }: Deck) => (
  <li>
    <button type="button" className={styles['deck']} title={about} onClick={open}>
      <span className={styles['sheets']}>
        {cards.map((card, i) => (
          <span key={i}>
            <MiniBoard position={card} size={120} />
          </span>
        ))}
      </span>
      <b>{title}</b>
      <small>
        {done}/{of}
      </small>
    </button>
  </li>
)

/** Табличка на гвозде, как имена учеников в додзё. Решено всё: на ней печать. */
function Plate({ topic, state }: { topic: Topic; state: Saved }) {
  const { t } = useI18n()
  const { tasks, solved } = skillOf(state, topic)
  const isAll = solved === tasks.length
  return (
    <li>
      <button
        type="button"
        className={styles['plate']}
        onClick={() => open({ kind: 'topic', topic: topic.id })}
      >
        <FigureArt figure={FIGURES[topic.id]!} />
        <b>{t(topic.title)}</b>
        {isAll ? (
          <i className={styles['seal']} title={t('Пройдено')}>
            <Icon name="tick" />
          </i>
        ) : (
          <span className={styles['part']} title={`${solved}/${tasks.length}`}>
            <Meter done={solved} of={tasks.length} />
          </span>
        )}
      </button>
    </li>
  )
}

/** Доска на татами, по обе стороны подушки. */
function Seat({ index, isWon }: { index: number; isWon: boolean }) {
  const { t } = useI18n()
  const { title, goal, black, white } = positions[index]!
  return (
    <li>
      <button type="button" title={t(goal)} onClick={() => open({ kind: 'position', index })}>
        <span className={styles['board']}>
          <BoardArt size={9} black={black} white={white} />
        </span>
        <b>{t(title)}</b>
        {isWon && (
          <i className={styles['seal']} title={t('Доиграна с победой')}>
            <Icon name="tick" />
          </i>
        )}
      </button>
    </li>
  )
}
