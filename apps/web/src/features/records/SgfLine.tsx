import { useI18n } from '@tropa/i18n'
import { FileButton } from '@tropa/ui'
import { useState } from 'react'
import { openSgf, sgfProblem } from './open-sgf.ts'
import styles from './SgfLine.module.css'

/** Открыть свой файл SGF. Стоит под списком партий: туда запись и ляжет. */
export function SgfLine() {
  const { t } = useI18n()
  const [flaw, setFlaw] = useState('')
  return (
    <div className={styles['line']}>
      <p role="status">
        {flaw || t('Запись из другой программы можно пролистать и доиграть с любого хода.')}
      </p>
      <FileButton
        accept=".sgf,.txt"
        onFile={(file) => openSgf(file).catch((error) => setFlaw(sgfProblem(error)))}
      >
        {t('Открыть файл SGF')}
      </FileButton>
    </div>
  )
}
