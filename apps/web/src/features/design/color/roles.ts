import type { ThemeColors } from '@tropa/ui'

/** Роль каждого цвета района. Появится новый цвет, типы попросят назвать его и здесь. */
const ROLES: Record<keyof ThemeColors, [group: string, use: string]> = {
  sky: ['Пейзаж', 'Небо'],
  ground: ['Пейзаж', 'Земля, фон страниц'],
  ground2: ['Пейзаж', 'Дальний холм, ряд вкладок'],
  road: ['Пейзаж', 'Дорога'],
  road2: ['Пейзаж', 'Край дороги'],
  cloth: ['Полотно', 'Меню, выбранное'],
  cloth2: ['Полотно', 'Его толщина'],
  'cloth-ink': ['Полотно', 'Надпись на нём'],
  accent: ['Главное', 'Одна кнопка на экран'],
  'accent-2': ['Главное', 'Её толщина'],
  'accent-ink': ['Главное', 'Надпись на ней'],
  'accent-line': ['Главное', 'Буква, кольцо, черта'],
  ink: ['Чернила', 'Текст'],
  soft: ['Чернила', 'Пояснения'],
  paper: ['Бумага', 'Карточка'],
  paper2: ['Бумага', 'Вложенное, поля'],
  line: ['Бумага', 'Граница'],
}
export interface Role {
  id: keyof ThemeColors
  use: string
}
export const roleGroups: { group: string; roles: Role[] }[] = Object.entries(
  Object.groupBy(Object.keys(ROLES) as (keyof ThemeColors)[], (id) => ROLES[id][0]),
).map(([group, ids = []]) => ({ group, roles: ids.map((id) => ({ id, use: ROLES[id][1] })) }))
