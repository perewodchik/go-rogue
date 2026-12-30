// Как устроены боты: общий порядок решения и чем один отличается от другого. Числа берём из самого движка.
import { people, type PersonId } from '@tropa/content'
import type { Style } from '@tropa/engine'
import { useI18n } from '@tropa/i18n'
import { Portrait } from '@tropa/ui'
import type { CSSProperties } from 'react'
import { faceOf } from '../../../model/index.ts'
import { bots, styleOf } from '../core/bots.ts'
import { firstResign } from '../core/play-game.ts'
import styles from './HowTheyThink.module.css'

type Translate = ReturnType<typeof useI18n>['t']

export function HowTheyThink({ size }: { size: number }) {
  const { t } = useI18n()
  const steps = [
    [t('Пустой угол'), t('Пока на доске есть свободный угол, бот занимает его сразу, без раздумий.')],
    [
      t('Перебор вариантов'),
      t(
        'Потом он пробует ходы и каждый вариант мысленно доигрывает до конца. Это поиск Монте-Карло. Ходы, которые чаще ведут к победе, он проверяет чаще.',
      ),
    ],
    [
      t('Характер'),
      t(
        'Ещё до перебора одни ходы нравятся ему больше других: дать атари, разрезать, соединиться. Поэтому боты играют по-разному.',
      ),
    ],
    [
      t('Выбор'),
      t(
        'Бот играет ход, который проверил больше всего раз. Слабые боты иногда нарочно берут второй или третий.',
      ),
    ],
  ]
  return (
    <>
      <h2>{t('Как думают боты')}</h2>
      <p className={styles['lead']}>
        {t(
          'Движок работает прямо в браузере, без сервера. Первые соперники считают варианты поиском Монте-Карло, а старшие мастера оценивают доску лёгкой локальной нейросетью KataGo. Силу задаёт глубина счёта, а не время: на медленном устройстве бот думает дольше, но играет так же.',
        )}
      </p>
      <ol className={styles['steps']}>
        {steps.map(([title, text]) => (
          <li key={title}>
            <b>{title}</b>
            <p>{text}</p>
          </li>
        ))}
      </ol>
      <BotTable />
      <p className={styles['note']}>
        {t('Коми 6,5. На доске {n}×{n} бот сдаётся после хода {k}, если видит меньше пяти шансов из ста.', {
          n: size,
          k: firstResign(size),
        })}
      </p>
    </>
  )
}

function BotTable() {
  const { t } = useI18n()
  return (
    <div className={styles['scroll']} tabIndex={0} role="group" aria-label={t('Чем боты отличаются')}>
      <table>
        <thead>
          <tr>
            <th scope="col">{t('Бот')}</th>
            <th scope="col">{t('Вариантов на ход')}</th>
            <th scope="col">{t('Как доигрывает')}</th>
            <th scope="col">{t('Берёт не лучший ход')}</th>
            <th scope="col">{t('К чему тянется')}</th>
          </tr>
        </thead>
        <tbody>
          {bots.map((id) => (
            <BotRow key={id} id={id} />
          ))}
        </tbody>
      </table>
    </div>
  )
}

const MOST = Math.max(...bots.map((id) => (styleOf(id).neural ? 0 : styleOf(id).visits)))

function BotRow({ id }: { id: PersonId }) {
  const { t, num } = useI18n()
  const style = styleOf(id)
  const { visits, wise, slack, neural, blur = 0 } = style
  // Числа отличаются в сотни раз: полоска растёт по порядку величины, а у мастеров сети она у верхнего края.
  const share = neural
    ? 0.82 + Math.min(0.18, Math.log(visits + 1) * 0.08)
    : Math.log(visits) / Math.log(MOST)
  const mode = neural ? t('Нейросеть KataGo') : wise ? t('Разумными ходами') : t('Случайными ходами')
  const miss = neural
    ? blur
      ? t('Пропускает {n}% ходов', { n: Math.round(blur * 100) })
      : t('Никогда')
    : slack
      ? t('В {n}% случаев', { n: Math.round(slack * 100) })
      : t('Никогда')
  return (
    <tr>
      <th scope="row">
        <span>
          <Portrait {...faceOf(id)} />
          {t(people[id].name)}
        </span>
      </th>
      <td>
        <span className={styles['visits']} style={{ '--share': `${share * 100}%` } as CSSProperties}>
          {neural ? t('Сеть ×{n}', { n: visits }) : num(visits)}
        </span>
      </td>
      <td>{mode}</td>
      <td>{miss}</td>
      <td>{tastesOf(style, t).join(', ')}</td>
    </tr>
  )
}

/** Вкусы, которые заметны на доске. */
function tastesOf({ atari, cut, solid, height = 0 }: Style, t: Translate): string[] {
  const tastes = [
    atari >= 2 && t('давать атари'),
    cut >= 2 && t('резать'),
    solid >= 1 && t('соединять свои камни'),
    solid < 0 && t('ставить камни врозь'),
    height > 0 && t('играть к центру'),
    height < 0 && t('играть в углы'),
  ].filter((taste) => taste !== false)
  return tastes.length ? tastes : [t('ни к чему особенно')]
}
