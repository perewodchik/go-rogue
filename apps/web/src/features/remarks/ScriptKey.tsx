// Ключ, с которым помощник читает замечания сам, без браузера хозяина.
import { Button, Card } from '@tropa/ui'
import { useState } from 'react'
import { copyText, errorText, request } from '../../platform/index.ts'
import styles from './Remarks.module.css'

export function ScriptKey() {
  const [key, setKey] = useState('')
  const [note, setNote] = useState('')
  const make = () =>
    request('POST /api/remarks/key', {}).then(
      ({ key }) => {
        setKey(key)
        setNote('')
      },
      (reason: unknown) => setNote(errorText(reason)),
    )
  const copy = async () => setNote((await copyText(key)) ? 'Скопировано.' : 'Скопируйте ключ руками.')
  return (
    <Card className={styles['key']}>
      <h2>Ключ для скрипта</h2>
      <p className={styles['soft']}>
        С ним помощник на вашем компьютере читает замечания и отмечает сделанные. Больше ключ ничего не
        открывает. Новый ключ сразу отключает прежний.
      </p>
      {key ? (
        <>
          <code>{key}</code>
          <p className={styles['soft']}>
            Второй раз его не покажем. В папке проекта выполните <kbd>npm run remarks -- key</kbd> и вставьте
            ключ.
          </p>
          <Button variant="primary" onClick={() => void copy()}>
            Скопировать
          </Button>
        </>
      ) : (
        <Button onClick={() => void make()}>Создать ключ</Button>
      )}
      {note && <p role="status">{note}</p>}
    </Card>
  )
}
