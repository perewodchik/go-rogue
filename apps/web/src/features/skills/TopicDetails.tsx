import { findLesson, type Topic } from '@tropa/content'
import { type Translator, useI18n } from '@tropa/i18n'
import { Button, cx } from '@tropa/ui'
import {
  chooseTasks,
  isDone,
  nextOfTopic,
  openPositions,
  type Saved,
  type Skill,
  skillOf,
} from '../../model/index.ts'
import { go, open } from '../../nav/index.ts'
import { Rungs } from './Rungs.tsx'
import styles from './TopicDetails.module.css'

export interface TopicDetailsProps {
  topic: Topic
  state: Saved
  /** Отдельной карточкой с названием, а не под строкой темы. */
  isCard: boolean
}
export function TopicDetails({ topic, state, isCard }: TopicDetailsProps) {
  const i18n = useI18n()
  const { t } = i18n
  const skill = skillOf(state, topic, Date.now())
  const fresh = freshness(skill, i18n)
  const later = whereNext(state, skill, i18n)
  return (
    <div className={cx(styles['details'], isCard && styles['card'])} aria-live="polite">
      {isCard && <h3>{t(topic.title)}</h3>}
      {fresh && <p className={cx(styles['fresh'], skill.due && styles['due'])}>{fresh}</p>}
      {skill.open && <Rungs lines={linesOf(skill, i18n)} />}
      {skill.open && topic.inGames && <p className={styles['small']}>{countedIn(topic.id, i18n)}</p>}
      {later && <p className={styles['small']}>{later}</p>}
      <Ways topic={topic} state={state} />
    </div>
  )
}

/** Чем заняться по теме. */
function Ways({ topic, state }: { topic: Topic; state: Saved }) {
  const { t } = useI18n()
  const positions = openPositions(state, topic)
  const position = positions.find((index) => !isDone(state, `pos-${index}`)) ?? positions[0]
  return (
    <div className={styles['ways']}>
      {chooseTasks(state, topic).length > 0 && (
        <Button onClick={() => open({ kind: 'topic', topic: topic.id })}>{t('Задачи')}</Button>
      )}
      {position !== undefined && (
        <Button onClick={() => open({ kind: 'position', index: position })}>{t('Доиграть')}</Button>
      )}
      <Button onClick={() => go({ screen: 'book', place: { shelf: 'manual', page: topic.page } })}>
        {t('Страница учебника')}
      </Button>
    </div>
  )
}

const linesOf = ({ facts }: Skill, { t, phrase }: Translator) =>
  facts.map(({ ok, met, off, text }) => {
    const said = phrase(text)
    const waits = met && !ok
    return {
      text: waits ? `${said}. ${t('Засчитаем после предыдущей ступени')}` : said,
      isOn: ok,
      isOff: off,
    }
  })

function freshness({ due, dueAt, last }: Skill, { t, date }: Translator): string {
  if (due) return t('Пора освежить. Последний верный ответ был {d}.', { d: date(last!) })
  return dueAt ? t('Держится. Освежить стоит после {d}.', { d: date(dueAt) }) : ''
}

function whereNext(state: Saved, { topic, open }: Skill, { t }: Translator): string {
  const { lesson, district } = nextOfTopic(state, topic)
  if (!district) return ''
  const d = t(district.name)
  if (!lesson) return t('Откроется в районе «{d}».', { d })
  const place = { l: t(findLesson(lesson)!.title), d }
  return open ? t('Дальше в теме урок «{l}», {d}.', place) : t('Откроет урок «{l}», {d}.', place)
}

/** Что считается случаем в партии. */
function countedIn(topic: string, { t }: Translator): string {
  const texts: Record<string, () => string> = {
    atari: () => t('Считаем, когда можно снять чужие камни в атари или спасти свои.'),
    snap: () => t('Считаем, когда вброс ловит больше камней, чем отдаёт.'),
    link: () => t('Считаем, когда разрез поставил бы ваши камни в атари.'),
    eyes: () => t('Считаем свои группы от шести камней, которые дожили до подсчёта.'),
    finish: () => t('Считаем, не осталось ли после вашего паса захвата трёх камней и больше.'),
  }
  return texts[topic]!()
}
