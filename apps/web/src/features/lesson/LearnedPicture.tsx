import { StripArt } from '@tropa/board'
import styles from './lesson.module.css'
import type { Technique } from './technique.ts'

/** Приём урока на куске доски. На телефоне его показывает сама доска над листом. */
export const LearnedPicture = ({ technique: { position, move, isAnswer } }: { technique: Technique }) => (
  <div className={styles['learned']}>
    <StripArt position={position} focus={move} marked={isAnswer ? move : null} />
  </div>
)
