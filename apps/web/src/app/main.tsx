import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Board } from '@tropa/go'
import { i18n, isLang, useI18n } from '@tropa/i18n'
import { createInlineEngine, STYLES, type Engine } from '@tropa/engine'

const root = document.getElementById('root')!

/** Проба шага 1.4: движок отвечает из потока, а в сборке файлом на месте. */
async function probeEngine() {
  const engine: Engine = __AS_FILE__
    ? createInlineEngine()
    : (await import('@tropa/engine/browser')).createWorkerEngine()
  const board = new Board(9)
  const request = { board, color: 'B', komi: 0.5, style: STYLES.mika, ms: 1400 } as const
  const { point } = await engine.move(request)
  root.dataset.engine = `${__AS_FILE__ ? 'inline' : 'worker'} ${point?.length}`
}
void probeEngine()

function Title() {
  const { t, lang } = useI18n()
  return <main lang={lang}>{t('Тропа го')}</main>
}
const asked = new URLSearchParams(location.search).get('lang')
if (isLang(asked)) void i18n.setLang(asked)

createRoot(root).render(
  <StrictMode>
    <Title />
  </StrictMode>,
)
