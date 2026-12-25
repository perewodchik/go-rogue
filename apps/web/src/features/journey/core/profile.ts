// Каким был человек, когда его видели в последний раз.
import { heroes, topics } from '@tropa/content'
import type { JourneyStep, StepData } from '@tropa/protocol'

// Те же ступени, что на странице навыков.
const RUNGS = ['Знаю', 'Читаю', 'Узнаю сам', 'Применяю']

/** Самый свежий снимок из всех заходов. */
export function lastProfile(visits: readonly { steps: readonly JourneyStep[] }[]): StepData | null {
  const shots = visits.flatMap(({ steps }) => steps.filter(({ name }) => name === 'profile'))
  return shots.sort((a, b) => b.at - a.at)[0]?.data ?? null
}

/** Название навыка и ступень словами. */
export function skillWords(id: string, level: number): string {
  const title = topics.find((topic) => topic.id === id)?.title ?? id
  return `${title}: ${RUNGS[level - 1] ?? level}`
}

const yes = (value: unknown) => (value ? 'да' : 'нет')

export function profileRows(data: StepData): [string, string][] {
  const face = Object.keys(heroes).indexOf(String(data['face'])) + 1
  const skills = String(data['skills'] ?? '')
    .split(' ')
    .filter(Boolean)
    .map((skill) => skill.split(':'))
    .map(([id = '', level]) => skillWords(id, Number(level)))
  const look = [data['theme'], data['scene'], data['board'], data['stones']].filter(Boolean).join(', ')
  return [
    ['Имя', String(data['name'] || 'не выбрано')],
    ['Портрет', face ? `${face}-й из ${Object.keys(heroes).length}` : ''],
    ['Сила', `около ${data['kyu']} кю`],
    ['Тропа', `${data['done']} шагов из ${data['of']}`],
    [
      'Партии',
      `${data['games']}: побед ${data['won']}, поражений ${data['lost']}, не доиграно ${data['open']}`,
    ],
    ['Книга', `записок ${data['notes']}, прочитано страниц ${data['read']}`],
    ['Ошибки на повторение', String(data['mistakes'])],
    ['Навыки', skills.join('; ') || 'пока нет'],
    ['Оформление', look],
    ['Звук и координаты', `звук: ${yes(data['sound'])}, координаты: ${yes(data['coords'])}`],
  ]
}
