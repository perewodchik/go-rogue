import { type Lang, LANGS, useI18n } from '@tropa/i18n'
import { Segmented } from '@tropa/ui'
import { chooseLang } from '../model/index.ts'
import styles from './LangPicker.module.css'

const SHORT: Record<Lang, string> = { ru: 'RU', en: 'EN', zh: '中文' }

/** Выбор языка. В меню его нет: он стоит в аккаунте и на карточке приглашения. */
export function LangPicker({ className }: { className?: string }) {
  const { t, lang } = useI18n()
  const options = (Object.keys(LANGS) as Lang[]).map((id) => ({
    value: id,
    label: SHORT[id],
    title: LANGS[id],
  }))
  return (
    <div className={className}>
      <Segmented
        className={styles['langs']}
        label={t('Язык')}
        options={options}
        value={lang as Lang}
        onChange={(next) => void chooseLang(next)}
      />
    </div>
  )
}
