import { useI18n } from '@tropa/i18n'
import { Icon, type IconName, Segmented } from '@tropa/ui'
import { useEffect, useState } from 'react'
import { copyText } from '../../platform/index.ts'
import { Key } from './MoveKeys.tsx'
import styles from './Keys.module.css'
import { useStudyOptions } from './options.ts'
import { sgfOf } from './pack.ts'
import { isWhole } from './reader.ts'
import type { StudySession, Tool } from './session.ts'

/** Чем ставить, что показать и куда унести. */
export function Tools({ session }: { session: StudySession }) {
  const { t } = useI18n()
  const { study, tool } = session.use()
  const { land, best, numbers } = useStudyOptions()
  const named = (value: Tool, icon: IconName, hint: string) => ({ value, hint, label: <Icon name={icon} /> })
  return (
    <>
      <div className={styles['row']}>
        <Segmented
          label={t('Что ставить')}
          className={styles['tools']}
          options={[
            named('turns', 'turns', t('По очереди')),
            named('B', 'blackStone', t('Только чёрные')),
            named('W', 'whiteStone', t('Только белые')),
            named('letter', 'letter', t('Буквы')),
          ]}
          value={tool}
          onChange={session.pick}
        />
        <button type="button" className={styles['pass']} onClick={() => session.play(null)}>
          {t('Пас')}
        </button>
        <Key
          icon="numbers"
          label={t('Номера ходов')}
          isOn={numbers}
          onPress={() => session.toggle('numbers')}
        />
        <Widen session={session} />
        <CopyKey session={session} />
      </div>
      <div className={styles['views']}>
        <button type="button" aria-pressed={land} onClick={() => session.toggle('land')}>
          {t('Территория')}
        </button>
        <button
          type="button"
          aria-pressed={best && study.help === 'full'}
          disabled={study.help !== 'full'}
          onClick={() => session.toggle('best')}
        >
          {t('Лучшие ходы')}
        </button>
      </div>
    </>
  )
}

/** Рисунок показывает кусок доски: можно раскрыть её всю. */
function Widen({ session }: { session: StudySession }) {
  const { t } = useI18n()
  const { study, isWide } = session.use()
  if (isWhole(study.view)) return null
  return <Key icon="crop" label={t('Вся доска')} isOn={isWide} onPress={session.widen} />
}

function CopyKey({ session }: { session: StudySession }) {
  const { t } = useI18n()
  const [isDone, setDone] = useState(false)
  useEffect(() => {
    if (!isDone) return
    const timer = setTimeout(() => setDone(false), 1600)
    return () => clearTimeout(timer)
  }, [isDone])
  const { study, tree } = session.use()
  const copy = async () => setDone(await copyText(sgfOf(tree, study.komi)))
  return (
    <Key
      icon={isDone ? 'copied' : 'copy'}
      label={isDone ? t('Скопировано') : t('Скопировать SGF с ветками')}
      onPress={() => void copy()}
    />
  )
}
