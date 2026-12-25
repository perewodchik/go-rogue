import { type District, districts, people } from '@tropa/content'
import { type Translator, useI18n } from '@tropa/i18n'
import { cx, findTheme, Icon } from '@tropa/ui'
import type { CSSProperties } from 'react'
import { artUrl, currentDistrict, districtCount, type Saved } from '../../model/index.ts'
import { districtText, isSigned, lessonsText } from './texts.ts'
import type { Travel } from './travel.ts'
import styles from './DistrictList.module.css'

/** Все районы по порядку: сколько пройдено, чья подпись получена, куда ещё не дошли. */
export function DistrictList({ here, state, onTravel }: { here: District; state: Saved; onTravel: Travel }) {
  const i18n = useI18n()
  const { t } = i18n
  return (
    <ol className={styles['districts']}>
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
            <i>
              <img src={artUrl(district.picture)} alt="" />
            </i>
            <span>
              {t(district.name)}
              <small>{about(state, district, i18n)}</small>
              {isReached(state, district) && <Walked state={state} district={district} />}
            </span>
            {isSigned(state, district) && (
              <b>
                <Icon name="passed" />
              </b>
            )}
          </button>
        </li>
      ))}
    </ol>
  )
}
/** Полоска: какая часть уроков района пройдена. */
function Walked({ state, district }: { state: Saved; district: District }) {
  const { done, all } = districtCount(state, district)
  return <em style={{ '--walked': `${(done / all) * 100}%` } as CSSProperties} />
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
