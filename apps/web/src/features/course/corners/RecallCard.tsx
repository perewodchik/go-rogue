// Карточка «Вспомнить сегодня»: видна, только когда чему-то пришёл срок.
import { useI18n } from '@tropa/i18n'
import { ButtonLink, Card } from '@tropa/ui'
import { useSaved } from '../../../model/index.ts'
import { toCourse } from '../links.ts'
import { SHAPE_BRIEFS } from '../shapes/briefs.ts'
import { BRIEFS, RECALL } from './briefs.ts'
import { dueToday } from './repeat.ts'
import styles from './corners.module.css'

export function RecallCard() {
  const { t } = useI18n()
  const state = useSaved()
  const due = dueToday(state)
  const names = [...BRIEFS, ...SHAPE_BRIEFS].filter(({ id }) => due.includes(id)).map(({ title }) => t(title))
  if (!names.length) return null
  return (
    <Card className={styles['recall']}>
      <div>
        <h3>{t('Вспомнить сегодня')}</h3>
        <p>{names.join(', ')}</p>
      </div>
      <ButtonLink {...toCourse(RECALL)}>{t('Вспомнить')}</ButtonLink>
    </Card>
  )
}
