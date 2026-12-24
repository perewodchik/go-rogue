// Каталог дизайн-системы: слева страницы и район, справа образцы. Величины читаются из файлов стилей,
// компоненты настоящие, поэтому каталог всегда показывает то, что есть в игре.
import { useLayoutEffect, useRef } from 'react'
import { turnTo } from '../../nav/index.ts'
import styles from './DesignScreen.module.css'
import { type DesignPage, PAGES } from './pages.ts'
import { ThemePicker } from './ThemePicker.tsx'

export function DesignScreen({ page }: { page?: string }) {
  const chosen = PAGES.find(({ id }) => id === page) ?? PAGES[0]!
  const { id, name, about, Content } = chosen
  const isFirst = useRef(true)
  // Другая страница начинается сверху, как новый лист.
  useLayoutEffect(() => {
    if (!isFirst.current) document.querySelector('main')!.scrollTop = 0
    isFirst.current = false
  }, [id])
  return (
    <div className={styles['design']}>
      <aside className={styles['rail']}>
        <ThemePicker />
        <Contents chosen={chosen} />
      </aside>
      <div className={styles['page']}>
        <header>
          <h1>{name}</h1>
          <p>{about}</p>
        </header>
        <Content />
      </div>
    </div>
  )
}

function Contents({ chosen }: { chosen: DesignPage }) {
  return (
    <nav className={styles['contents']} aria-label="Страницы каталога">
      {PAGES.map((page) => (
        <button
          key={page.id}
          type="button"
          aria-current={page === chosen ? 'page' : undefined}
          onClick={() => page !== chosen && turnTo({ screen: 'dev', tool: 'design', page: page.id })}
        >
          {page.name}
        </button>
      ))}
    </nav>
  )
}
