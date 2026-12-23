/** Чёрный и белый камни рядом. Цвета свои: знак одинаков во всех районах. */
export function Logo() {
  return (
    <svg viewBox="0 0 50 40" aria-hidden="true">
      <circle cx="17" cy="20" r="15" fill="#1D2136" />
      <ellipse cx="12" cy="13" rx="4.4" ry="2.6" fill="#6B7494" transform="rotate(-24 12 13)" />
      <circle cx="33" cy="20" r="13.6" fill="#FFFDF6" stroke="#CDBF9F" strokeWidth="2.8" />
      <path d="M40 28a11 11 0 01-11 2" fill="none" stroke="#E0D6BF" strokeWidth="3" strokeLinecap="round" />
    </svg>
  )
}
