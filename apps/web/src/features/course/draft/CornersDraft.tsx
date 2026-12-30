// Черновик курса «Углы». В занятии шесть шагов: попробовать, разобрать, сыграть с подсказками,
// наказать ошибку, выбрать на другой доске, вспомнить. Живёт в «Разработке», на полке курсов его нет.
import { Card, StepDots } from '@tropa/ui'
import { useRef, useState } from 'react'
import { turnTo } from '../../../nav/index.ts'
import { APPROACH_44 } from './approach.ts'
import { Explore } from './Explore.tsx'
import { FootNote } from './Foot.tsx'
import { type Following, Guided, Recall } from './Recall.tsx'
import { INVASION_33 } from './invasion.ts'
import type { LineLesson } from './line.ts'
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

/** Весь курс по порядку. Написанные занятия стоят в LESSONS, остальные только названы. */
const PLAN = [
  'Подошли к 4-4',
  'Вошли на 3-3',
  'Клещи',
  'К 3-4 подошли высоко',
  'К 3-4 подошли низко',
  'Подошли с двух сторон',
  'Какой вариант выбрать',
]
const LESSONS = [APPROACH_44, INVASION_33]
const open = (index: number) => turnTo({ screen: 'dev', tool: 'corners', page: String(index + 1) })

/** page: номер занятия из адреса. */
export default function CornersDraft({ page = '1' }: { page?: string }) {
  const index = LESSONS[Number(page) - 1] ? Number(page) - 1 : 0
  return <LessonCard key={index} index={index} />
}

function LessonCard({ index }: { index: number }) {
  const lesson = LESSONS[index]!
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
  const following: Following = {
    number: index + 2,
    title: PLAN[index + 1]!,
    ...(LESSONS[index + 1] && { go: () => open(index + 1) }),
  }
  const step = STEPS[at]!
  return (
    <Card className={styles['lesson']}>
      <header ref={head} className={styles['head']}>
        <h1>{lesson.title}</h1>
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
            <Sources lesson={lesson} claims={claimsAt(lesson, at)} />
            <LessonNumbers now={index} />
          </>
        }
      >
        {at === 0 && <TryFirst lesson={lesson} onDone={next} />}
        {at === 1 && <Explore lesson={lesson} onDone={next} />}
        {at === 2 && <Guided lesson={lesson} onDone={next} />}
        {at === 3 && <Questions key="slips" list={lesson.slips} onDone={next} />}
        {at === 4 && <Questions key="boards" list={lesson.boards} isWhole onDone={next} />}
        {at === 5 && <Recall lesson={lesson} following={following} />}
      </FootNote>
    </Card>
  )
}

/** Черновики проверяют не по порядку: на любое готовое занятие можно перейти сразу. */
const LessonNumbers = ({ now }: { now: number }) => (
  <nav className={styles['numbers']} aria-label="Занятия курса">
    <span>Занятие</span>
    {LESSONS.map(({ title }, i) => (
      <button
        key={title}
        type="button"
        aria-label={`Занятие ${i + 1}: ${title}`}
        title={title}
        aria-current={i === now ? 'page' : undefined}
        onClick={() => i !== now && open(i)}
      >
        {i + 1}
      </button>
    ))}
  </nav>
)

/** На чём держатся мысли этого шага. */
function claimsAt(lesson: LineLesson, step: number): Claim[] {
  const { moves, branches, slips, boards } = lesson
  if (step === 1)
    return [
      ...moves.map(({ point, proof }) => ({ name: point, proof })),
      ...branches.map(({ moves, title, proof }) => ({ name: `${moves.split(' ')[0]}, ${title}`, proof })),
    ]
  const list = step === 3 ? slips : step === 4 ? boards : []
  return list.map(({ title, proof }) => ({ name: title, proof }))
}
