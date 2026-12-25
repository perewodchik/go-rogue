import { Button } from '@tropa/ui'
import { type FormEvent, useState } from 'react'
import { errorText, request } from '../../platform/index.ts'
import styles from './Remarks.module.css'

interface EditTextProps {
  no: number
  text: string
  onSaved(): Promise<void>
  onClose(): void
}
/** Слова замечания на месте: исправить и сохранить. Снимок и ответ остаются прежними. */
export function EditText({ no, text, onSaved, onClose }: EditTextProps) {
  const [words, setWords] = useState(text)
  const [isBusy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const isEmpty = words.trim().length < 2
  const save = async (event: FormEvent) => {
    event.preventDefault()
    setBusy(true)
    setError('')
    try {
      await request('POST /api/remarks/edit', { no, text: words })
      await onSaved()
      onClose()
    } catch (reason) {
      setError(errorText(reason))
      setBusy(false)
    }
  }
  return (
    <form className={styles['edit']} onSubmit={(event) => void save(event)}>
      <textarea
        autoFocus
        aria-label={`Текст замечания ${no}`}
        maxLength={4000}
        value={words}
        onChange={({ target }) => setWords(target.value)}
      />
      {error && <p role="alert">{error}</p>}
      <div>
        <Button type="submit" variant="primary" disabled={isBusy || isEmpty}>
          Сохранить
        </Button>
        <Button disabled={isBusy} onClick={onClose}>
          Отмена
        </Button>
      </div>
    </form>
  )
}
