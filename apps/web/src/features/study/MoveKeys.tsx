import { useI18n } from '@tropa/i18n'
import { Icon, type IconName } from '@tropa/ui'
import { pointName } from '../../table/index.ts'
import type { StudySession } from './session.ts'
import styles from './Keys.module.css'
import { canCut, pathTo, ROOT, twigAt } from './tree.ts'

/** По дереву назад и вперёд, возврат к позиции, с которой открыли, и удаление ветки. */
export function MoveKeys({ session }: { session: StudySession }) {
  const { t } = useI18n()
  const { tree, at, home } = session.use()
  const isLast = !twigAt(tree, at).kids.length
  return (
    <div className={styles['row']}>
      <Key icon="toStart" label={t('В начало')} isOff={at === ROOT} onPress={() => session.step(-Infinity)} />
      <Key icon="stepBack" label={t('Ход назад')} isOff={at === ROOT} onPress={() => session.step(-1)} />
      <Place session={session} />
      <Key icon="stepForward" label={t('Ход вперёд')} isOff={isLast} onPress={() => session.step(1)} />
      <Key icon="toEnd" label={t('В конец')} isOff={isLast} onPress={() => session.step(Infinity)} />
      <Key
        icon="home"
        label={t('К исходной позиции')}
        isOff={at === home}
        onPress={() => session.goTo(home)}
      />
      <Key
        icon="trash"
        label={t('Стереть ход и всё после него')}
        isOff={!canCut(tree, at)}
        onPress={session.erase}
      />
    </div>
  )
}

interface KeyProps {
  icon: IconName
  label: string
  isOff?: boolean
  isOn?: boolean
  onPress(): void
}
export const Key = ({ icon, label, isOff, isOn, onPress }: KeyProps) => (
  <button
    type="button"
    className={styles['key']}
    aria-label={label}
    title={label}
    aria-disabled={isOff}
    aria-pressed={isOn}
    // disabled снял бы фокус с кнопки, и стрелки перестали бы листать.
    onClick={isOff ? undefined : onPress}
  >
    <Icon name={icon} />
  </button>
)

/** «34 · D4»: какой это ход и куда. */
function Place({ session }: { session: StudySession }) {
  const { t } = useI18n()
  const { study, tree, at } = session.use()
  const { move } = twigAt(tree, at)
  const count = pathTo(tree, at).length
  const where = move && (move.point ? pointName(move.point, study.setup.size) : t('Пас'))
  return (
    <span className={styles['place']} aria-live="polite">
      {where ? (
        <>
          <b>{count}</b> {where}
        </>
      ) : (
        t('Начало')
      )}
    </span>
  )
}
