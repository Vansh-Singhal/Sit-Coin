import AxeBuilder from '@axe-core/playwright';
import { expect, signIn, test } from './helpers.js';

const check = async (page, path) => {
    await page.goto(path);
    await expect(page.getByText('Loading…')).toHaveCount(0);
    await expect(page.locator('h1').first()).toBeAttached();
    const wider = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(wider, `${path} scrolls sideways`).toBeLessThanOrEqual(0);
    // Contrast can't be measured through glass, so that one is checked by eye.
    const { violations } = await new AxeBuilder({ page }).disableRules(['color-contrast']).analyze();
    expect(violations.map((v) => `${path} ${v.id}: ${v.nodes.map((n) => n.target).join(', ')}`)).toEqual([]);
};

test.use({ contextOptions: { reducedMotion: 'reduce' } });

test('the pages anyone can open', async ({ page }) => {
    for (const path of ['/', '/login', '/signup', '/team/login', '/nowhere']) await check(page, path);
});

test('the pages of a signed-in person', async ({ page }) => {
    await signIn(page, 'aarav.nair@payfikar.in');
    for (const path of ['/home', '/send', '/ask', '/history', '/undo', '/you']) await check(page, path);
});

test('the pages of the team', async ({ page }) => {
    await signIn(page, 'team@payfikar.in', '/team/login');
    for (const path of ['/team', '/team/people', '/team/refunds']) await check(page, path);
});

test('files with a code in their name are kept, the page itself is not', async ({ page }) => {
    const response = await page.goto('/');
    expect(response.headers()['cache-control']).toBe('no-cache');
    const script = await page.locator('script[src^="/assets/"]').first().getAttribute('src');
    expect((await page.request.get(script)).headers()['cache-control']).toContain('immutable');
    expect((await page.request.get('/assets/gone.js')).status()).toBe(404);
});
