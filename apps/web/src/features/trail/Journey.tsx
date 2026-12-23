import { type District, districts, people } from '@tropa/content'
import { type Translator, useI18n } from '@tropa/i18n'
import { cx, findTheme, Icon } from '@tropa/ui'
import type { CSSProperties } from 'react'
import { currentDistrict, districtCount, type Saved } from '../../model/index.ts'
import { districtText, isSigned, lessonsText } from './texts.ts'
import type { Travel } from './travel.ts'
import styles from './Journey.module.css'

/** «Дорога в столицу»: все районы и чьи подписи уже получены. */
export function Journey({ here, state, onTravel }: { here: District; state: Saved; onTravel: Travel }) {
  const i18n = useI18n()
  const { t } = i18n
  return (
    <aside className={styles['journey']}>
      <div>
        <h2>{t('Дорога в столицу')}</h2>
        <ol>
          {districts.map((district) => (
            <li
              key={district.id}
              className={cx(!isReached(state, district) && styles['far'])}
              style={{ '--district': findTheme(district.id).colors.cloth } as CSSProperties}
            >
              <button
                type="button"
                aria-current={district === here || undefined}
                onClick={() => onTravel(district)}
              >
                <i>{isSigned(state, district) && <Icon name="passed" />}</i>
                <span>
                  {t(district.name)}
                  <small>{about(state, district, i18n)}</small>
                </span>
              </button>
            </li>
          ))}
        </ol>
      </div>
    </aside>
  )
}
/** Сюда уже можно прийти по дороге. */
function isReached(state: Saved, district: District): boolean {
  if (!district.steps.length) return false
  const before = districts[districts.indexOf(district) - 1]
  return (
    !before || currentDistrict(state) === district || isSigned(state, district) || isSigned(state, before)
  )
}
function about(state: Saved, district: District, i18n: Translator): string {
  if (isSigned(state, district))
    return i18n.t('Подпись: {t}', { t: i18n.t(people[district.people.at(-1)!].name) })
  if (isReached(state, district)) return districtText(state, district, i18n)
  return lessonsText(districtCount(state, district).all, i18n)
}
