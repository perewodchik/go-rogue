import { type Shape, shapes } from './shapes.tsx'

export type IconName = keyof typeof shapes

/** Значок по имени. Размер задаёт тот, кто его ставит. Смысл называет подпись рядом или у кнопки. */
export function Icon({ name, className }: { name: IconName; className?: string }) {
  const { box, line, body }: Shape = shapes[name]
  const style = line
    ? ({
        fill: 'none',
        stroke: 'currentColor',
        strokeWidth: line,
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
      } as const)
    : { fill: 'currentColor' }
  return (
    <svg viewBox={`0 0 ${box} ${box}`} className={className} aria-hidden="true" {...style}>
      {body}
    </svg>
  )
}
