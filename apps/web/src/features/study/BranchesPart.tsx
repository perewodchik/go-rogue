import { useI18n } from '@tropa/i18n'
import { cx } from '@tropa/ui'
import { Key } from './Key.tsx'
import styles from './Parts.module.css'
import type { StudySession } from './session.ts'
import { twigAt } from './tree.ts'
import { TreeView } from './TreeView.tsx'

/** Карта ходов и заметка к тому, который на доске. */
export function BranchesPart({ session }: { session: StudySession }) {
  const { t } = useI18n()
  const { tree, at, home } = session.use()
  return (
    <div className={cx(styles['part'], styles['branches'])}>
      <TreeView session={session} />
      <div className={styles['row']}>
        <input
          className={styles['note']}
          value={twigAt(tree, at).note ?? ''}
          placeholder={t('Заметка к ходу')}
          aria-label={t('Заметка к ходу')}
          maxLength={300}
          onChange={(event) => session.note(event.target.value)}
        />
        <div className={styles['single']}>
          <Key
            icon="home"
            label={t('К исходной позиции')}
            isOff={at === home}
            onPress={() => session.goTo(home)}
          />
        </div>
      </div>
    </div>
  )
}
