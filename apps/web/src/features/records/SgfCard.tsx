import { useI18n } from '@tropa/i18n'
import { ButtonLink, Card, FileButton } from '@tropa/ui'
import { useState } from 'react'
import { openSgf, sgfProblem } from './open-sgf.ts'
import styles from './SgfCard.module.css'

/** Записи из Fox и других программ: открыть файл SGF. */
export function SgfCard({ className }: { className?: string }) {
  const { t } = useI18n()
  const [flaw, setFlaw] = useState('')
  return (
    <Card className={`${styles['card']} ${className ?? ''}`}>
      <div className={styles['about']}>
        <h2>{t('Записи из Fox и других программ')}</h2>
        <p>
          {t('Откройте файл SGF: его можно пролистать и доиграть с любого хода против соперника с тропы.')}
        </p>
        <p className={styles['small']}>
          {t(
            'Играть в Fox можно только в их программе. Чужие доски запрещены правилами, за них могут закрыть аккаунт.',
          )}
        </p>
        {flaw && <p>{flaw}</p>}
      </div>
      <div className={styles['actions']}>
        <FileButton
          variant="primary"
          accept=".sgf,.txt"
          onFile={(file) => openSgf(file).catch((error) => setFlaw(sgfProblem(error)))}
        >
          {t('Открыть запись')}
        </FileButton>
        <ButtonLink href="https://www.foxwq.com/soft.html" target="_blank" rel="noopener">
          {t('Скачать Fox')}
        </ButtonLink>
      </div>
    </Card>
  )
}
