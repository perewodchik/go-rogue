// Черновик: первое занятие курса «Углы». Шесть шагов: попробовать, разобрать, сыграть с подсказками,
// наказать ошибку, выбрать на другой доске, вспомнить. Живёт в «Разработке», на полке курсов его нет.
import { Card, StepDots } from '@tropa/ui'
import { useRef, useState } from 'react'
import { APPROACH_44 as LESSON } from './approach.ts'
import { Explore } from './Explore.tsx'
import { FootNote } from './Foot.tsx'
import { type Following, Guided, Recall } from './Recall.tsx'
import { Questions } from './Questions.tsx'
import { type Claim, Sources } from './Sources.tsx'
import { TryFirst } from './TryFirst.tsx'
import styles from './CornersDraft.module.css'

const STEPS = [
  { title: 'Попробуйте', about: 'Ошибиться нельзя: сначала просто сходите, как считаете нужным.' },
  {
    title: 'Разбор',
    about: 'На месте «?» следующий ход, под буквами другие ответы.',
  },
  { title: 'С подсказками', about: 'Сыграйте вариант за каждую сторону. Подсказок всё меньше.' },
  { title: 'Соперник ошибся', about: 'Вариант знают не все. Найдите ход, который этим пользуется.' },
  { title: 'На всей доске', about: 'Угол тот же, а соседи разные. Подходит ли вариант?' },
  { title: 'По памяти', about: 'Углы и цвет меняются, подсказок нет. Сыграйте вариант три раза.' },
]

export default function CornersDraft() {
  const [at, setAt] = useState(0)
  const [reach, setReach] = useState(0)
  const head = useRef<HTMLElement>(null)
  const go = (step: number) => {
    // Кнопка шага бывает под доской: новый шаг начинается с заголовка.
    head.current?.scrollIntoView({ block: 'nearest' })
    setAt(step)
    setReach(Math.max(reach, step))
  }
  const next = () => go(at + 1)
  const step = STEPS[at]!
  return (
    <Card className={styles['lesson']}>
      <header ref={head} className={styles['head']}>
        <h1>{LESSON.title}</h1>
        <StepDots
          label={`Шаг ${at + 1} из ${STEPS.length}`}
          at={at}
          count={STEPS.length}
          walk={{ reach, labelOf: (i) => `Шаг ${i + 1}: ${STEPS[i]!.title}`, go }}
        />
        <div className={styles['step']}>
          <h2>
            {at + 1}. {step.title}
          </h2>
          <p>{step.about}</p>
        </div>
      </header>
      <FootNote
        value={
          <>
            <Sources lesson={LESSON} claims={claimsAt(at)} />
            <p>Черновик, 1 из 7</p>
          </>
        }
      >
        {at === 0 && <TryFirst lesson={LESSON} onDone={next} />}
        {at === 1 && <Explore lesson={LESSON} onDone={next} />}
        {at === 2 && <Guided lesson={LESSON} onDone={next} />}
        {at === 3 && <Questions key="slips" list={LESSON.slips} onDone={next} />}
        {at === 4 && <Questions key="boards" list={LESSON.boards} isWhole onDone={next} />}
        {at === 5 && <Recall lesson={LESSON} following={FOLLOWING} />}
      </FootNote>
    </Card>
  )
}

/** Второго занятия ещё нет: когда появится, сюда встанет переход на него. */
const FOLLOWING: Following = { number: 2, title: 'Вошли на 3-3' }

/** На чём держатся мысли этого шага. */
function claimsAt(step: number): Claim[] {
  const { moves, branches, slips, boards } = LESSON
  if (step === 1)
    return [
      ...moves.map(({ point, proof }) => ({ name: point, proof })),
      ...branches.map(({ moves, title, proof }) => ({ name: `${moves.split(' ')[0]}, ${title}`, proof })),
    ]
  const list = step === 3 ? slips : step === 4 ? boards : []
  return list.map(({ title, proof }) => ({ name: title, proof }))
}
