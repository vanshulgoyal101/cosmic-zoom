import { defineConfig } from 'vitest/config'

// Pure-logic unit tests; no DOM environment required.
export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    coverage: {
      provider: 'v8',
      reporter: ['text', 'html'],
      include: ['src/utils/**/*.ts'],
    },
  },
})
