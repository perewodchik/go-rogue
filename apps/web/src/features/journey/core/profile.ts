// Каким был человек, когда его видели в последний раз.
import { heroes, topics } from '@tropa/content'
import type { JourneyStep, StepData } from '@tropa/protocol'

/** Ступени навыков из прежних версий: в старых записях они остались. */
const RUNGS = ['Знаю', 'Читаю', 'Узнаю сам', 'Применяю']

/** Самый свежий снимок из всех заходов. */
export function lastProfile(visits: readonly { steps: readonly JourneyStep[] }[]): StepData | null {
  const shots = visits.flatMap(({ steps }) => steps.filter(({ name }) => name === 'profile'))
  return shots.sort((a, b) => b.at - a.at)[0]?.data ?? null
}

/** Название темы и сколько в ней решено, «2/5». В старых записях вместо этого номер ступени. */
export function skillWords(id: string, done: string): string {
  const title = topics.find((topic) => topic.id === id)?.title ?? id
  const [solved, all] = done.split('/')
  return `${title}: ${all ? `${solved} из ${all}` : (RUNGS[Number(solved) - 1] ?? done)}`
}

const yes = (value: unknown) => (value ? 'да' : 'нет')

export function profileRows(data: StepData): [string, string][] {
  const face = Object.keys(heroes).indexOf(String(data['face'])) + 1
  const skills = String(data['skills'] ?? '')
    .split(' ')
    .filter(Boolean)
    .map((skill) => skill.split(':'))
    .map(([id = '', done = '']) => skillWords(id, done))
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
