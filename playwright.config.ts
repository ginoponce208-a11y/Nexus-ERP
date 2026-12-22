import { defineConfig } from '@playwright/test'
export default defineConfig({
  testDir: './e2e',
  workers: 1,
  timeout: 120000,
  use: {
    actionTimeout: 10000,
    baseURL: 'http://127.0.0.1:5187',
    channel: process.env.PW_CHANNEL || 'msedge',
    headless: true,
    timezoneId: 'America/Lima',
  },
  webServer: {
    command: 'npm run dev -- --strictPort',
    url: 'http://127.0.0.1:5187',
    reuseExistingServer: true,
    timeout: 120000,
  },
})
