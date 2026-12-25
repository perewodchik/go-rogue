import { useI18n } from '@tropa/i18n'
import { rungNames } from '../../model/index.ts'
import styles from './StonesLegend.module.css'

/** Что значат камни справа у каждой темы: по камню на ступень, последний свой. */
export function StonesLegend() {
  const { t, phrase } = useI18n()
  const lines = [
    t('Прошли уроки темы'),
    t('Решаете задачи, когда тема названа'),
    t('Находите приём в смеси без подсказки'),
    t('Делаете это в своих партиях'),
  ]
  return (
    <section className={styles['legend']} aria-label={t('Как читать камни')}>
      <p>{t('Камни справа показывают, насколько вы освоили тему. Каждый новый камень это новая ступень.')}</p>
      <ol>
        {lines.map((line, i) => (
          <li key={line}>
            <i aria-hidden="true">
              {lines.map((_, k) => (
                <b key={k} data-on={k <= i || undefined} />
              ))}
            </i>
            <span>
              <strong>{phrase(rungNames[i])}</strong>
              {line}
            </span>
          </li>
        ))}
      </ol>
    </section>
  )
}
