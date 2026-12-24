// Настройки: имя и портрет, приложение, аккаунт. Прогресса здесь нет.
import { useI18n } from '@tropa/i18n'
import { Card } from '@tropa/ui'
import { useAccount } from '../../../model/index.ts'
import { go } from '../../../nav/index.ts'
import { isDebug } from '../../../platform/index.ts'
import { LangPicker, LookSwitches } from '../../../table/index.ts'
import { AccountCard } from './AccountCard.tsx'
import { HeroForm } from './HeroForm.tsx'
import styles from './Settings.module.css'

export function SettingsPage({ onNote }: { onNote(): void }) {
  const login = useAccount((account) => account.user?.login)
  return (
    <div className={styles['settings']}>
      <HeroForm key={`hero ${login}`} />
      <AppCard onNote={onNote} />
      <AccountCard key={login} login={login} />
    </div>
  )
}

function AppCard({ onNote }: { onNote(): void }) {
  const { t } = useI18n()
  return (
    <Card>
      <h2>{t('Приложение')}</h2>
      <div className={styles['lang']}>
        <span>{t('Язык')}</span>
        <LangPicker />
      </div>
      <LookSwitches only={['sound', 'coords']} />
      <div className={styles['list']}>
        <button type="button" onClick={() => go({ screen: 'studio' })}>
          {t('Мастерская')}
        </button>
        {isDebug() && (
          <button type="button" onClick={() => go({ screen: 'dev' })}>
            {t('Разработка')}
          </button>
        )}
        <button type="button" onClick={onNote}>
          {t('Оставить замечание')}
        </button>
      </div>
    </Card>
  )
}
