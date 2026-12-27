import { Button, Segmented } from '@tropa/ui'
import type { BoardSize, SimMode } from './scenarios.ts'

const MODES: { value: SimMode; label: string }[] = [
  { value: 'bot', label: 'Бот' },
  { value: 'friend', label: 'Друг' },
  { value: 'ogs', label: 'OGS' },
  { value: 'fox', label: 'Fox' },
]
const SIZES = ([9, 13, 19] as const).map((value) => ({ value, label: `${value}×${value}` }))

interface SimSettingsProps {
  mode: SimMode
  size: BoardSize
  onMode(mode: SimMode): void
  onSize(size: BoardSize): void
  onRestart(): void
}
/** Чего в настоящей партии нет: с кем и на какой доске пробуем. */
export const SimSettings = ({ mode, size, onMode, onSize, onRestart }: SimSettingsProps) => (
  <>
    <h3>Симуляция: партия начнётся заново</h3>
    <Segmented label="Соперник" options={MODES} value={mode} onChange={onMode} />
    <Segmented label="Доска" options={SIZES} value={size} onChange={onSize} />
    <Button wide onClick={onRestart}>
      Начать заново
    </Button>
  </>
)
