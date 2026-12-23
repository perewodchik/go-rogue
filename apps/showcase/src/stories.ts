// Собирает все *.stories.tsx. Файлы написаны в формате Storybook: описание по умолчанию и по функции на вид.
import type { ComponentType } from 'react'

type StoryFile = { default: { title: string } } & Record<string, ComponentType>

export interface Page {
  id: string
  title: string
  views: { name: string; View: ComponentType }[]
}

const files = import.meta.glob<StoryFile>('../../../packages/*/src/**/*.stories.tsx', { eager: true })

export const pages: Page[] = Object.values(files)
  .map(({ default: about, ...views }) => ({
    id: about.title,
    title: about.title,
    views: Object.entries(views).map(([name, View]) => ({ name: name.replaceAll('_', ' '), View })),
  }))
  .sort((a, b) => a.title.localeCompare(b.title, 'ru'))
