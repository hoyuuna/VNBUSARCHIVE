// @ts-check
const { test, expect } = require('@playwright/test');

const BASE_ORIGIN = new URL(process.env.E2E_BASE_URL || 'https://www.vnbusarchive.io.vn').origin;

function attachErrorMonitors(page) {
    const pageErrors = [];
    const serverErrors = [];

    page.on('pageerror', (err) => {
        pageErrors.push(err?.message || String(err));
    });

    page.on('response', (res) => {
        try {
            const u = new URL(res.url());
            if (u.origin === BASE_ORIGIN && res.status() >= 500) {
                serverErrors.push(`${res.status()} ${u.pathname}`);
            }
        } catch (_) {}
    });

    return {
        assertClean() {
            expect(pageErrors, `Uncaught JS errors: ${pageErrors.join(' | ')}`).toEqual([]);
            expect(serverErrors, `Server 5xx errors: ${serverErrors.join(' | ')}`).toEqual([]);
        }
    };
}

test.describe('Tier 1 Smoke E2E', () => {
    test('Home page loads cleanly with feed items and valid manifests', async ({ page }) => {
        const monitor = attachErrorMonitors(page);

        await page.goto('/', { waitUntil: 'domcontentloaded' });
        await expect(page.locator('#home')).toHaveClass(/active/);
        await expect(page.locator('#vnb-sidebar')).toBeAttached();

        // Wait for at least one photo card to render in the home grid
        await expect(page.locator('#photo-grid > *').first()).toBeVisible({ timeout: 20_000 });

        // Verify runtime build manifests are injected properly
        const manifestsOk = await page.evaluate(() => {
            return Boolean(
                window.app &&
                window.__VNBA_BUILD_HASH__ &&
                window.__VNBA_CHUNKS__ &&
                window.__VNBA_CHUNKS__.admin &&
                window.__VNBA_THEME_CSS__ &&
                window.__VNBA_THEME_CSS__.light &&
                window.__VNBA_THEME_CSS__.dark
            );
        });
        expect(manifestsOk).toBe(true);

        monitor.assertClean();
    });

    test('Light and Dark themes switch cleanly without errors', async ({ page }) => {
        const monitor = attachErrorMonitors(page);

        await page.goto('/', { waitUntil: 'domcontentloaded' });

        // Switch to Dark mode
        await page.evaluate(() => localStorage.setItem('vnbus_theme', 'dark'));
        await page.reload({ waitUntil: 'domcontentloaded' });
        await expect(page.locator('html')).toHaveClass(/theme-dark/);
        const darkHref = await page.locator('#theme-css').getAttribute('href');
        expect(darkHref).toMatch(/\/css\/dark(\.[0-9a-f]+)?\.css/);

        // Switch to Light mode
        await page.evaluate(() => localStorage.setItem('vnbus_theme', 'light'));
        await page.reload({ waitUntil: 'domcontentloaded' });
        await expect(page.locator('html')).toHaveClass(/theme-light/);
        const lightHref = await page.locator('#theme-css').getAttribute('href');
        expect(lightHref).toMatch(/\/css\/light(\.[0-9a-f]+)?\.css/);

        monitor.assertClean();
    });

    test('Search page accepts query and updates results cleanly', async ({ page }) => {
        const monitor = attachErrorMonitors(page);

        await page.goto('/search', { waitUntil: 'domcontentloaded' });
        await expect(page.locator('#search')).toHaveClass(/active/);

        const input = page.locator('#page-search-input');
        await expect(input).toBeVisible();
        await input.fill('51');
        await input.press('Enter');

        await expect(page).toHaveURL(/\/search\?.*q=51/);
        await page.waitForTimeout(1500);

        monitor.assertClean();
    });

    test('Core public routes (/leaderboard, /help, /auth) render cleanly', async ({ page }) => {
        const monitor = attachErrorMonitors(page);

        await page.goto('/leaderboard', { waitUntil: 'domcontentloaded' });
        await expect(page.locator('#leaderboard')).toHaveClass(/active/);

        await page.goto('/help', { waitUntil: 'domcontentloaded' });
        await expect(page.locator('#help-list')).toHaveClass(/active/);

        await page.goto('/auth', { waitUntil: 'domcontentloaded' });
        await expect(page.locator('#auth')).toHaveClass(/active/);

        monitor.assertClean();
    });

    test('Lazy-loaded /map route fetches map chunk (200 OK) and activates view', async ({ page }) => {
        const monitor = attachErrorMonitors(page);

        const chunkResponsePromise = page.waitForResponse(
            (res) => /\/chunks\/map\.[0-9a-f]+\.js$/.test(res.url()),
            { timeout: 20_000 }
        );

        await page.goto('/map', { waitUntil: 'domcontentloaded' });
        const chunkRes = await chunkResponsePromise;
        expect(chunkRes.status()).toBe(200);
        await expect(page.locator('#map')).toHaveClass(/active/);

        monitor.assertClean();
    });

    test('Protected API endpoints reject unauthenticated and forged-origin requests', async ({ request }) => {
        // Unauthenticated admin action must be rejected (401/403)
        const adminRes = await request.post('/api/admin/action', {
            headers: {
                Origin: BASE_ORIGIN,
                Referer: `${BASE_ORIGIN}/admin`,
                'Content-Type': 'application/json'
            },
            data: { action: 'approve', photoId: 1 }
        });
        expect([401, 403]).toContain(adminRes.status());

        // Unauthenticated upload must be rejected (401/403)
        const uploadRes = await request.post('/api/upload', {
            headers: {
                Origin: BASE_ORIGIN,
                Referer: `${BASE_ORIGIN}/upload`
            }
        });
        expect([401, 403]).toContain(uploadRes.status());

        // Forged origin on client-error endpoint must be rejected (403)
        const forgedRes = await request.post('/api/client-error', {
            headers: {
                Origin: 'https://evil.example.com',
                'Content-Type': 'application/json'
            },
            data: { message: 'probe' }
        });
        expect(forgedRes.status()).toBe(403);
    });
});
