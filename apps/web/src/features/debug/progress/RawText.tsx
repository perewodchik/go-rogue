import { useState } from 'react'
import { loadSavedText, savedText } from '../../../model/index.ts'
import { copyText } from '../../../platform/index.ts'
import { Act, Group, Row, Soft } from '../parts.tsx'
import { redraw } from '../redraw.ts'
import styles from './RawText.module.css'

/** Запись прогресса целиком: посмотреть, поправить, унести в другой браузер. */
export function RawText() {
  const [text, setText] = useState<string | null>(null)
  const [told, setTold] = useState('')
  const save = () => {
    try {
      loadSavedText(text!)
      setTold('Записано.')
      redraw()
    } catch (error) {
      setTold(`Не записано: ${String(error)}`)
    }
  }
  const show = () => {
    setText(savedText())
    setTold('')
  }
  return (
    <Group title="Запись целиком" side={<Act onClick={show}>{text === null ? 'Показать' : 'Обновить'}</Act>}>
      {text !== null && (
        <>
          <textarea
            className={styles['text']}
            aria-label="Запись прогресса"
            spellCheck={false}
            value={text}
            onChange={({ target }) => setText(target.value)}
          />
          <Row>
            <Act main onClick={save}>
              Записать
            </Act>
            <Act onClick={() => void copyText(text)}>Скопировать</Act>
          </Row>
        </>
      )}
      {told && <Soft>{told}</Soft>}
    </Group>
  )
}
