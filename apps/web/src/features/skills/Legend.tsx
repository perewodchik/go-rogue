import { useI18n } from '@tropa/i18n'
import { Rungs } from './Rungs.tsx'
import styles from './SkillsScreen.module.css'

export function Legend() {
  const { t } = useI18n()
  const lines = [
    t('Прошли уроки темы'),
    t('Решаете задачи, когда тема названа'),
    t('Находите приём в смеси без подсказки'),
    t('Делаете это в своих партиях'),
  ]
  return (
    <section className={styles['legend']}>
      <h2>{t('Как читать камни')}</h2>
      <Rungs lines={lines.map((text) => ({ text, isOn: true }))} />
      <p>{t('Ступени не пропадают. Если тему давно не проверяли, она попросит освежить её.')}</p>
    </section>
  )
}
