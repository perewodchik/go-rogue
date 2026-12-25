// Все замечания с сайта для хозяина: прочитать, посмотреть снимок, отметить сделанным.
import type { Remark } from '@tropa/protocol'
import { Button, Card, cx, Segmented } from '@tropa/ui'
import { useEffect, useState } from 'react'
import { errorText, request } from '../../platform/index.ts'
import { EditText } from './EditText.tsx'
import { ScriptKey } from './ScriptKey.tsx'
import styles from './Remarks.module.css'

type Shown = 'open' | 'done' | 'all'

const when = (time: number) =>
  new Date(time).toLocaleString('ru-RU', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  })

export function RemarksScreen() {
  const [items, setItems] = useState<Remark[] | null>(null)
  const [error, setError] = useState('')
  const [shown, setShown] = useState<Shown>('open')
  const load = () =>
    request('GET /api/remarks').then(
      ({ items }) => setItems(items),
      (reason: unknown) => setError(errorText(reason)),
    )
  useEffect(() => void load(), [])
  if (error)
    return (
      <Card>
        <p>Замечания не открылись: {error} Их видит только хозяин сайта, вошедший в свой аккаунт.</p>
      </Card>
    )
  if (!items) return <p>Загружаем…</p>
  const open = items.filter(({ done }) => !done).length
  const list = items.filter(({ done }) => shown === 'all' || done === (shown === 'done'))
  return (
    <div className={styles['screen']}>
      <Card className={styles['list']}>
        <header>
          <h2>Замечания</h2>
          <Button onClick={() => void load()}>Обновить</Button>
        </header>
        <Segmented<Shown>
          label="Какие замечания"
          width="fill"
          value={shown}
          onChange={setShown}
          options={[
            { value: 'open', label: `Открытые ${open}` },
            { value: 'done', label: `Сделанные ${items.length - open}` },
            { value: 'all', label: 'Все' },
          ]}
        />
        {!list.length && <p className={styles['soft']}>Здесь пусто.</p>}
        <ol>
          {list.map((item) => (
            <RemarkRow key={item.no} item={item} onChanged={load} />
          ))}
        </ol>
      </Card>
      <ScriptKey />
    </div>
  )
}

function RemarkRow({ item, onChanged }: { item: Remark; onChanged(): Promise<void> }) {
  const { no, text, at, page, by, done, reply, shot } = item
  const [isBusy, setBusy] = useState(false)
  const [isEditing, setEditing] = useState(false)
  const [error, setError] = useState('')
  const mark = () => {
    setBusy(true)
    setError('')
    request('POST /api/remarks/mark', { no, reply: done ? null : '' })
      .then(onChanged, (reason: unknown) => setError(errorText(reason)))
      .finally(() => setBusy(false))
  }
  return (
    <li aria-label={`Замечание ${no}`}>
      <p className={styles['head']}>
        <b>№{no}</b>
        <span className={cx(done && styles['done'])}>{done ? 'сделано' : 'ждёт'}</span>
        <time>{when(at)}</time>
      </p>
      {isEditing ? (
        <EditText no={no} text={text} onSaved={onChanged} onClose={() => setEditing(false)} />
      ) : (
        <p className={styles['text']}>{text}</p>
      )}
      <small>
        {page || '/'} · {by}
      </small>
      {reply && <p className={styles['reply']}>{reply}</p>}
      {error && <p role="alert">{error}</p>}
      <div className={styles['actions']}>
        {shot && <Shot no={no} />}
        {!isEditing && <Button onClick={() => setEditing(true)}>Исправить текст</Button>}
        <Button disabled={isBusy} onClick={mark}>
          {done ? 'Вернуть в открытые' : 'Сделано'}
        </Button>
      </div>
    </li>
  )
}

/** Снимок большой, поэтому приходит по нажатию. */
function Shot({ no }: { no: number }) {
  const [url, setUrl] = useState<string | null>(null)
  const [state, setState] = useState<'closed' | 'loading' | 'open' | 'failed'>('closed')
  const toggle = () => {
    if (state === 'open') return setState('closed')
    if (url) return setState('open')
    setState('loading')
    request('GET /api/remarks/more', undefined, { query: { no: String(no) } }).then(
      ({ shot }) => {
        setUrl(shot)
        setState(shot ? 'open' : 'failed')
      },
      () => setState('failed'),
    )
  }
  const names = {
    closed: 'Снимок',
    loading: 'Загружаем…',
    open: 'Убрать снимок',
    failed: 'Снимок не открылся',
  }
  return (
    <>
      <Button aria-expanded={state === 'open'} disabled={state === 'loading'} onClick={toggle}>
        {names[state]}
      </Button>
      {state === 'open' && url && <img src={url} alt={`Снимок к замечанию ${no}`} />}
    </>
  )
}
