import { Button, type ButtonProps } from '@tropa/ui'
import { useForcedStates } from './forced-states.ts'
import styles from './ButtonStates.module.css'

const KINDS: { variant: ButtonProps['variant']; text: string; use: string }[] = [
  { variant: 'primary', text: 'Играть', use: 'Главное действие, одно на экран' },
  { variant: 'secondary', text: 'Ещё раз', use: 'Всё остальное' },
  { variant: 'danger', text: 'Стереть', use: 'То, чего не вернуть' },
]
/** look: какие состояния показать. Нажатая кнопка всегда и под указателем. */
const LOOKS: { name: string; look?: string; disabled?: boolean }[] = [
  { name: 'Покой' },
  { name: 'Под указателем', look: 'hover' },
  { name: 'Нажата', look: 'hover press' },
  { name: 'С клавиатуры', look: 'focus' },
  { name: 'Нельзя', disabled: true },
]

/** Три вида кнопки в пяти состояниях. */
export function ButtonStates() {
  useForcedStates()
  return (
    <div className={styles['scroll']} role="group" aria-label="Состояния кнопок" tabIndex={0}>
      <table className={styles['states']}>
        <thead>
          <tr>
            <td />
            {LOOKS.map(({ name }) => (
              <th key={name} scope="col">
                {name}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {KINDS.map(({ variant, text, use }) => (
            <tr key={variant}>
              <th scope="row">
                <code>{variant}</code>
                <small>{use}</small>
              </th>
              {LOOKS.map(({ name, look, disabled }) => (
                <td key={name} data-look={look} inert>
                  <Button variant={variant} disabled={disabled}>
                    {text}
                  </Button>
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
