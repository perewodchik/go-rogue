import { useI18n } from '@tropa/i18n'
import { Toggle } from './BoardPart.tsx'
import { Graph } from './Graph.tsx'
import { useStudyOptions } from './options.ts'
import styles from './Parts.module.css'
import { isWhole } from './reader.ts'
import type { StudySession } from './session.ts'

/** Что видит компьютер: земля, лучшие ходы и график счёта по ветке. */
export function ScorePart({ session }: { session: StudySession }) {
  const { t } = useI18n()
  const { study } = session.use()
  const { land, best } = useStudyOptions()
  const hasMoves = study.help === 'full'
  return (
    <div className={styles['part']}>
      <div className={styles['row']}>
        <Toggle label={t('Территория')} isOn={land} onPress={() => session.toggle('land')}>
          {t('Территория')}
        </Toggle>
        <Toggle
          label={t('Лучшие ходы')}
          isOn={best && hasMoves}
          isOff={!hasMoves}
          onPress={() => session.toggle('best')}
        >
          {t('Лучшие ходы')}
        </Toggle>
      </div>
      <Below session={session} />
    </div>
  )
}

function Below({ session }: { session: StudySession }) {
  const { t } = useI18n()
  const { study, tree, hasGraph } = session.use()
  const said = (text: string) => <p className={styles['said']}>{text}</p>
  if (study.until === 'answer') return said(t('Лучшие ходы откроются после вашего ответа.'))
  if (study.help === 'own')
    return said(t('Партия идёт: ветки ваши, а подсказки компьютера откроются после неё.'))
  if (study.help === 'count') return said(t('Лучшие ходы откроются после партии.'))
  if (!isWhole(study.view)) return said(t('Счёта здесь нет: видна только часть доски.'))
  if (hasGraph) return <Graph session={session} />
  if (tree.twigs.length < 2) return said(t('После первых ходов здесь будет график счёта.'))
  return (
    <button type="button" className={styles['ask']} onClick={session.drawGraph}>
      {t('Посчитать все ходы')}
    </button>
  )
}
