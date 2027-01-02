// Книги на полке: рисунок обложки, корешок и обрез страниц. Название пишет полка поверх рисунка.
import type { ReactNode } from 'react'
import { artUrl } from '../../../model/index.ts'

/** Тетрадь с закладками: по одной на каждую из последних записок, цветом того, кто её отдал. */
export function NotesCover({ slips }: { slips: string[] }) {
  return (
    <Cover art="cover-notes" spine="var(--accent-2)">
      {slips.map((color, i) => {
        const x = 62 + (slips.length > 1 ? (i * 168) / (slips.length - 1) : 60)
        const height = 18 + ((i * 37) % 18)
        const angle = ((i * 53) % 13) - 6
        return (
          <rect
            key={i}
            x={x - 15}
            y={24 - height}
            width={30}
            height={90}
            rx={3}
            fill={color}
            transform={`rotate(${angle} ${x} 60)`}
          />
        )
      })}
    </Cover>
  )
}

/** Справочник. Закладка торчит, если его уже читали. */
export function ManualCover({ hasBookmark }: { hasBookmark: boolean }) {
  return (
    <Cover art="cover-manual" spine="var(--cloth2)">
      {hasBookmark && <path d="M214 -4h30v70h-30z" fill="var(--accent)" />}
    </Cover>
  )
}

/** children: что выглядывает из страниц сверху. */
function Cover({ art, spine, children }: { art: string; spine: string; children: ReactNode }) {
  return (
    <svg viewBox="0 0 300 400" aria-hidden="true">
      {children}
      <path d="M24 34h258a7 7 0 017 7v343a7 7 0 01-7 7H24z" fill="var(--leaf)" />
      <path d="M283 42v342M30 386h252" stroke="var(--leaf-edge)" strokeWidth={2.5} />
      <clipPath id={art}>
        <path d="M30 18h238a10 10 0 0110 10v346a10 10 0 01-10 10H30a16 16 0 01-16-16V34a16 16 0 0116-16z" />
      </clipPath>
      <g clipPath={`url(#${art})`}>
        <image
          href={artUrl(art)}
          x={8}
          y={17}
          width={276}
          height={368}
          preserveAspectRatio="xMidYMax slice"
        />
        <path d="M14 18h20v366H14z" fill={spine} />
        <path d="M34 18h5v366h-5z" fill="var(--fold-shade)" />
      </g>
    </svg>
  )
}
