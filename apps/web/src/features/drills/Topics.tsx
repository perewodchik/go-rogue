// Темы одной карточкой: столбец на раздел, у заголовка его картинка, ниже темы и сколько решено.
import { type Cropped, MiniBoard } from '@tropa/board'
import { type Topic, topicGroups, topics } from '@tropa/content'
import { useI18n } from '@tropa/i18n'
import { Card, Icon } from '@tropa/ui'
import { type Saved, skillOf } from '../../model/index.ts'
import { open } from '../../nav/index.ts'
import page from './DrillsScreen.module.css'
import styles from './Topics.module.css'

const corner = (black: string, white = ''): Cropped => ({
  size: 9,
  black: black.split(' '),
  white: white ? white.split(' ') : [],
  window: [0, 0, 6, 3],
})
/** Атари, бамбук, два глаза, перерезание, подход к углу, граница. */
const PICTURES: Record<string, Cropped> = {
  catch: corner('bb ca db', 'cb'),
  shape: corner('cb cc eb ec'),
  life: corner('ba ab bb cb db da'),
  fight: corner('cb dc', 'db cc'),
  board: corner('cc', 'ec'),
  end: corner('ca cb cc bc', 'da db dc cd'),
}

export function Topics({ state }: { state: Saved }) {
  const { t } = useI18n()
  if (!topics.some((topic) => skillOf(state, topic).tasks.length)) return null
  return (
    <Card aria-label={t('По темам')}>
      <h2 className={page['title']}>{t('По темам')}</h2>
      <ul className={styles['sheets']}>
        {topicGroups.map(({ id, title }) => (
          <li key={id}>
            <header>
              <h3>{t(title)}</h3>
              <MiniBoard position={PICTURES[id]!} size={96} />
            </header>
            {topics
              .filter(({ group }) => group === id)
              .map((topic) => (
                <Line key={topic.id} topic={topic} state={state} />
              ))}
          </li>
        ))}
      </ul>
    </Card>
  )
}

function Line({ topic, state }: { topic: Topic; state: Saved }) {
  const { t } = useI18n()
  const { tasks, solved } = skillOf(state, topic)
  const title = t(topic.title)
  if (!tasks.length) return <p>{title}</p>
  return (
    <button type="button" onClick={() => open({ kind: 'topic', topic: topic.id })}>
      <b>{title}</b>
      {solved === tasks.length ? <Icon name="tick" /> : <span>{`${solved}/${tasks.length}`}</span>}
    </button>
  )
}
