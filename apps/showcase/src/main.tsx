// Витрина: слева список, справа все виды выбранного компонента. Адрес #<название> открывает нужную страницу.
import { StrictMode, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { pages } from './stories.ts'
import './showcase.css'

const chosen = () => decodeURIComponent(location.hash.slice(1))

function Showcase() {
  const [id, setId] = useState(chosen)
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
