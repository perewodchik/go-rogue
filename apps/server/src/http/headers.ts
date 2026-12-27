const CONTENT_POLICY = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "font-src 'self' data:",
  // Картинки игроков OGS: свои и те, что они завели на Gravatar.
  "img-src 'self' data: blob: https://user-uploads.online-go.com https://secure.gravatar.com",
  "media-src 'self' data: blob:",
  // Шрифты и data: нужны снимку страницы для замечания.
  "connect-src 'self' data: blob: https://online-go.com wss://online-go.com",
  "worker-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'self'",
  "frame-ancestors 'self'",
]

/** Заголовки безопасности, одинаковые у всех ответов. */
export const SECURITY_HEADERS: Record<string, string> = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'SAMEORIGIN',
  'Referrer-Policy': 'same-origin',
  'Cross-Origin-Opener-Policy': 'same-origin',
  'Cross-Origin-Resource-Policy': 'same-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
  'Content-Security-Policy': CONTENT_POLICY.join('; '),
}
