// Симуляция экранов партии во вкладке «Разработка».
// В сценарии скрывает меню и шапку разработки, чтобы экран выглядел как настоящая партия.
import { people } from '@tropa/content'
import { Portrait } from '@tropa/ui'
import { faceOf } from '../../../model/index.ts'
import { turnTo } from '../../../nav/index.ts'
import { findScenario, SCENARIOS } from './scenarios.ts'
import { SimStage } from './SimStage.tsx'
import styles from './MatchDraft.module.css'

export default function MatchDraft({ page }: { page?: string }) {
  const chosen = findScenario(page)
  if (chosen) return <SimStage key={chosen.id} scenario={chosen} />
  return (
    <div className={styles['wrap']}>
      <header className={styles['head']}>
        <h1>Симуляция экрана партии</h1>
        <p>
          Откройте любой сценарий: шапка «Разработки» и меню скроются, а на мобилке все частые действия
          (Назад, Ход, Счёт, Пас, Территория, A1) вынесены прямо под доску без сайдбара.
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
                    {people[item.rival].name} · {item.size}×{item.size}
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
