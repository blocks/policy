import { defineConfig, devices } from '@playwright/test'

// The production server's port, as `bun run start` serves it.
const port = Number(process.env.PW_DOCS_PORT ?? 4410)

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: 0,
  reporter: process.env.CI ? 'line' : 'list',
  use: {
    baseURL: `http://127.0.0.1:${port}`,
    trace: 'retain-on-failure',
  },
  // The journeys are about the docs' content and agent interfaces, not
  // rendering differences between engines.
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    // The production build, never a dev server. Run `bun run build` first.
    command: `bun run start --port ${port} --hostname 127.0.0.1`,
    url: `http://127.0.0.1:${port}`,
    // Set PW_REUSE_SERVER=1 only while iterating against a server you started.
    reuseExistingServer: process.env.PW_REUSE_SERVER === '1',
    timeout: 60_000,
  },
})
