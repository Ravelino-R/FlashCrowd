import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  base: '/FlashCrowd/',
  plugins: [react()],
  // uji/ milik Playwright. Batas waktunya longgar karena mesin CI lebih lambat.
  test: { include: ['src/**/*.test.ts'], testTimeout: 60_000 },
})
