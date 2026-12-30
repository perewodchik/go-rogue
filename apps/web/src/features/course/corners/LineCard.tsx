// Занятие с линией. Шесть шагов: попробовать, разобрать, сыграть с подсказками,
// наказать ошибку, выбрать на другой доске, вспомнить.
import { Explore } from './Explore.tsx'
import { claimsOf, Frame, type Step } from './Frame.tsx'
import { firstOf, type LineLesson, type Part, type Way } from './line.ts'
import { Questions } from './Questions.tsx'
import { Guided, Memory } from './Rounds.tsx'
import type { Claim } from './Sources.tsx'
import { TryFirst } from './TryFirst.tsx'

interface CardProps<Lesson> {
  title: string
  lesson: Lesson
  onPassed(): void
  /** Занятие кончилось, идти дальше. */
  onNext(): void
}
export type { CardProps }

export function LineCard({ title, lesson, onPassed, onNext }: CardProps<LineLesson>) {
  const { slips, boards, parts, sources } = lesson
  const steps: Step[] = [
    {
      title: 'Попробуйте',
      about: 'Ошибиться нельзя: сначала просто сходите, как считаете нужным.',
      show: (next) => <TryFirst lesson={lesson} onDone={next} />,
    },
    {
      title: 'Разбор',
      about: 'На месте «?» следующий ход, под буквами другие ответы.',
      claims: parts.flatMap(claimsIn),
      show: (next) => <Explore lesson={lesson} onDone={next} />,
    },
    {
      title: 'С подсказками',
      about: 'Сыграйте вариант за каждую сторону. Подсказок всё меньше.',
      show: (next) => <Guided lesson={lesson} onDone={next} />,
    },
    {
      title: 'Соперник ошибся',
      about: 'Вариант знают не все. Найдите ход, который этим пользуется.',
      claims: claimsOf(slips),
      show: (next) => <Questions key="slips" list={slips} onDone={next} />,
    },
    {
      title: 'На всей доске',
      about: 'Угол тот же, а соседи разные. Подходит ли вариант?',
      claims: claimsOf(boards),
      show: (next) => <Questions key="boards" list={boards} isWhole onDone={next} />,
    },
    {
      title: 'По памяти',
      about: 'Углы и цвет меняются, подсказок нет. Каждый вариант сыграйте три раза.',
      show: () => <Memory {...{ lesson, onPassed, onNext }} />,
    },
  ]
  return <Frame {...{ title, steps, sources }} />
}

const claimsIn = ({ moves, branches, end }: Part): Claim[] => [
  ...moves.map(({ point, proof }, i) => ({ name: '', at: `${i + 1}. ${point}`, proof })),
  { name: 'Почему на этом всё', proof: end.proof },
  ...branches
    .flatMap((branch): Way[] => [branch, ...(branch.ways ?? [])])
    .map((way) => ({ name: way.title, at: firstOf(way), proof: way.proof })),
]
