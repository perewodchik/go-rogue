import type { Note } from '@tropa/content'
import { useI18n } from '@tropa/i18n'
import { Portrait } from '@tropa/ui'
import { faceOf } from '../../../model/index.ts'
import { giverOf } from './collected.ts'
import styles from './Note.module.css'

/** Записку открыли по ссылке, а её ещё нет: кто отдаст. */
export function Missing({ note }: { note: Note }) {
  const { t } = useI18n()
  return (
    <div className={styles['missing']}>
      <Portrait {...faceOf(giverOf(note))} />
      <h2>{t(note.title)}</h2>
      <p>{t('Этой записки у вас ещё нет. Её отдаст соперник после партии.')}</p>
    </div>
  )
}
