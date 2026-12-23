// Временная страница до этапа 5: название и следующий шаг тропы. С неё открываются уроки и сцены.
import { useI18n } from '@tropa/i18n'
import { Button, Card } from '@tropa/ui'
import { useState } from 'react'
import { currentStep, stepTitle, useSaved } from '../model/index.ts'
import { open } from '../nav/index.ts'

export function FirstPage() {
  const { t, lang } = useI18n()
  const step = useSaved(currentStep)
  const [asking, setAsking] = useState(false)
  return (
    <main lang={lang}>
      <h1>{t('Тропа го')}</h1>
      {step && (
        <Button variant="primary" onClick={() => setAsking(true)}>
          {t('Следующий шаг')} {t(stepTitle(step))}
        </Button>
      )}
      {step && asking && (
        <Card role="dialog" aria-label={t(stepTitle(step))}>
          <Button
            variant="primary"
            onClick={() => {
              setAsking(false)
              open({ kind: 'step', step: step.id })
            }}
          >
            {step.kind === 'lesson' ? t('Начать урок') : t('Дальше')}
          </Button>
        </Card>
      )}
    </main>
  )
}
