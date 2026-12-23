import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    include: ['packages/**/*.test.{ts,tsx}', 'apps/**/*.test.{ts,tsx}', 'tests/unit/**/*.test.ts'],
    // Сверка движка считает до 3 с на свободной машине, а рядом может идти сборка.
    testTimeout: 30_000,
  },
})
