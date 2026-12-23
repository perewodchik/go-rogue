import styles from './Stepper.module.css'

export interface StepperProps {
  label: string
  /** Что показать вместо числа, например «7,5» или «без форы». */
  text: string
  less: string
  more: string
  canLess: boolean
  canMore: boolean
  onStep(direction: -1 | 1): void
}

/** Меньше или больше на шаг. */
export function Stepper({ label, text, less, more, canLess, canMore, onStep }: StepperProps) {
  return (
    <div className={styles['stepper']} role="group" aria-label={label}>
      <button type="button" disabled={!canLess} aria-label={less} onClick={() => onStep(-1)}>
        −
      </button>
      <output aria-live="polite">{text}</output>
      <button type="button" disabled={!canMore} aria-label={more} onClick={() => onStep(1)}>
        +
      </button>
    </div>
  )
}
