// @ts-check
const { defineConfig, devices } = require('@playwright/test');

const LOCAL_URL = 'http://127.0.0.1:4173';
const BASE_URL = (process.env.E2E_BASE_URL || LOCAL_URL).replace(/\/+$/, '');
const IS_LOCAL = /^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/i.test(BASE_URL);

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
    webServer: IS_LOCAL
        ? {
            command: 'node scripts/e2e-server.js',
            url: LOCAL_URL,
            reuseExistingServer: !process.env.CI,
            timeout: 15_000
        }
        : undefined,
    projects: [
        {
            name: 'chromium',
            use: { ...devices['Desktop Chrome'] }
        }
    ]
});
