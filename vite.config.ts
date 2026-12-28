import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  base: '/FlashCrowd/',
  plugins: [react()],
  test: { include: ['src/**/*.test.ts'] }, // uji/ milik Playwright
})
