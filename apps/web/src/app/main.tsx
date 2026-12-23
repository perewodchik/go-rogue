import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'

const root = document.getElementById('root')!

/** Проба шага 0.5: где отвечает движок, в отдельном потоке или на месте. */
async function probeEngine() {
  const worker = __AS_FILE__ ? null : (await import('@tropa/engine/browser')).startWorker()
  if (!worker) return (root.dataset.engine = 'inline')
  worker.onmessage = (event) => (root.dataset.engine = `worker ${event.data}`)
  worker.postMessage(21)
}
void probeEngine()

createRoot(root).render(
  <StrictMode>
    <main>Тропа го</main>
  </StrictMode>,
)
