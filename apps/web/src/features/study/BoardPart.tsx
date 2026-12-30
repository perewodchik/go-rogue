import { useI18n } from '@tropa/i18n'
import { cx, Icon, type IconName, Segmented } from '@tropa/ui'
import { type ReactNode, useEffect, useState } from 'react'
import { copyText, downloadFile } from '../../platform/index.ts'
import { useStudyOptions } from './options.ts'
import { sgfOf } from './pack.ts'
import styles from './Parts.module.css'
import { isWhole } from './reader.ts'
import type { StudySession, Tool } from './session.ts'

/** Чем ставить, что видно на доске и куда её унести. */
export function BoardPart({ session }: { session: StudySession }) {
  const { t } = useI18n()
  const { study, tool, isWide } = session.use()
  const numbers = useStudyOptions((options) => options.numbers)
  const drawn = (value: Tool, icon: IconName, hint: string) => ({ value, hint, label: <Icon name={icon} /> })
  return (
    <div className={cx(styles['part'], styles['board'])}>
      <Segmented
        label={t('Что ставить')}
        width="fill"
        className={styles['tools']}
        options={[
          drawn('turns', 'turns', t('По очереди')),
          drawn('B', 'blackStone', t('Только чёрные')),
          drawn('W', 'whiteStone', t('Только белые')),
          drawn('letter', 'letter', t('Буквы')),
        ]}
        value={tool}
        onChange={session.pick}
      />
      <div className={styles['row']}>
        <Toggle label={t('Номера ходов')} isOn={numbers} onPress={() => session.toggle('numbers')}>
          {t('Номера')}
        </Toggle>
        {!isWhole(study.view) && (
          <Toggle label={t('Вся доска')} isOn={isWide} onPress={session.widen}>
            {t('Вся доска')}
          </Toggle>
        )}
        <Sgf session={session} />
      </div>
    </div>
  )
}

interface ToggleProps {
  label: string
  isOn: boolean
  isOff?: boolean
  onPress(): void
  children: ReactNode
}
export const Toggle = ({ label, isOn, isOff, onPress, children }: ToggleProps) => (
  <button
    type="button"
    className={styles['toggle']}
    aria-label={label}
    aria-pressed={isOn}
    disabled={isOff}
    onClick={onPress}
  >
    {children}
  </button>
)

/** Запись с ветками и заметками: в буфер и файлом. */
function Sgf({ session }: { session: StudySession }) {
  const { t } = useI18n()
  const [isDone, setDone] = useState(false)
  useEffect(() => {
    if (!isDone) return
    const timer = setTimeout(() => setDone(false), 1600)
    return () => clearTimeout(timer)
  }, [isDone])
  const { study, tree } = session.use()
  const text = () => sgfOf(tree, study.komi)
  const copy = async () => setDone(await copyText(text()))
  const copied = isDone ? t('Скопировано') : t('Скопировать SGF с ветками')
  return (
    <>
      <button
        type="button"
        className={styles['toggle']}
        aria-label={copied}
        title={copied}
        onClick={() => void copy()}
      >
        <Icon name={isDone ? 'copied' : 'copy'} /> SGF
      </button>
      <button
        type="button"
        className={styles['square']}
        aria-label={t('Скачать SGF с ветками')}
        title={t('Скачать SGF с ветками')}
        onClick={() => downloadFile('analysis.sgf', text(), 'application/x-go-sgf')}
      >
        <Icon name="download" />
      </button>
    </>
  )
}
