import { useI18n } from '@tropa/i18n'
import { pointName } from '../../table/index.ts'
import { Key } from './Key.tsx'
import styles from './Keys.module.css'
import type { StudySession } from './session.ts'
import { canCut, pathTo, ROOT, twigAt } from './tree.ts'

/** Слева листают, справа ходят: пас, ход компьютера и «стереть». */
export function MoveRow({ session }: { session: StudySession }) {
  const { t } = useI18n()
  const { study, tree, at, isReading } = session.use()
  const isFirst = at === ROOT
  const isLast = !twigAt(tree, at).kids.length
  const { isOver } = session
  return (
    <div className={styles['moves']}>
      <div className={styles['plate']}>
        <Key icon="toStart" label={t('В начало')} isOff={isFirst} onPress={() => session.step(-Infinity)} />
        <Key icon="stepBack" label={t('Ход назад')} isOff={isFirst} onPress={() => session.step(-1)} />
        <Where session={session} />
        <Key icon="stepForward" label={t('Ход вперёд')} isOff={isLast} onPress={() => session.step(1)} />
        <Key icon="toEnd" label={t('В конец')} isOff={isLast} onPress={() => session.step(Infinity)} />
      </div>
      <div className={styles['plate']}>
        <button
          type="button"
          className={styles['word']}
          aria-disabled={isOver}
          onClick={() => session.play(null)}
        >
          {t('Пас')}
        </button>
        {study.help === 'full' && (
          <Key
            icon="play"
            label={t('Ход компьютера')}
            isOff={isReading || isOver}
            onPress={() => void session.answer()}
          />
        )}
        <Key
          icon="trash"
          label={t('Стереть ход и всё после него')}
          isOff={!canCut(tree, at)}
          onPress={session.erase}
        />
      </div>
    </div>
  )
}

/** «34 D4»: какой это ход и куда. */
function Where({ session }: { session: StudySession }) {
  const { t } = useI18n()
  const { study, tree, at } = session.use()
  const { move } = twigAt(tree, at)
  const count = pathTo(tree, at).length
  const where = move && (move.point ? pointName(move.point, study.setup.size) : t('Пас'))
  return (
    <span className={styles['where']} aria-live="polite">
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
