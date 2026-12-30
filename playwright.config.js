// @ts-check
const { defineConfig, devices } = require('@playwright/test');

const BASE_URL = (process.env.E2E_BASE_URL || 'https://www.vnbusarchive.io.vn').replace(/\/+$/, '');

module.exports = defineConfig({
    testDir: './tests/e2e',
    timeout: 45_000,
    expect: {
        timeout: 15_000
    },
    fullyParallel: true,
    forbidOnly: !!process.env.CI,
    retries: process.env.CI ? 1 : 0,
    workers: process.env.CI ? 2 : undefined,
    reporter: [
        ['list'],
        ['html', { open: 'never', outputFolder: 'playwright-report' }]
    ],
    use: {
        baseURL: BASE_URL,
        trace: 'retain-on-failure',
        screenshot: 'only-on-failure',
        video: 'off',
        viewport: { width: 1280, height: 800 }
    },
    projects: [
        {
            name: 'chromium',
            use: { ...devices['Desktop Chrome'] }
        }
    ]
});
