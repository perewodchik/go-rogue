// Симуляция экранов партии во вкладке «Разработка»: Бот с тропы, С другом по ссылке, OGS и Fox.
import { people } from '@tropa/content'
import { Portrait } from '@tropa/ui'
import { faceOf } from '../../../model/index.ts'
import { turnTo } from '../../../nav/index.ts'
import { findScenario, MODE_META, SCENARIOS } from './scenarios.ts'
import { SimStage } from './SimStage.tsx'
import styles from './MatchDraft.module.css'

export default function MatchDraft({ page }: { page?: string }) {
  const chosen = findScenario(page)
  if (chosen) return <SimStage key={chosen.id} scenario={chosen} />
  return (
    <div className={styles['wrap']}>
      <header className={styles['head']}>
        <h1>Симуляция партии (Бот, По ссылке, OGS, Fox)</h1>
        <p>
          Доска на мобилке опущена вниз под пальцы и занимает всю ширину, прямо под ней — клавиатура ← ↑ ↓ →
          для переставления камня и кнопка подтверждения хода. В сайдбаре «Опции» можно на лету менять режим
          соперника (Бот / Друг / OGS / Fox), размер доски (9×9 / 13×13 / 19×19) и способ прицела.
        </p>
      </header>
      <ul className={styles['grid']}>
        {SCENARIOS.map((item) => (
          <li key={item.id}>
            <button
              type="button"
              className={styles['card']}
              onClick={() => turnTo({ screen: 'dev', tool: 'match', page: item.id })}
            >
              <span className={styles['top']}>
                <Portrait {...faceOf(item.rival)} />
                <span>
                  <b>{item.title}</b>
                  <small>
                    {item.onlineName || people[item.rival].name} · {MODE_META[item.mode].label} · {item.size}×
                    {item.size}
                  </small>
                </span>
              </span>
              <p>{item.summary}</p>
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}
