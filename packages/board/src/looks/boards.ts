/** Рисунок дерева. Без него получается гладкий лак. */
export interface Wood {
  /** Цвет позднего, тёмного дерева. */
  dark: string
  /** Годовых колец на клетку. */
  rings?: number
  /** Насколько видны тёмные кольца. */
  late?: number
  /** Волокно. */
  fiber?: number
  /** Крупные пятна. */
  tone?: number
  /** Перелив полированной доски. */
  shine?: number
  /** edge прямые линии радиального распила, flat языки пламени тангенциального. */
  cut?: 'edge' | 'flat'
}

export interface BoardLook {
  id: string
  /** Русские названия служат ключами перевода. */
  name: string
  note: string
  face: string
  /** Торец, который смотрит на игрока. */
  side: string
  line: string
  /** Цвет тени под камнями: три числа через запятую. */
  shade: string
  wood?: Wood
}

export const boardLooks: readonly BoardLook[] = [
  {
    id: 'kaya',
    name: 'Кая',
    note: 'Тёплое дерево, прямые линии',
    face: '#F0C982',
    side: '#D9A45C',
    line: '#3B2110',
    shade: '66,30,4',
    wood: { dark: '#B8752E', rings: 7.5, late: 0.5, fiber: 0.34, tone: 0.42, shine: 0.9 },
  },
  {
    id: 'hinoki',
    name: 'Светлый кипарис',
    note: 'Почти без рисунка, мягкий свет',
    face: '#F8E3BB',
    side: '#E6C58E',
    line: '#553A20',
    shade: '84,48,14',
    wood: { dark: '#DDB273', rings: 4.6, late: 0.5, fiber: 0.3, tone: 0.4, shine: 1 },
  },
  {
    id: 'katsura',
    name: 'Багряник',
    note: 'Рыжая доска с языками рисунка',
    face: '#D99A5E',
    side: '#B97A42',
    line: '#32190A',
    shade: '52,18,2',
    wood: { dark: '#A4602C', rings: 2.6, late: 0.55, fiber: 0.5, tone: 0.55, shine: 0.8, cut: 'flat' },
  },
  {
    id: 'walnut',
    name: 'Орех',
    note: 'Тёмная доска, светлые линии',
    face: '#86573C',
    side: '#6B4230',
    line: '#F2DDBE',
    shade: '18,6,2',
    wood: { dark: '#4A2A1B', rings: 2.4, late: 0.7, fiber: 0.7, tone: 0.7, shine: 0.9, cut: 'flat' },
  },
  {
    id: 'mint',
    name: 'Мятный лак',
    note: 'Гладкая крашеная доска',
    face: '#A9DCC6',
    side: '#7CC0A4',
    line: '#1C5747',
    shade: '8,60,46',
  },
  {
    id: 'indigo',
    name: 'Синий лак',
    note: 'Для вечерних партий',
    face: '#3A57A8',
    side: '#2A4186',
    line: '#DCE6FF',
    shade: '6,10,44',
  },
  {
    id: 'paper',
    name: 'Белый лист',
    note: 'Как диаграмма в книге',
    face: '#FBFBFD',
    side: '#DADDE8',
    line: '#2B3350',
    shade: '40,46,84',
  },
]

export const findBoard = (id?: string): BoardLook =>
  boardLooks.find((look) => look.id === id) ?? boardLooks[0]!
