// Витрина: слева список, справа все виды выбранного компонента. Адрес #<название> открывает нужную страницу.
// Ширину экрана меняйте окном браузера: компоненты смотрят на неё, а не на место, где стоят.
import { StrictMode, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { applyTheme, findTheme, Segmented, themes } from '@tropa/ui'
import { pages } from './stories.ts'
import './showcase.css'

const THEMES = themes.map(({ id, name }) => ({ value: id, label: name }))
const chosen = () => decodeURIComponent(location.hash.slice(1))

function Showcase() {
  const [id, setId] = useState(chosen)
  const [theme, setTheme] = useState('tea')
  useEffect(() => applyTheme(findTheme(theme)), [theme])
  useEffect(() => {
    const follow = () => setId(chosen())
    addEventListener('hashchange', follow)
    return () => removeEventListener('hashchange', follow)
  }, [])
  const page = pages.find((item) => item.id === id) ?? pages[0]
  return (
    <div className="showcase">
      <nav aria-label="Компоненты">
        {pages.map((item) => (
          <a key={item.id} href={`#${item.id}`} aria-current={item === page ? 'page' : undefined}>
            {item.title}
          </a>
        ))}
      </nav>
      <main>
        <header>
          <Segmented label="Район" options={THEMES} value={theme} onChange={setTheme} />
        </header>
        <h1>{page?.title}</h1>
        {page?.views.map(({ name, View }) => (
          <section key={`${page.id}/${name}`} aria-label={name}>
            <h2>{name}</h2>
            <View />
          </section>
        ))}
      </main>
    </div>
  )
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Showcase />
  </StrictMode>,
)
