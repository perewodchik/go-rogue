// Симуляция экранов настоящей партии во вкладке «Разработка».
// Внутри сценария работает настоящий движок, сцена и звуки, а в сайдбаре переключаются доски и прицел.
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
        <h1>Симуляция экрана партии (1-в-1)</h1>
        <p>
          Настоящая партия со сценой, движком, помощью, подсчётом и разбором (без записи в прогресс). На
          телефоне доска занимает всю ширину, а в сайдбаре «Опции» включаются доски 9×9 / 13×13 / 19×19,
          стрелки ← ↑ ↓ → и кнопка подтверждения хода.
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
