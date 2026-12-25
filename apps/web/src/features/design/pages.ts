// Страницы каталога по порядку. Новая страница: её файл и строка здесь.
import type { ComponentType } from 'react'
import { BoardPage } from './board/BoardPage.tsx'
import { CardsPage } from './cards/CardsPage.tsx'
import { ColorPage } from './color/ColorPage.tsx'
import { ControlsPage } from './controls/ControlsPage.tsx'
import { CoursePage } from './course/CoursePage.tsx'
import { IconsPage } from './icons/IconsPage.tsx'
import { MotionPage } from './motion/MotionPage.tsx'
import { ShapePage } from './shape/ShapePage.tsx'
import { TextPage } from './text/TextPage.tsx'

export interface DesignPage {
  /** Он же в адресе: #dev/design/<id>. */
  id: string
  name: string
  about: string
  Content: ComponentType
}

export const PAGES: readonly DesignPage[] = [
  {
    id: 'color',
    name: 'Цвет',
    about: 'Цвета даёт район. Экран просит краску по роли и не знает, утро сейчас или ночь.',
    Content: ColorPage,
  },
  {
    id: 'text',
    name: 'Текст',
    about: 'Два шрифта и десять размеров. Заголовки Rubik, всё остальное Nunito.',
    Content: TextPage,
  },
  {
    id: 'shape',
    name: 'Форма',
    about: 'Отступы, скругления и толщина. Каждая вещь лежит на столе, как камень на доске.',
    Content: ShapePage,
  },
  {
    id: 'motion',
    name: 'Движение и слои',
    about: 'Пять длительностей и порядок, в котором вещи лежат друг на друге.',
    Content: MotionPage,
  },
  {
    id: 'controls',
    name: 'Кнопки и поля',
    about: 'Всё, что нажимают и заполняют, во всех состояниях.',
    Content: ControlsPage,
  },
  {
    id: 'cards',
    name: 'Карточки и реплики',
    about: 'Из этого собраны страницы, уроки и лист у доски.',
    Content: CardsPage,
  },
  {
    id: 'icons',
    name: 'Значки и лица',
    about: 'Один нажим копирует имя значка для кода.',
    Content: IconsPage,
  },
  {
    id: 'board',
    name: 'Доска и сцены',
    about: 'Стенд для доски, камней, меток и столов. Ваши настройки он не меняет.',
    Content: BoardPage,
  },
  {
    id: 'course',
    name: 'Курс',
    about: 'Черновик: как выглядит курс и одно его занятие с подробной теорией. В игре его пока нет.',
    Content: CoursePage,
  },
]
