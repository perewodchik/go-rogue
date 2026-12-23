// Витрина: слева список, справа все виды выбранного компонента. Адрес #<название> открывает нужную страницу.
// Компоненты смотрят на ширину окна, а не на место, где стоят.
// Поэтому узкий вид это та же страница во вложенном окне.
import { StrictMode, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { applyTheme, findTheme, Segmented, themes } from '@tropa/ui'
import { pages } from './stories.ts'
import './showcase.css'

const THEMES = themes.map(({ id, name }) => ({ value: id, label: name }))
const WIDTHS = [
  { value: 0, label: 'Всё окно' },
  { value: 820, label: '820' },
  { value: 390, label: '390' },
]
/** Страница внутри вложенного окна: без списка и переключателей. */
const nested = new URLSearchParams(location.search).get('theme')
const chosen = () => decodeURIComponent(location.hash.slice(1))

function Showcase() {
  const [id, setId] = useState(chosen)
  const [theme, setTheme] = useState(nested ?? 'tea')
  const [width, setWidth] = useState(0)
  useEffect(() => applyTheme(findTheme(theme)), [theme])
  useEffect(() => {
    const follow = () => setId(chosen())
    addEventListener('hashchange', follow)
    return () => removeEventListener('hashchange', follow)
  }, [])
  const page = pages.find((item) => item.id === id) ?? pages[0]
  const views = page?.views.map(({ name, View }) => (
    <section key={`${page.id}/${name}`} aria-label={name}>
      <h2>{name}</h2>
      <View />
    </section>
  ))
  if (nested) return <main className="nested">{views}</main>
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
          <Segmented label="Ширина" options={WIDTHS} value={width} onChange={setWidth} />
        </header>
        <h1>{page?.title}</h1>
        {width ? (
          <iframe key={theme} title={`${width}`} width={width} src={`?theme=${theme}#${page?.id}`} />
        ) : (
          views
        )}
      </main>
    </div>
  )
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Showcase />
  </StrictMode>,
)
