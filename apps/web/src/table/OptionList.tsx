import styles from './OptionList.module.css'

/** Варианты ответа: на листе урока и в сцене сюжета. */
export function OptionList({
  options,
  className,
  onChoose,
}: {
  options: readonly string[]
  className?: string
  onChoose(index: number): void
}) {
  return (
    <div className={`${styles['options']} ${className ?? ''}`}>
      {options.map((option, i) => (
        <button key={i} type="button" onClick={() => onChoose(i)}>
          {option}
        </button>
      ))}
    </div>
  )
}
