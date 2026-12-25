import { people, type PersonId } from '@tropa/content'
import { useI18n } from '@tropa/i18n'
import { Portrait } from '@tropa/ui'
import { faceOf } from '../../../model/index.ts'
import { bots } from '../core/bots.ts'
import styles from './Roster.module.css'

interface RosterProps {
  chosen: readonly PersonId[]
  onChange(chosen: PersonId[]): void
}
/** Кто играет в турнире: нажали на лицо, и бот вошёл или вышел. */
export function Roster({ chosen, onChange }: RosterProps) {
  const { t } = useI18n()
  // Порядок всегда как на тропе, в каком бы ни отмечали.
  const toggle = (id: PersonId) => onChange(bots.filter((bot) => (bot === id) !== chosen.includes(bot)))
  const isAll = chosen.length === bots.length
  return (
    <div className={styles['roster']}>
      <p>
        <span>{t('Участвуют: {k} из {n}', { k: chosen.length, n: bots.length })}</span>
        <button type="button" onClick={() => onChange(isAll ? [] : [...bots])}>
          {isAll ? t('Снять всех') : t('Выбрать всех')}
        </button>
      </p>
      <div role="group" aria-label={t('Кто участвует')}>
        {bots.map((id) => (
          <button key={id} type="button" aria-pressed={chosen.includes(id)} onClick={() => toggle(id)}>
            <Portrait {...faceOf(id)} />
            <span>{t(people[id].name)}</span>
          </button>
        ))}
      </div>
    </div>
  )
}
